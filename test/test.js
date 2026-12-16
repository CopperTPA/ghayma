// Run with: npm install && npm test
const assert = require('assert');
const http = require('http');
const WebSocket = require('ws');
const AI = require('../public/ai.js');

// ---------- AI logic on synthetic data that mimics fog washing out a red target ----------
function rnd(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
const rand = rnd(42);
function noise(a) { return (rand() - 0.5) * 2 * a; }
function patchSet(fog, lightLevel) {
  // fog in 0..1 pulls every patch toward a gray veil; lightLevel scales brightness.
  const veil = 200 * lightLevel;
  const mix = (c) => ({ r: (c.r * lightLevel) * (1 - fog) + veil * fog + noise(3), g: (c.g * lightLevel) * (1 - fog) + veil * fog + noise(3), b: (c.b * lightLevel) * (1 - fog) + veil * fog + noise(3) });
  return [mix({ r: 200, g: 20, b: 20 }), mix({ r: 240, g: 240, b: 240 }), mix({ r: 20, g: 20, b: 20 })];
}
function makeSamples(lightLevels) {
  const out = [];
  const levels = { clear: [0, 0.05], light: [0.25, 0.4], dense: [0.6, 0.8] };
  Object.keys(levels).forEach(label => {
    for (let i = 0; i < 60; i++) {
      const fog = levels[label][0] + rand() * (levels[label][1] - levels[label][0]);
      const L = lightLevels[Math.floor(rand() * lightLevels.length)];
      const p = patchSet(fog, L);
      out.push({ label, x: AI.featuresFromPatches(p[0], p[1], p[2]) });
    }
  });
  return out;
}

// Train under two lighting levels, then test under an unseen in-between light level.
const trainSet = makeSamples([1.0, 0.7]);
const model = AI.train(trainSet);
assert(model, 'model should train');
assert(model.trainAccuracy > 0.9, 'train accuracy ' + model.trainAccuracy);

const testSet = makeSamples([0.85]);
const acc = AI.accuracy(model, testSet);
console.log('training accuracy', model.trainAccuracy.toFixed(2), '| accuracy at unseen lighting', acc.toFixed(2));
assert(acc > 0.8, 'should generalise to unseen lighting, got ' + acc);

const cv = AI.crossValidate(trainSet);
console.log('cross-validation', cv.toFixed(2));
assert(cv > 0.85);

assert.strictEqual(AI.train(trainSet.filter(s => s.label !== 'clear')), null, 'needs a clear class');

// Controller: no flicker, turns on after fog, off after clear and minimum on time.
const ctl = AI.createController({ minOnMs: 1000, onFrames: 3, offFrames: 3 });
let t = 0;
const clearP = { clear: 0.95, light: 0.04, dense: 0.01 };
const fogP = { clear: 0.05, light: 0.3, dense: 0.65 };
for (let i = 0; i < 5; i++) assert.strictEqual(ctl.update(clearP, t += 200), false);
assert.strictEqual(ctl.update(fogP, t += 200), false, 'not on after one frame');
ctl.update(fogP, t += 200);
assert.strictEqual(ctl.update(fogP, t += 200), true, 'on after 3 fog frames');
assert.strictEqual(ctl.update(clearP, t += 200), true, 'stays on briefly');
ctl.update(clearP, t += 200);
ctl.update(clearP, t += 200);
assert.strictEqual(ctl.update(clearP, t += 1000), false, 'off after clear frames and min time');

// Saved model: survives a JSON round trip and still predicts the same; damaged ones are refused.
const restored = JSON.parse(JSON.stringify(model));
assert(AI.isValidModel(restored), 'a trained model is valid after saving and loading');
assert.deepStrictEqual(AI.predict(restored, testSet[0].x), AI.predict(model, testSet[0].x));
assert.strictEqual(AI.accuracy(restored, testSet), acc);
assert.strictEqual(AI.isValidModel(null), false);
assert.strictEqual(AI.isValidModel({}), false);
assert.strictEqual(AI.isValidModel(Object.assign({}, restored, { nFeatures: 6 })), false);
assert.strictEqual(AI.isValidModel(Object.assign({}, restored, { classes: ['light', 'dense'] })), false, 'needs a clear class');
assert.strictEqual(AI.isValidModel(Object.assign({}, restored, { W: restored.W.slice(1) })), false);
assert.strictEqual(AI.isValidModel(Object.assign({}, restored, { std: [1, 1, 0, 1] })), false);
assert.strictEqual(AI.isValidModel(Object.assign({}, restored, { mean: [1, 'x', 1, 1] })), false);

// ---------- condensation vs fog, on synthetic pixel images ----------
// A 120x40 picture of the red|white|black target. Fog blends it evenly toward a grey veil.
// Condensation washes the colours out just as much as light fog (the hard case), but also
// adds droplets (bright/dark blobs) and blurs the edges.
function scene(fog, cond, light) {
  const W = 120, H = 40, d = new Uint8ClampedArray(W * H * 4);
  const cols = [[200, 20, 20], [240, 240, 240], [20, 20, 20]];
  const veil = 200 * light;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = cols[Math.floor(x / 40)], i = (y * W + x) * 4;
    for (let k = 0; k < 3; k++) d[i + k] = c[k] * light * (1 - fog) + veil * fog + noise(3);
    d[i + 3] = 255;
  }
  if (cond > 0) {
    // Blur (water film on the lens), then droplets.
    const src = Uint8ClampedArray.from(d);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) for (let k = 0; k < 3; k++) {
      let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += src[((y + dy) * W + x + dx) * 4 + k];
      d[(y * W + x) * 4 + k] = s / 9;
    }
    const drops = Math.round(cond * 90);
    for (let n = 0; n < drops; n++) {
      const cx = rand() * W, cy = rand() * H, r = 1 + rand() * 2.5, off = (rand() < 0.6 ? 1 : -1) * (30 + rand() * 50);
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++)
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++)
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) for (let k = 0; k < 3; k++) d[(y * W + x) * 4 + k] += off;
    }
  }
  return { data: d, width: W, height: H };
}
function crop(img, x0, y0, w, h) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) d[(y * w + x) * 4 + k] = img.data[((y0 + y) * img.width + x0 + x) * 4 + k];
  return { data: d, width: w, height: h };
}
function meanRGB(p) { let r = 0, g = 0, b = 0; const n = p.data.length / 4; for (let i = 0; i < p.data.length; i += 4) { r += p.data[i]; g += p.data[i + 1]; b += p.data[i + 2]; } return { r: r / n, g: g / n, b: b / n }; }
function sceneFeatures(img) {
  const patches = [crop(img, 14, 14, 12, 12), crop(img, 54, 14, 12, 12), crop(img, 94, 14, 12, 12)];
  const cols = patches.map(meanRGB);
  const base = AI.featuresFromPatches(cols[0], cols[1], cols[2]);
  const t = AI.textureFromPixels(patches, img, base[1]);
  return base.concat([t.speckle, t.sharpness]);
}
function makeCondSamples(lightLevels, perClass) {
  const spec = { clear: [[0, 0.05], [0, 0]], light: [[0.25, 0.4], [0, 0]], dense: [[0.6, 0.8], [0, 0]],
                 cond: [[0.25, 0.4], [0.6, 1]], condfog: [[0.6, 0.8], [0.6, 1]] };
  const out = [];
  Object.keys(spec).forEach(label => {
    for (let i = 0; i < perClass; i++) {
      const [f, c] = spec[label];
      const fog = f[0] + rand() * (f[1] - f[0]), cond = c[0] + rand() * (c[1] - c[0]);
      const L = lightLevels[Math.floor(rand() * lightLevels.length)];
      out.push({ label, x: sceneFeatures(scene(fog, cond, L)) });
    }
  });
  return out;
}
const condTrain = makeCondSamples([1.0, 0.7], 40);
const condTest = makeCondSamples([0.85], 30);
assert.strictEqual(condTrain[0].x.length, AI.N_FEATURES);
const condModel = AI.train(condTrain);
assert.deepStrictEqual(condModel.classes, AI.CLASSES, 'learns all five situations');
const condAcc = AI.accuracy(condModel, condTest);
// The point of the change: condensation must not be mistaken for fog, and the other way round.
const fogNames = AI.FOG_CLASSES;
let falseFog = 0, condTotal = 0, missedFog = 0, fogTotal = 0;
condTest.forEach(s => {
  const p = AI.predict(condModel, s.x);
  const fogP = fogNames.reduce((a, c) => a + (p[c] || 0), 0);
  if (s.label === 'cond' || s.label === 'clear') { condTotal++; if (fogP >= 0.6) falseFog++; }
  else { fogTotal++; if (fogP < 0.6) missedFog++; }
});
// Colour-only AI (the old 4 inputs) on the same pictures, for comparison.
const colourOnly = AI.train(condTrain.map(s => ({ label: s.label, x: s.x.slice(0, 4) })));
const colourAcc = AI.accuracy(colourOnly, condTest.map(s => ({ label: s.label, x: s.x.slice(0, 4) })));
console.log('condensation test: accuracy ' + condAcc.toFixed(2) + ' (colour only: ' + colourAcc.toFixed(2) + ')' +
  ' | false fog alarms ' + falseFog + '/' + condTotal + ' | missed fog ' + missedFog + '/' + fogTotal);
