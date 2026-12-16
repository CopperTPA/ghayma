const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { WebSocketServer } = require('ws');

// ---------- password ----------
// The password itself is never stored. The server takes, in this order:
//   1. APP_PASSWORD (environment variable): the password;
//   2. APP_PASSWORD_HASH (environment variable): a hash made by makeHash;
//   3. password-hash.txt next to this file: the same kind of hash.
// password-hash.txt is not part of the public copy of this code, so its hash
// cannot be tested against guesses by people who read the code.
const HASH_RE = /^scrypt:\d+:[0-9a-f]{32}:[0-9a-f]{64}$/;
function hashFromFile() {
  try { const h = fs.readFileSync(path.join(__dirname, 'password-hash.txt'), 'utf8').trim(); return HASH_RE.test(h) ? h : null; }
  catch { return null; }
}

function makeHash(password, saltHex) {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const h = crypto.scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });
  return 'scrypt:16384:' + salt.toString('hex') + ':' + h.toString('hex');
}
// With APP_PASSWORD the salt is derived from the password, so the hash (and the login
// cookie made from it) stays the same across restarts: Render's free plan restarts the
// site after every idle period, and a random salt would log every device out each time.
// APP_PASSWORD_HASH holds a hash made by makeHash ("scrypt:16384:salt:hash"), so the hash
// can live in Render's settings instead of in this (possibly public) code.
const PASSWORD_HASH = process.env.APP_PASSWORD
  ? makeHash(process.env.APP_PASSWORD, crypto.createHash('sha256').update('ghayma-salt:' + process.env.APP_PASSWORD).digest('hex').slice(0, 32))
  : HASH_RE.test(process.env.APP_PASSWORD_HASH || '') ? process.env.APP_PASSWORD_HASH
  : hashFromFile();
if (!PASSWORD_HASH) {
  console.error('No password set. Set APP_PASSWORD (or APP_PASSWORD_HASH) in the environment, or put a hash in password-hash.txt.');
  process.exit(1);
}

