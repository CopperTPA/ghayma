// Tiny in-browser machine learning for fog detection. No libraries.
// Works in the browser (window.GhaymaAI) and in Node (module.exports) for testing.
(function (root) {
  // 'cond' (water condensed on the target or lens, no fog) and 'condfog' (condensation
  // and fog together) are optional: the AI learns them only if they were recorded.
  const CLASSES = ['clear', 'light', 'dense', 'cond', 'condfog'];
  // Situations where the fan should run. Condensation alone is not fog.
  const FOG_CLASSES = ['light', 'dense', 'condfog'];
  const CLASS_NAMES = { clear: 'clear air', light: 'light fog', dense: 'dense fog', cond: 'condensation', condfog: 'condensation + fog' };
  // Inputs per sample: 4 colour features, then 2 texture features (speckle, edge sharpness).
  const N_FEATURES = 6;

  function standardize(X) {
    const n = X.length, d = X[0].length;
    const mean = new Array(d).fill(0), std = new Array(d).fill(0);
    X.forEach(x => x.forEach((v, j) => { mean[j] += v / n; }));
    X.forEach(x => x.forEach((v, j) => { std[j] += (v - mean[j]) * (v - mean[j]) / n; }));
    for (let j = 0; j < d; j++) std[j] = Math.max(Math.sqrt(std[j]), 0.01);
    return { mean, std };
  }

  function softmax(z) {
    const m = Math.max.apply(null, z);
    const e = z.map(v => Math.exp(v - m));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map(v => v / s);
  }

  // samples: [{x:[...features], label:'clear'|'light'|'dense'}]
  // Returns a model, or null if there is not enough data.
  function train(samples, opts) {
    opts = opts || {};
    const present = CLASSES.filter(c => samples.filter(s => s.label === c).length >= 8);
    if (present.length < 2 || present.indexOf('clear') < 0) return null;
    const data = samples.filter(s => present.indexOf(s.label) >= 0);
    const X = data.map(s => s.x);
    const { mean, std } = standardize(X);
    const Z = X.map(x => x.map((v, j) => (v - mean[j]) / std[j]));
    const K = present.length, d = Z[0].length;
    const W = [];
    for (let k = 0; k < K; k++) W.push(new Array(d + 1).fill(0));
    const epochs = opts.epochs || 600, lr = opts.lr || 0.1, l2 = opts.l2 || 0.001;
    for (let ep = 0; ep < epochs; ep++) {
      const grad = W.map(() => new Array(d + 1).fill(0));
      for (let i = 0; i < Z.length; i++) {
        const z = W.map(w => w[d] + w.slice(0, d).reduce((a, wj, j) => a + wj * Z[i][j], 0));
        const p = softmax(z);
        const y = present.indexOf(data[i].label);
        for (let k = 0; k < K; k++) {
          const err = p[k] - (k === y ? 1 : 0);
          for (let j = 0; j < d; j++) grad[k][j] += err * Z[i][j];
          grad[k][d] += err;
        }
      }
      for (let k = 0; k < K; k++) {
        for (let j = 0; j <= d; j++) {
          W[k][j] -= lr * (grad[k][j] / Z.length + (j < d ? l2 * W[k][j] : 0));
        }
      }
    }
    const model = { classes: present, mean, std, W, nFeatures: d };
    model.trainAccuracy = accuracy(model, data);
    return model;
  }

  function predict(model, x) {
    const d = model.nFeatures;
    const z = x.map((v, j) => (v - model.mean[j]) / model.std[j]);
    const logits = model.W.map(w => w[d] + w.slice(0, d).reduce((a, wj, j) => a + wj * z[j], 0));
    const p = softmax(logits);
    const out = {};
    model.classes.forEach((c, k) => { out[c] = p[k]; });
    return out;
  }

  function accuracy(model, data) {
    let ok = 0;
    data.forEach(s => {
      const p = predict(model, s.x);
      const best = Object.keys(p).reduce((a, b) => (p[a] >= p[b] ? a : b));
      if (best === s.label) ok++;
    });
    return ok / data.length;
  }

  // Leave-one-chunk-out check so the user sees honest accuracy, not just training accuracy.
  function crossValidate(samples, folds) {
    folds = folds || 4;
    const byClass = {};
    samples.forEach(s => { (byClass[s.label] = byClass[s.label] || []).push(s); });
    let ok = 0, total = 0;
    for (let f = 0; f < folds; f++) {
      const trainSet = [], testSet = [];
      Object.keys(byClass).forEach(c => {
        const arr = byClass[c], size = Math.ceil(arr.length / folds);
        arr.forEach((s, i) => { (Math.floor(i / size) === f ? testSet : trainSet).push(s); });
      });
      const m = train(trainSet, { epochs: 300 });
      if (!m) continue;
      testSet.forEach(s => {
        if (m.classes.indexOf(s.label) < 0) return;
        const p = predict(m, s.x);
        const best = Object.keys(p).reduce((a, b) => (p[a] >= p[b] ? a : b));
        total++; if (best === s.label) ok++;
      });
    }
    return total ? ok / total : null;
  }

  // Decides when the fan runs. Smooths the model output and avoids flicker.
  function createController(cfg) {
    cfg = Object.assign({ onProb: 0.6, offProb: 0.7, onFrames: 4, offFrames: 12, minOnMs: 10000 }, cfg || {});
    let on = false, onCount = 0, offCount = 0, onSince = 0;
    return {
      update: function (probs, nowMs) {
        // Fog = all the situations where the fan should run; everything else (clear air,
        // condensation alone) counts as "no fog".
        const fog = FOG_CLASSES.reduce((a, c) => a + (probs[c] || 0), 0);
        const clear = 1 - fog;
        if (!on) {
          onCount = fog >= cfg.onProb ? onCount + 1 : 0;
          if (onCount >= cfg.onFrames) { on = true; onSince = nowMs; onCount = 0; offCount = 0; }
        } else {
          offCount = clear >= cfg.offProb ? offCount + 1 : 0;
          if (offCount >= cfg.offFrames && nowMs - onSince >= cfg.minOnMs) { on = false; offCount = 0; onCount = 0; }
        }
        return on;
      },
      reset: function () { on = false; onCount = 0; offCount = 0; },
      isOn: function () { return on; }
    };
  }

  // Finds the target automatically: the three square patches (2*half wide) that are the
  // most red, most white and most black, close to each other.
  //   img: {data (RGBA bytes), width, height}, a clean camera frame.
  // Returns { marks: [red, white, black] as {x, y} centres, match: [0..1 each],
  // coverage, score } or null if the picture is too small.
  //   match:    how purely each patch shows its colour (below 0.4: not found)
  //   coverage: how much of the area enclosing the three patches is red, white or black.
  //             A real target fills it (high); three unrelated things spread around the
  //             room leave wall in between (below 0.75: not one target).
  //   found:    both are good enough.
  function findTarget(img, half) {
    const W = img.width, H = img.height, d = img.data, N = W * H, k = 2 * half;
    if (W < k * 3 || H < k) return null;
    // Brightness is judged against this picture's own dark and bright ends, so a dim
    // room or a washed-out picture still has a "white" and a "black".
    const hist = new Uint32Array(256);
    const lum = new Uint8Array(N);
    for (let p = 0, i = 0; p < N; p++, i += 4) {
      const l = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
      lum[p] = l; hist[l]++;
    }
    const pct = q => { let c = 0; for (let v = 0; v < 256; v++) { c += hist[v]; if (c >= q * N) return v; } return 255; };
    const lo = pct(0.02), hi = pct(0.98), span = Math.max(hi - lo, 20);
    // Per pixel 0..1: redness, whiteness, blackness. Integral images give the mean of
    // any square quickly.
    // maps 0..2: red, white, black; map 3: any of the three (for coverage).
    const maps = [0, 1, 2, 3].map(() => new Float64Array((W + 1) * (H + 1)));
    for (let y = 0; y < H; y++) {
      const rs = [0, 0, 0, 0];
      for (let x = 0; x < W; x++) {
        const p = y * W + x, i = p * 4, r = d[i], g = d[i + 1], b = d[i + 2];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const sat = (mx - mn) / Math.max(mx, 60);          // dark pixels: noise is not colour
        const ln = Math.min(Math.max((lum[p] - lo) / span, 0), 1);
        const red = r > g && r > b ? Math.min((r - Math.max(g, b)) / Math.max(r, 60) * 1.5, 1) : 0;
        const neutral = Math.max(1 - sat * 2, 0);
        const white = Math.min(Math.max((ln - 0.45) * 2.2, 0), 1) * neutral;
        const black = Math.min(Math.max((0.55 - ln) * 2.2, 0), 1) * neutral;
        const v = [red, white, black, Math.max(red, white, black)];
        for (let c = 0; c < 4; c++) {
          rs[c] += v[c];
          maps[c][(y + 1) * (W + 1) + x + 1] = maps[c][y * (W + 1) + x + 1] + rs[c];
        }
      }
    }
    const rect = (m, x0, y0, w, h) => (m[(y0 + h) * (W + 1) + x0 + w] - m[y0 * (W + 1) + x0 + w] - m[(y0 + h) * (W + 1) + x0] + m[y0 * (W + 1) + x0]) / (w * h);
    const mean = (m, x0, y0) => rect(m, x0, y0, k, k);
    // Share of the box around the three patches that is red, white or black.
    const coverageOf = ms => {
      const x0 = Math.max(0, Math.min(...ms.map(m => m.x)) - half), y0 = Math.max(0, Math.min(...ms.map(m => m.y)) - half);
      const x1 = Math.min(W, Math.max(...ms.map(m => m.x)) + half), y1 = Math.min(H, Math.max(...ms.map(m => m.y)) + half);
      return rect(maps[3], x0, y0, x1 - x0, y1 - y0);
    };
    // The best few separate spots for each colour.
    // Many per colour, so a big white wall or dark corner cannot crowd out the target's own patches.
    const step = 2, K = 30;
    const cands = maps.slice(0, 3).map(m => {
      const all = [];
      for (let y0 = 0; y0 + k <= H; y0 += step) for (let x0 = 0; x0 + k <= W; x0 += step) {
        const s = mean(m, x0, y0);
        if (s > 0.05) all.push({ s, x: x0 + half, y: y0 + half });
      }
      all.sort((a, b) => b.s - a.s);
      const keep = [];
      for (let j = 0; j < all.length && keep.length < K; j++) {
        if (keep.every(q => Math.abs(q.x - all[j].x) >= k || Math.abs(q.y - all[j].y) >= k)) keep.push(all[j]);
      }
      return keep;
    });
    if (cands.some(c => !c.length)) {
      const each = cands.map(c => c[0] ? c[0].s : 0);
      return { marks: cands.map(c => c[0] || { x: W / 2, y: H / 2 }), match: each, bestEach: each, coverage: 0, score: 0, found: false };
    }
    // The three spots should belong to one target: strong colours, and the area around
    // them made of the target's colours (not wall).
    const diag = Math.hypot(W, H), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    let best = null;
    cands[0].forEach(r => cands[1].forEach(w => cands[2].forEach(b => {
      const far = Math.max(dist(r, w), dist(w, b), dist(r, b));
      const coverage = coverageOf([r, w, b]);
      const score = (r.s + w.s + b.s) / 3 + coverage - 0.1 * far / diag;
      if (!best || score > best.score) best = { marks: [r, w, b], match: [r.s, w.s, b.s], coverage, score };
    })));
    best.marks = best.marks.map(m => ({ x: m.x, y: m.y }));
    best.found = Math.min(...best.match) >= 0.4 && best.coverage >= 0.75;
    best.bestEach = cands.map(c => c[0].s);   // strongest spot of each colour anywhere in the picture
    return best;
  }

  // The fan's run/pause cycle. While the fan runs, its airflow thins the mist and washes
  // out the colours, so the AI cannot judge the air then. So:
  //   watching --fog seen--> running (fan on, runMs) --> settling (fan off, pauseMs,
  //   AI ignored while the mist builds up again) --> watching --> ...
  // 'off' = the AI does not control the fan.
  function createFanCycle() {
    let phase = 'off', until = 0, fogAt = 0;
    return {
      phase: () => phase,
      until: () => until,
      fogAt: () => fogAt,
      fanOn: () => phase === 'running',
      enable: function () { phase = 'watching'; until = 0; },
      disable: function () { phase = 'off'; until = 0; },
      // Fan off and look at the air right away.
      checkNow: function () { if (phase !== 'off') { phase = 'watching'; until = 0; } },
      // The AI saw fog (only counts while watching). Returns true if the fan started.
      fog: function (now, runMs) {
        if (phase !== 'watching') return false;
        phase = 'running'; until = now + runMs; fogAt = now;
        return true;
      },
      // Moves on when a timer runs out. Returns true if the phase changed.
      tick: function (now, pauseMs) {
        const before = phase;
        if (phase === 'running' && now >= until) { phase = 'settling'; until = now + pauseMs; }
        if (phase === 'settling' && now >= until) { phase = 'watching'; until = 0; }
        return phase !== before;
      }
    };
  }

  // Turns raw pixel means of the three target patches into features.
  // red/white/black are {r,g,b} in 0..255.
  function featuresFromPatches(red, white, black) {
    const luma = c => (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
    const mx = Math.max(red.r, red.g, red.b), mn = Math.min(red.r, red.g, red.b);
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    const Lw = luma(white), Lb = luma(black);
    const contrast = Lw - Lb;
    const redness = (red.r - (red.g + red.b) / 2) / 255;
    const relRed = redness / Math.max(Lw, 0.05);
    return [sat, contrast, relRed, Lb];
  }

  // Texture features, which tell water droplets apart from fog. Fog washes the picture
  // out evenly; droplets make blotchy bright/dark spots and blur the edges.
  //   patches: the three patch images, region: an image covering all three marks,
  //   each {data (RGBA bytes), width, height}; contrast: the 2nd colour feature.
  // speckle   = how uneven the brightness is inside the patches (0 smooth .. 1 very blotchy)
  // sharpness = edge strength in the region compared with the contrast (low = blurred)
  function textureFromPixels(patches, region, contrast) {
    const luma = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    let sd = 0;
    patches.forEach(p => {
      const n = p.data.length / 4;
      let s = 0, s2 = 0;
      for (let i = 0; i < p.data.length; i += 4) { const l = luma(p.data, i); s += l; s2 += l * l; }
      const m = n ? s / n : 0;
      sd += n ? Math.sqrt(Math.max(s2 / n - m * m, 0)) : 0;
    });
    const speckle = Math.min(sd / Math.max(patches.length, 1) / 64, 1);
    // Edge strength, every 2nd pixel to keep it fast on a phone.
    const w = region.width, h = region.height, d = region.data;
    let g = 0, cnt = 0;
    for (let y = 0; y + 1 < h; y += 2) {
      for (let x = 0; x + 1 < w; x += 2) {
        const i = (y * w + x) * 4;
        const l = luma(d, i);
        g += Math.abs(l - luma(d, i + 4)) + Math.abs(l - luma(d, i + w * 4));
        cnt++;
      }
    }
    const grad = cnt ? g / cnt / 255 : 0;
    const sharpness = Math.min(grad / Math.max(contrast, 0.05), 1);
    return { speckle, sharpness };
  }

  // Checks that a model read back from storage or a file has the right shape,
  // so a damaged or unrelated file cannot break the page.
  function isValidModel(m) {
    const num = v => typeof v === 'number' && isFinite(v);
    if (!m || typeof m !== 'object') return false;
    const d = m.nFeatures;
    if (d !== 4 && d !== N_FEATURES) return false;   // 4 = AI saved before texture features
    if (!Array.isArray(m.classes) || m.classes.length < 2 || m.classes.indexOf('clear') < 0) return false;
    if (!m.classes.every(c => CLASSES.indexOf(c) >= 0) || new Set(m.classes).size !== m.classes.length) return false;
    if (!Array.isArray(m.mean) || m.mean.length !== d || !m.mean.every(num)) return false;
    if (!Array.isArray(m.std) || m.std.length !== d || !m.std.every(v => num(v) && v > 0)) return false;
    if (!Array.isArray(m.W) || m.W.length !== m.classes.length) return false;
    return m.W.every(w => Array.isArray(w) && w.length === d + 1 && w.every(num));
  }

  const api = { CLASSES, FOG_CLASSES, CLASS_NAMES, N_FEATURES, train, predict, accuracy, crossValidate, createController, createFanCycle, findTarget, featuresFromPatches, textureFromPixels, isValidModel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GhaymaAI = api;
})(typeof window !== 'undefined' ? window : globalThis);