assert(condAcc > 0.85, 'five-class accuracy ' + condAcc);
assert(falseFog / condTotal <= 0.05, 'condensation must not look like fog: ' + falseFog + '/' + condTotal);
assert(missedFog / fogTotal <= 0.05, 'fog must still be seen: ' + missedFog + '/' + fogTotal);
assert(condAcc > colourAcc, 'texture inputs must help');

// The fan controller never starts on condensation alone, and does start on condensation + fog.
const ctl2 = AI.createController({ onFrames: 3 });
let t2 = 0;
for (let i = 0; i < 20; i++) assert.strictEqual(ctl2.update({ clear: 0.1, cond: 0.85, light: 0.03, dense: 0.01, condfog: 0.01 }, t2 += 200), false, 'condensation alone: fan stays off');
for (let i = 0; i < 3; i++) ctl2.update({ clear: 0.02, cond: 0.18, light: 0.05, dense: 0.05, condfog: 0.7 }, t2 += 200);
assert.strictEqual(ctl2.isOn(), true, 'condensation + fog: fan on');

// Fan cycle: fog -> run 10 min -> pause 1 min (AI ignored) -> look again -> ...
{
  const MIN = 60000, RUN = 10 * MIN, PAUSE = 1 * MIN;
  const cy = AI.createFanCycle();
  assert.strictEqual(cy.phase(), 'off');
  assert.strictEqual(cy.fog(0, RUN), false, 'no fan while the AI is not in control');
  cy.enable();
  assert.strictEqual(cy.phase(), 'watching');
  assert.strictEqual(cy.fanOn(), false);
  assert.strictEqual(cy.fog(1000, RUN), true, 'fog starts the fan');
  assert.strictEqual(cy.fanOn(), true);
  assert.strictEqual(cy.fog(2000, RUN), false, 'fog while running does not restart the timer');
  assert.strictEqual(cy.until(), 1000 + RUN);
  cy.tick(1000 + RUN - 1, PAUSE);
  assert.strictEqual(cy.phase(), 'running', 'still running just before 10 min');
  assert.strictEqual(cy.tick(1000 + RUN, PAUSE), true);
  assert.strictEqual(cy.phase(), 'settling', 'after 10 min the fan stops and the air settles');
  assert.strictEqual(cy.fanOn(), false);
  assert.strictEqual(cy.fog(1000 + RUN + 5000, RUN), false, 'fog during the pause is ignored');
  cy.tick(1000 + RUN + PAUSE - 1, PAUSE);
  assert.strictEqual(cy.phase(), 'settling');
  cy.tick(1000 + RUN + PAUSE, PAUSE);
  assert.strictEqual(cy.phase(), 'watching', 'after the pause the AI looks again');
  assert.strictEqual(cy.fog(1000 + RUN + PAUSE + 800, RUN), true, 'fog again: the cycle repeats');
  assert.strictEqual(cy.until(), 1000 + RUN + PAUSE + 800 + RUN);
  cy.checkNow();
  assert.strictEqual(cy.phase(), 'watching', 'Check again: fan off, look now');
  cy.fog(0, RUN); cy.disable();
  assert.strictEqual(cy.phase(), 'off', 'Stop');
  assert.strictEqual(cy.fanOn(), false);
  // A pause of 0 goes straight back to watching.
  const cz = AI.createFanCycle(); cz.enable(); cz.fog(0, RUN); cz.tick(RUN, 0);
  assert.strictEqual(cz.phase(), 'watching');
}