function checkPassword(password) {
  if (typeof password !== 'string' || password.length === 0 || password.length > 200) return false;
  const parts = PASSWORD_HASH.split(':');
  const expected = Buffer.from(parts[3], 'hex');
  const got = crypto.scryptSync(password, Buffer.from(parts[2], 'hex'), expected.length, { N: +parts[1], r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, got);
}

// ---------- secret watch link (for judges) ----------
// /watch/<token> shows the Hackathon panel without a password, read-only: it receives the
// live picture and state but cannot control anything. The token comes from WATCH_TOKEN or
// watch-token.txt (kept out of the public copy of this code). With neither, the link is off.
const TOKEN_RE = /^[A-Za-z0-9_-]{20,100}$/;
const WATCH_TOKEN = (() => {
  if (TOKEN_RE.test(process.env.WATCH_TOKEN || '')) return process.env.WATCH_TOKEN;
  try { const t = fs.readFileSync(path.join(__dirname, 'watch-token.txt'), 'utf8').trim(); return TOKEN_RE.test(t) ? t : null; }
  catch { return null; }
})();
function isWatchToken(t) {
  if (!WATCH_TOKEN || typeof t !== 'string') return false;
  const a = crypto.createHash('sha256').update(t).digest(), b = crypto.createHash('sha256').update(WATCH_TOKEN).digest();
  return crypto.timingSafeEqual(a, b);
}
const MAX_VIEWERS = 25;

// A logged-in device keeps a cookie holding a token derived from the password hash.
// Changing the password changes the token, which logs every device out.
const SESSION_TOKEN = crypto.createHmac('sha256', process.env.SESSION_SECRET || PASSWORD_HASH).update('ghayma-session-v1').digest('hex');
const COOKIE = 'ghayma_auth';
const MAX_AGE_S = 30 * 24 * 3600;

function cookieValue(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}
function isLoggedIn(req) {
  const v = Buffer.from(cookieValue(req, COOKIE));
  const t = Buffer.from(SESSION_TOKEN);
  return v.length === t.length && crypto.timingSafeEqual(v, t);
}

// Slow down password guessing: at most 10 wrong tries per address per 15 minutes.
const failures = new Map();
const WINDOW_MS = 15 * 60 * 1000, MAX_FAILS = 10;
function tooManyTries(ip) {
  const f = failures.get(ip);
  if (!f || Date.now() - f.first > WINDOW_MS) { failures.delete(ip); return false; }
  return f.count >= MAX_FAILS;
}
function recordFailure(ip) {
  const f = failures.get(ip);
  if (!f || Date.now() - f.first > WINDOW_MS) failures.set(ip, { first: Date.now(), count: 1 });
  else f.count++;
}

// Only allow redirects back to a page on this site.
function safeNext(next) {
  return typeof next === 'string' && /^\/(?!\/)[A-Za-z0-9_.\-\/?=&%]*$/.test(next) ? next : '/';
}

// messageKey: 'err_wrong' or 'err_many' (the English text is the fallback; i18n.js
// switches it to Arabic when that language is chosen on this device).
const LOGIN_MESSAGES = { err_wrong: 'Wrong password.', err_many: 'Too many wrong tries. Wait 15 minutes and try again.' };
function loginPage(next, messageKey) {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const message = LOGIN_MESSAGES[messageKey];
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Ghayma live: log in</title><style>' +
    'body{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;margin:0;background:#0b1b2e;color:#e8f0fa}' +
    'main{max-width:420px;margin:0 auto;padding:24px 16px}h1{font-size:22px;display:flex;align-items:center}h1 i{flex:1}' +
    '.box{background:#12304f;border-radius:10px;padding:16px}' +
    'input{font-size:18px;padding:10px;border-radius:8px;border:0;width:100%;box-sizing:border-box;margin:8px 0}' +
    'button{font-size:17px;padding:10px 16px;border:0;border-radius:8px;background:#2b6cb0;color:#fff;width:100%;font-family:inherit}' +
    'button.lang{width:auto;background:transparent;border:1px solid #4a6a8a;padding:4px 10px;font-size:14px}' +
    '.err{color:#feb2b2;margin:6px 0}</style></head><body data-title="app"><main>' +
    '<h1><span data-i18n="app">Ghayma live</span><i></i><button type="button" class="lang" id="lang">عربي</button></h1><div class="box">' +
    '<form method="post" action="/login"><label for="pw" data-i18n="password">Password</label>' +
    '<input id="pw" name="password" type="password" autocomplete="current-password" autofocus required>' +
    '<input type="hidden" name="next" value="' + esc(next) + '">' +
    (message ? '<div class="err" data-i18n="' + messageKey + '">' + esc(message) + '</div>' : '') +
    '<button type="submit" data-i18n="login">Log in</button></form></div></main>' +
    '<script src="/i18n.js"></script><script>I18N.toggle(document.getElementById("lang"));I18N.apply();</script></body></html>';
}

// ---------- web server ----------
const app = express();
app.set('trust proxy', 1);   // Render sits behind a proxy; needed to see https and the real address
app.use(express.urlencoded({ extended: false, limit: '2kb' }));

app.get('/healthz', (req, res) => res.send('ok'));
// The language file is needed on the login page, before anyone is logged in. It holds
// only interface text.
app.get('/i18n.js', (req, res) => res.sendFile(path.join(__dirname, 'public', 'i18n.js')));

// The watch page and the files it needs. ai.js and the QR picture are also in the public
// GitHub copy, so they reveal nothing.
app.get('/ai.js', (req, res) => res.sendFile(path.join(__dirname, 'public', 'ai.js')));
app.get('/qr-github.svg', (req, res) => res.sendFile(path.join(__dirname, 'public', 'qr-github.svg')));
let watchHtml = null;
app.get('/watch/:token', (req, res) => {
  if (!isWatchToken(req.params.token)) return res.status(404).send('Not found');
  if (!watchHtml) {
    watchHtml = fs.readFileSync(path.join(__dirname, 'public', 'bridge.html'), 'utf8')
      .replace('<head>', '<head><base href="/"><meta name="robots" content="noindex">')
      .replace('<script src="i18n.js"></script>', '<script>window.GHAYMA_WATCH = true;</script><script src="i18n.js"></script>');
  }
  // no-referrer: the secret link must not leak to GitHub when the QR link is clicked.
  res.set({ 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' });
  res.type('html').send(watchHtml);
});

app.get('/login', (req, res) => {
  if (isLoggedIn(req)) return res.redirect(safeNext(req.query.next));
  res.send(loginPage(safeNext(req.query.next), ''));
});

app.post('/login', (req, res) => {
  const next = safeNext(req.body.next);
  if (tooManyTries(req.ip)) return res.status(429).send(loginPage(next, 'err_many'));
  if (!checkPassword(req.body.password)) {
    recordFailure(req.ip);
    return res.status(401).send(loginPage(next, 'err_wrong'));
  }
  failures.delete(req.ip);
  res.cookie(COOKIE, SESSION_TOKEN, { httpOnly: true, secure: req.secure, sameSite: 'lax', maxAge: MAX_AGE_S * 1000, path: '/' });
  res.redirect(next);
});

app.get('/logout', (req, res) => {
  res.clearCookie(COOKIE, { path: '/' });
  res.redirect('/login');
});

// Everything below needs a login.
app.use((req, res, next) => {
  if (isLoggedIn(req)) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'login required' });
  if (req.method === 'GET') return res.redirect('/login?next=' + encodeURIComponent(safeNext(req.originalUrl)));
  res.status(401).send('login required');
});
app.get('/api/me', (req, res) => res.json({ ok: true }));
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);

// ---------- live relay ----------
// Everyone who is logged in (the phone, the laptop bridge) shares one channel.
// Watch-link viewers listen to it too, but cannot send to it (see below).
// Each message is passed to every OTHER connected device.
// Camera pictures for the laptop's live view are the only large messages.
const MAX_MSG = 4000, MAX_FRAME = 400000;
const WANT_VIEW = '{"t":"want-view"}';
const wss = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024 });
server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, 'http://localhost');
  // A connection made through the watch link is always watch-only, even with a login cookie.
  const watching = url.searchParams.has('watch');
  const member = url.pathname === '/ws' && !watching && isLoggedIn(req);
  const viewer = url.pathname === '/ws' && watching && isWatchToken(url.searchParams.get('watch'));
  const viewers = [...wss.clients].filter(c => c.viewer).length;
  if (!member && !(viewer && viewers < MAX_VIEWERS)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, ws => { ws.viewer = viewer; wss.emit('connection', ws, req); });
});

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (data) => {
    const text = data.toString();
    // A watch-link viewer can only ask the phone for pictures. Anything else it sends
    // (fan mode, fan on/off, status) is dropped here, so it cannot control the fan.
    if (ws.viewer && text !== WANT_VIEW) return;
    const isFrame = text.startsWith('{"t":"frame"');
    if (text.length > (isFrame ? MAX_FRAME : MAX_MSG)) return;
    for (const peer of wss.clients) {
      if (peer === ws || peer.readyState !== 1) continue;
      if (ws.viewer && peer.viewer) continue;
      // A slow viewer skips pictures instead of piling them up; control messages always go.
      if (isFrame && peer.bufferedAmount > 1000000) continue;
      peer.send(text);
    }
  });
});

// Keep connections alive through Render's proxy and drop dead ones.
const interval = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);
wss.on('close', () => clearInterval(interval));

const port = process.env.PORT || 3000;
server.listen(port, () => console.log('ghayma-live listening on ' + port));

module.exports = { server, wss };