// Target finder: a red|white|black card somewhere in a busy 480x360 picture with decoys
// (a bright window, a dark shelf, a brownish-red object), in normal light, dim light and fog.
{
  const W = 480, H = 360, HALF = 14;
  let ok = 0, total = 0, worst = 1, worstCov = 1, decoyHits = 0;
  const runs = [];
  for (const cond of [{ light: 1, fog: 0 }, { light: 0.55, fog: 0 }, { light: 1, fog: 0.3 }]) {
    for (let t = 0; t < 10; t++) {
      const withCard = t < 8;   // the last two pictures have only the decoys
      const d = new Uint8ClampedArray(W * H * 4);
      const fill = (x0, y0, w, h, c) => {
        for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
          const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        }
      };
      // Wall with a gradient, then decoys.
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, v = 150 + 40 * x / W; d[i] = v + 10; d[i + 1] = v; d[i + 2] = v - 25; d[i + 3] = 255; }
      fill(0, 0, 90, 120, [245, 245, 240]);          // bright window
      fill(380, 260, 100, 100, [35, 30, 28]);        // dark shelf
      fill(400, 30, 50, 60, [150, 70, 50]);          // brownish-red box
      // The card: three stripes, each sw wide, somewhere in the middle.
      const sw = 40 + Math.floor(rand() * 30), ch = 60 + Math.floor(rand() * 40);
      const cx = 110 + Math.floor(rand() * (260 - 3 * sw)), cy = 130 + Math.floor(rand() * (220 - ch));
      if (withCard) { fill(cx, cy, sw, ch, [200, 25, 25]); fill(cx + sw, cy, sw, ch, [240, 240, 240]); fill(cx + 2 * sw, cy, sw, ch, [22, 22, 22]); }
      for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * cond.light * (1 - cond.fog) + 200 * cond.light * cond.fog + noise(4);
      const res = AI.findTarget({ data: d, width: W, height: H }, HALF);
      if (!withCard) { if (res.found) { decoyHits++; runs.push({ cond, decoysOnly: true, res }); } continue; }
      // Each mark's whole patch must sit inside its own stripe.
      const inside = (m, s) => m.x - HALF >= cx + s * sw && m.x + HALF <= cx + (s + 1) * sw && m.y - HALF >= cy && m.y + HALF <= cy + ch;
      const good = res && res.found && [0, 1, 2].every(s => inside(res.marks[s], s));
      total++; if (good) ok++;
      if (res) { worst = Math.min(worst, ...res.match); worstCov = Math.min(worstCov, res.coverage); }
      if (!good) runs.push({ cond, card: { cx, cy, sw, ch }, res });
    }
  }
  console.log('target finder: ' + ok + '/' + total + ' found, weakest colour match ' + worst.toFixed(2) +
    ', lowest coverage ' + worstCov.toFixed(2) + ' | decoys alone taken for a target: ' + decoyHits + '/6');
  if (runs.length) console.log(JSON.stringify(runs[0]));
  assert.strictEqual(ok, total, 'target found in every picture');
  assert(worst > 0.35, 'clear match for every colour');
  assert.strictEqual(decoyHits, 0, 'decoys spread around the room are not a target');
  // A picture with no target at all: low match, so the page can say "not found".
  const blank = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < blank.length; i += 4) { blank[i] = 160 + noise(4); blank[i + 1] = 150 + noise(4); blank[i + 2] = 130 + noise(4); blank[i + 3] = 255; }
  const none = AI.findTarget({ data: blank, width: W, height: H }, HALF);
  assert(!none.found, 'no target -> not found: ' + none.match.map(v => v.toFixed(2)));
}

// Old saved AI (4 inputs, 3 classes) is still accepted.
assert(AI.isValidModel(restored));

// Camera features: exactly 4 inputs
const feats = AI.featuresFromPatches({ r: 200, g: 20, b: 20 }, { r: 240, g: 240, b: 240 }, { r: 20, g: 20, b: 20 });
assert.strictEqual(feats.length, 4);

// ---------- server: password login and relay ----------
// The tests use their own password, set through APP_PASSWORD.
process.env.PORT = '0';
process.env.APP_PASSWORD = 'test-password-1';
process.env.WATCH_TOKEN = 'test-watch-token-abcdefghij';
const { server, wss } = require('../server.js');
function onListening(cb) { if (server.listening) cb(); else server.once('listening', cb); }

onListening(() => {
  const port = server.address().port;
  function request(method, p, opts) {
    opts = opts || {};
    return new Promise((res, rej) => {
      const headers = Object.assign({}, opts.headers);
      if (opts.form) headers['Content-Type'] = 'application/x-www-form-urlencoded';
      const req = http.request({ host: 'localhost', port, method, path: p, headers }, r => {
        let b = ''; r.on('data', c => b += c); r.on('end', () => res({ status: r.statusCode, headers: r.headers, body: b }));
      });
      req.on('error', rej);
      if (opts.form) req.write(new URLSearchParams(opts.form).toString());
      req.end();
    });
  }
  const login = (password, ip) => request('POST', '/login', { form: { password, next: '/camera.html' }, headers: ip ? { 'X-Forwarded-For': ip } : {} });
  const openWs = (cookie) => new Promise((res, rej) => {
    const ws = new WebSocket('ws://localhost:' + port + '/ws', { headers: cookie ? { Cookie: cookie } : {} });
    ws.on('open', () => res(ws)); ws.on('error', rej);
  });

  (async () => {
    // Without a login, pages redirect to the login page and the API refuses.
    const page = await request('GET', '/camera.html');
    assert.strictEqual(page.status, 302);
    assert.strictEqual(page.headers.location, '/login?next=%2Fcamera.html');
    assert.strictEqual((await request('GET', '/api/me')).status, 401);
    assert.strictEqual((await request('GET', '/login')).status, 200);

    // Wrong password is refused, right one gives a cookie and goes back to the page.
    const wrong = await login('nope', '10.0.0.1');
    assert.strictEqual(wrong.status, 401);
    assert(!wrong.headers['set-cookie'], 'no cookie for a wrong password');
    const ok = await login('test-password-1', '10.0.0.1');
    assert.strictEqual(ok.status, 302);
    assert.strictEqual(ok.headers.location, '/camera.html');
    const cookie = ok.headers['set-cookie'][0].split(';')[0];
    assert(/HttpOnly/i.test(ok.headers['set-cookie'][0]));
    assert.strictEqual((await request('GET', '/camera.html', { headers: { Cookie: cookie } })).status, 200);
    assert.strictEqual((await request('GET', '/api/me', { headers: { Cookie: cookie } })).status, 200);
    assert.strictEqual((await request('GET', '/camera.html', { headers: { Cookie: 'ghayma_auth=forged' } })).status, 302, 'a made-up cookie does not work');

    // The login cookie must survive a server restart (Render's free plan restarts often).
    const cookieAfterRestart = require('child_process').execFileSync(process.execPath, ['-e',
      "process.env.PORT='0';process.env.APP_PASSWORD='test-password-1';const {server}=require(" + JSON.stringify(require.resolve('../server.js')) + ");" +
      "server.on('listening',()=>{const p=server.address().port;require('http').request({host:'localhost',port:p,method:'POST',path:'/login',headers:{'Content-Type':'application/x-www-form-urlencoded'}},r=>{console.log(r.headers['set-cookie'][0].split(';')[0]);process.exit(0)}).end('password=test-password-1')})"
    ]).toString().trim().split('\n').pop();
    assert.strictEqual(cookieAfterRestart, cookie, 'same login cookie after a restart');

    // Redirects only go to pages on this site.
    const evil = await request('POST', '/login', { form: { password: 'test-password-1', next: '//evil.example/' } });
    assert.strictEqual(evil.headers.location, '/');

    // Too many wrong tries from one address are blocked, even with the right password.
    for (let i = 0; i < 10; i++) await login('wrong' + i, '10.0.0.2');
    assert.strictEqual((await login('test-password-1', '10.0.0.2')).status, 429);
    assert.strictEqual((await login('test-password-1', '10.0.0.3')).status, 302, 'other addresses are not blocked');

    // The live relay refuses devices that are not logged in.
    const refused = await new Promise(res => {
      const ws = new WebSocket('ws://localhost:' + port + '/ws');
      ws.on('open', () => res('opened')); ws.on('error', e => res(e.message)); ws.on('unexpected-response', (q, r) => res(r.statusCode));
    });
    assert.strictEqual(refused, 401, 'relay needs a login, got ' + refused);

    // Logged-in devices share one channel: a message reaches every other device.
    const phone = await openWs(cookie), bridge = await openWs(cookie), viewer = await openWs(cookie);
    let got = null, gotViewer = null, echoed = false;
    bridge.on('message', d => { got = d.toString(); });
    viewer.on('message', d => { gotViewer = d.toString(); });
    phone.on('message', () => { echoed = true; });
    phone.send(JSON.stringify({ t: 'fan', on: true, auto: true }));
    await new Promise(r => setTimeout(r, 200));
    assert.deepStrictEqual(JSON.parse(got), { t: 'fan', on: true, auto: true });
    assert.deepStrictEqual(JSON.parse(gotViewer), { t: 'fan', on: true, auto: true });
    assert.strictEqual(echoed, false, 'the sender does not get its own message back');

    // Live camera pictures (large) are relayed; other large messages are not.
    const pic = JSON.stringify({ t: 'frame', img: 'data:image/jpeg;base64,' + 'A'.repeat(120000) });
    got = null; phone.send(pic);
    await new Promise(r => setTimeout(r, 300));
    assert.strictEqual(got && got.length, pic.length, 'a 120 KB camera picture reaches the laptop');
    got = null; phone.send(JSON.stringify({ t: 'fan', junk: 'x'.repeat(5000) }));
    await new Promise(r => setTimeout(r, 200));
    assert.strictEqual(got, null, 'large non-picture messages are dropped');
    got = null; phone.send(JSON.stringify({ t: 'frame', img: 'x'.repeat(450000) }));
    await new Promise(r => setTimeout(r, 300));
    assert.strictEqual(got, null, 'pictures over the limit are dropped');
    // The connection still works after the dropped messages.
    phone.send(JSON.stringify({ t: 'fan', on: false }));
    await new Promise(r => setTimeout(r, 200));
    assert.deepStrictEqual(JSON.parse(got), { t: 'fan', on: false });

    // ---- secret watch link: sees everything, controls nothing ----
    const TOK = 'test-watch-token-abcdefghij';
    assert.strictEqual((await request('GET', '/watch/wrong-token-abcdefghijklmn')).status, 404, 'a wrong watch link is not found');
    const wp = await request('GET', '/watch/' + TOK);
    assert.strictEqual(wp.status, 200, 'the watch link works without a login');
    assert(/window\.GHAYMA_WATCH = true/.test(wp.body) && /<base href="\/">/.test(wp.body), 'watch page is the read-only panel');
    assert.strictEqual(wp.headers['referrer-policy'], 'no-referrer', 'the secret link does not leak through Referer');
    for (const f of ['/ai.js', '/qr-github.svg', '/i18n.js']) assert.strictEqual((await request('GET', f)).status, 200, f + ' loads for the watch page');
    assert.strictEqual((await request('GET', '/bridge.html')).status, 302, 'the real bridge still needs a login');
    const wsStatus = q => new Promise(res => {
      const w = new WebSocket('ws://localhost:' + port + '/ws' + q);
      w.on('open', () => { res('opened'); w.close(); }); w.on('unexpected-response', (rq, r) => res(r.statusCode)); w.on('error', () => {});
    });
    assert.strictEqual(await wsStatus('?watch=wrong-token-abcdefghijklmn'), 401, 'relay refuses a wrong watch token');
    const judge = await new Promise((res, rej) => { const w = new WebSocket('ws://localhost:' + port + '/ws?watch=' + TOK); w.on('open', () => res(w)); w.on('error', rej); });
    // A logged-in browser that opens the watch link is still watch-only.
    const judge2 = await new Promise((res, rej) => { const w = new WebSocket('ws://localhost:' + port + '/ws?watch=' + TOK, { headers: { Cookie: cookie } }); w.on('open', () => res(w)); w.on('error', rej); });
    assert.strictEqual(await wsStatus('?watch=wrong-token-abcdefghijklmn'), 401);
    let toJudge = [], toJudge2 = [], toBridge = [];
    judge.on('message', d => toJudge.push(d.toString()));
    judge2.on('message', d => toJudge2.push(d.toString()));
    bridge.on('message', d => toBridge.push(d.toString()));
    // The judge receives the live picture and state...
    phone.send(pic); phone.send(JSON.stringify({ t: 'state', probs: { clear: 1 } }));
    await new Promise(r => setTimeout(r, 300));
    assert(toJudge.some(m => m.length === pic.length), 'the judge gets the live picture');
    assert(toJudge.some(m => m.includes('"state"')), 'the judge gets the AI state');
    // ...but every control message from a judge is dropped.
    toBridge = []; got = null;
    for (const m of [{ t: 'fan', on: true, auto: true, holdMs: 600000 }, { t: 'bridge', mode: 'on', want: true },
                     { t: 'status', serial: true }, { t: 'mode', mode: 'on' }, { t: 'want-view', x: 1 }])
      judge.send(JSON.stringify(m));
    judge.send('{"t":"fan","on":true}'); judge.send('not json');
    judge2.send(JSON.stringify({ t: 'fan', on: true, auto: true }));
    await new Promise(r => setTimeout(r, 300));
    assert.deepStrictEqual(toBridge, [], 'nothing a judge sends reaches the laptop');
    assert.strictEqual(toJudge2.filter(m => !m.includes('frame') && !m.includes('state')).length, 0, 'nor other judges');
    // The only thing a judge can do is ask the phone for pictures.
    let toPhone = [];
    phone.on('message', d => toPhone.push(d.toString()));
    judge.send('{"t":"want-view"}');
    await new Promise(r => setTimeout(r, 200));
    assert.deepStrictEqual(toPhone, ['{"t":"want-view"}'], 'the phone gets the picture request');
    assert(!toJudge2.includes('{"t":"want-view"}'), 'judges do not hear each other');
    [judge, judge2].forEach(w => w.close());

    // The login page and its language file work before logging in.
    const lp = await request('GET', '/login');
    assert(/data-i18n="password"/.test(lp.body) && /\/i18n\.js/.test(lp.body), 'login page is translatable');
    const i18n = await request('GET', '/i18n.js');
    assert.strictEqual(i18n.status, 200);
    assert(/I18N/.test(i18n.body));
    assert(/data-i18n="err_wrong"/.test((await login('nope2', '10.0.0.9')).body), 'wrong-password message is translatable');

    const logout = await request('GET', '/logout', { headers: { Cookie: cookie } });
    assert.strictEqual(logout.headers.location, '/login');
    assert(/ghayma_auth=;/.test(logout.headers['set-cookie'][0]), 'logout clears the cookie');

    const health = await request('GET', '/healthz');
    assert.strictEqual(health.body, 'ok');
    console.log('server login and relay tests passed');
    [phone, bridge, viewer].forEach(w => w.close());
    wss.close(); server.close();
    console.log('ALL TESTS PASSED');
    process.exit(0);
  })().catch(e => { console.error(e); process.exit(1); });
});
