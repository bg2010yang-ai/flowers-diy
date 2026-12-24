// flowers-diy server: zero-dependency Node (>=22) + built-in SQLite.
// Run: node server/index.mjs   (env: PORT, DB_PATH, JWT_SECRET, ADMIN_TOKEN,
//        WECHAT_MINI_APPID, WECHAT_MINI_SECRET, DEV_AUTH=1)
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { SEED_CATALOG } from './seed.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 3000);
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const DEV_AUTH = process.env.DEV_AUTH === '1';

const db = new DatabaseSync(process.env.DB_PATH || join(ROOT, 'flowers.db'));
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, nickname TEXT, avatar TEXT,
  email TEXT UNIQUE, wechat_openid TEXT UNIQUE, wechat_unionid TEXT,
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS catalog_items (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, slug TEXT NOT NULL, name TEXT NOT NULL,
  name_zh TEXT, price_cents INTEGER NOT NULL DEFAULT 0, art TEXT,
  sort INTEGER DEFAULT 0, active INTEGER DEFAULT 1, UNIQUE(kind, slug));
CREATE TABLE IF NOT EXISTS bouquets (
  id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id),
  recipient_id TEXT REFERENCES users(id), recipient_name TEXT,
  note TEXT DEFAULT '', snapshot TEXT NOT NULL, total_cents INTEGER NOT NULL,
  status TEXT DEFAULT 'saved',           -- saved | sent | received
  share_token TEXT UNIQUE, reply TEXT,
  created_at TEXT DEFAULT (datetime('now')), sent_at TEXT, received_at TEXT);
CREATE TABLE IF NOT EXISTS login_codes (
  email TEXT PRIMARY KEY, code TEXT NOT NULL, expires_at INTEGER NOT NULL);
`);
const seedStmt = db.prepare(
  `INSERT OR IGNORE INTO catalog_items (id,kind,slug,name,name_zh,price_cents,art,sort)
   VALUES (?,?,?,?,?,?,?,?)`);
for (const it of SEED_CATALOG)
  seedStmt.run(`${it.kind}:${it.slug}`, it.kind, it.slug, it.name, it.name_zh, it.price_cents, it.art, it.sort);

/* ---------------- helpers ---------------- */
const id = (p) => p + randomBytes(9).toString('base64url');
const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};
const readBody = (req) => new Promise((resolve) => {
  let s = ''; req.on('data', (c) => (s += c)); req.on('end', () => {
    try { resolve(s ? JSON.parse(s) : {}); } catch { resolve({}); }
  });
});
const sign = (payload) => {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
};
const verify = (token) => {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expect = createHmac('sha256', SECRET).update(body).digest('base64url');
  if (sig.length !== expect.length ||
      !timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
  return payload.exp > Date.now() ? payload : null;
};
const authUser = (req) => {
  const p = verify((req.headers.authorization || '').replace(/^Bearer /, ''));
  return p ? db.prepare('SELECT * FROM users WHERE id=?').get(p.sub) : null;
};
const publicUser = (u) => u && ({ id: u.id, nickname: u.nickname, avatar: u.avatar });
const issueToken = (u) => sign({ sub: u.id, exp: Date.now() + 30 * 864e5 });
const catalogItem = (kind, slug) =>
  db.prepare('SELECT * FROM catalog_items WHERE kind=? AND slug=? AND active=1').get(kind, slug);
const bouquetView = (b) => ({
  id: b.id, status: b.status, recipient_name: b.recipient_name, note: b.note,
  total_cents: b.total_cents, snapshot: JSON.parse(b.snapshot), reply: b.reply,
  share_token: b.share_token, created_at: b.created_at,
  sent_at: b.sent_at, received_at: b.received_at,
});

/* ---------------- auth ---------------- */
// Email code login. DEV_AUTH=1 returns the code in the response (local dev only);
// in production plug an email/SMS sender where marked.
async function emailCode(req, res) {
  const { email } = await readBody(req);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email || '')) return json(res, 400, { error: 'invalid email' });
  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.prepare('INSERT OR REPLACE INTO login_codes VALUES (?,?,?)')
    .run(email, code, Date.now() + 10 * 60e3);
  // TODO(production): send `code` via email provider here.
  json(res, 200, { ok: true, ...(DEV_AUTH ? { dev_code: code } : {}) });
}
async function emailLogin(req, res) {
  const { email, code, nickname } = await readBody(req);
  const row = db.prepare('SELECT * FROM login_codes WHERE email=?').get(email || '');
  if (!row || row.code !== String(code) || row.expires_at < Date.now())
    return json(res, 401, { error: 'invalid or expired code' });
  db.prepare('DELETE FROM login_codes WHERE email=?').run(email);
  let user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user) {
    user = { id: id('u_'), email, nickname: nickname || email.split('@')[0] };
    db.prepare('INSERT INTO users (id,email,nickname) VALUES (?,?,?)')
      .run(user.id, user.email, user.nickname);
  }
  json(res, 200, { token: issueToken(user), user: publicUser(user) });
}
// WeChat mini-program login: client wx.login() -> code -> code2session -> openid.
// Personal-subject mini programs can use this; website QR login cannot (needs
// an enterprise open-platform account). Set WECHAT_MINI_APPID / _SECRET to enable.
async function wechatMiniLogin(req, res) {
  const appid = process.env.WECHAT_MINI_APPID, secret = process.env.WECHAT_MINI_SECRET;
  if (!appid || !secret) return json(res, 501, { error: 'wechat mini login not configured' });
  const { code, nickname, avatar } = await readBody(req);
  const url = 'https://api.weixin.qq.com/sns/jscode2session' +
    `?appid=${appid}&secret=${secret}&js_code=${encodeURIComponent(code || '')}&grant_type=authorization_code`;
  const data = await (await fetch(url)).json();
  if (!data.openid) return json(res, 401, { error: 'wechat login failed', detail: data.errmsg });
  let user = db.prepare('SELECT * FROM users WHERE wechat_openid=?').get(data.openid);
  if (!user) {
    user = { id: id('u_'), nickname: nickname || '微信用户', avatar: avatar || null };
    db.prepare('INSERT INTO users (id,nickname,avatar,wechat_openid,wechat_unionid) VALUES (?,?,?,?,?)')
      .run(user.id, user.nickname, user.avatar, data.openid, data.unionid || null);
  }
  json(res, 200, { token: issueToken(user), user: publicUser(user) });
}

/* ---------------- bouquets ---------------- */
async function createBouquet(req, res, user) {
  const { stems, vase, wrap, ribbon, note, recipient_name } = await readBody(req);
  if (!Array.isArray(stems) || stems.length < 1 || stems.length > 30)
    return json(res, 400, { error: 'stems must be 1..30 flower slugs' });
  const items = [];
  let total = 0;
  for (const slug of stems) {
    const f = catalogItem('flower', slug);
    if (!f) return json(res, 400, { error: `unknown flower: ${slug}` });
    items.push({ slug: f.slug, name: f.name, name_zh: f.name_zh, art: f.art, price_cents: f.price_cents });
    total += f.price_cents;
  }
  const parts = {};
  for (const [kind, slug] of [['vase', vase], ['wrap', wrap], ['ribbon', ribbon]]) {
    if (!slug) continue;
    const it = catalogItem(kind, slug);
    if (!it) return json(res, 400, { error: `unknown ${kind}: ${slug}` });
    parts[kind] = { slug: it.slug, name: it.name, name_zh: it.name_zh, art: it.art, price_cents: it.price_cents };
    total += it.price_cents;
  }
  // Snapshot freezes names/prices/art so later catalog edits never change a sent bouquet.
  const snapshot = { stems: items, ...parts };
  const b = { id: id('b_'), share_token: randomBytes(12).toString('base64url') };
  db.prepare(`INSERT INTO bouquets (id,owner_id,recipient_name,note,snapshot,total_cents,share_token)
              VALUES (?,?,?,?,?,?,?)`)
    .run(b.id, user.id, recipient_name || null, String(note || '').slice(0, 200),
         JSON.stringify(snapshot), total, b.share_token);
  json(res, 201, bouquetView(db.prepare('SELECT * FROM bouquets WHERE id=?').get(b.id)));
}
function sendBouquet(res, user, bouquetId) {
  const b = db.prepare('SELECT * FROM bouquets WHERE id=? AND owner_id=?').get(bouquetId, user.id);
  if (!b) return json(res, 404, { error: 'bouquet not found' });
  db.prepare(`UPDATE bouquets SET status='sent', sent_at=datetime('now') WHERE id=?`).run(b.id);
  json(res, 200, { ...bouquetView(db.prepare('SELECT * FROM bouquets WHERE id=?').get(b.id)),
                   share_path: `/receive/${b.share_token}` });
}
// Public: whoever holds the share link can view the bouquet (no login needed to
// see the flowers); logging in lets her claim it into "received" and reply.
function viewShared(res, token) {
  const b = db.prepare('SELECT * FROM bouquets WHERE share_token=?').get(token);
  if (!b || b.status === 'saved') return json(res, 404, { error: 'bouquet not found' });
  const sender = db.prepare('SELECT * FROM users WHERE id=?').get(b.owner_id);
  json(res, 200, { ...bouquetView(b), share_token: undefined, sender: publicUser(sender) });
}
async function claimShared(req, res, user, token) {
  const b = db.prepare('SELECT * FROM bouquets WHERE share_token=?').get(token);
  if (!b || b.status === 'saved') return json(res, 404, { error: 'bouquet not found' });
  if (b.owner_id === user.id) return json(res, 400, { error: 'cannot receive your own bouquet' });
  const { reply } = await readBody(req);
  db.prepare(`UPDATE bouquets SET recipient_id=?, status='received',
              received_at=datetime('now'), reply=COALESCE(?,reply) WHERE id=?`)
    .run(user.id, reply ? String(reply).slice(0, 200) : null, b.id);
  json(res, 200, bouquetView(db.prepare('SELECT * FROM bouquets WHERE id=?').get(b.id)));
}

/* ---------------- admin catalog ---------------- */
async function adminCatalog(req, res, method, itemId) {
  if (!ADMIN_TOKEN || req.headers['x-admin-token'] !== ADMIN_TOKEN)
    return json(res, 403, { error: 'admin token required' });
  if (method === 'POST') {
    const b = await readBody(req);
    if (!['flower', 'vase', 'wrap', 'ribbon'].includes(b.kind) || !b.slug || !b.name)
      return json(res, 400, { error: 'kind, slug, name required' });
    db.prepare(`INSERT OR REPLACE INTO catalog_items
      (id,kind,slug,name,name_zh,price_cents,art,sort,active) VALUES (?,?,?,?,?,?,?,?,1)`)
      .run(`${b.kind}:${b.slug}`, b.kind, b.slug, b.name, b.name_zh || null,
           b.price_cents | 0, b.art || b.slug, b.sort | 0);
    return json(res, 201, catalogItem(b.kind, b.slug));
  }
  if (method === 'PATCH' && itemId) {
    const b = await readBody(req);
    const cur = db.prepare('SELECT * FROM catalog_items WHERE id=?').get(itemId);
    if (!cur) return json(res, 404, { error: 'item not found' });
    db.prepare(`UPDATE catalog_items SET name=?,name_zh=?,price_cents=?,art=?,sort=?,active=? WHERE id=?`)
      .run(b.name ?? cur.name, b.name_zh ?? cur.name_zh, b.price_cents ?? cur.price_cents,
           b.art ?? cur.art, b.sort ?? cur.sort, b.active ?? cur.active, itemId);
    return json(res, 200, db.prepare('SELECT * FROM catalog_items WHERE id=?').get(itemId));
  }
  if (method === 'DELETE' && itemId) {
    db.prepare('UPDATE catalog_items SET active=0 WHERE id=?').run(itemId);
    return json(res, 200, { ok: true });
  }
  json(res, 405, { error: 'method not allowed' });
}

/* ---------------- router ---------------- */
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const path = url.pathname;
  try {
    if (path === '/api/health') return json(res, 200, { ok: true });
    if (path === '/api/catalog') {
      const items = db.prepare(
        'SELECT kind,slug,name,name_zh,price_cents,art,sort FROM catalog_items WHERE active=1 ORDER BY kind,sort').all();
      const grouped = {};
      for (const it of items) (grouped[it.kind] ||= []).push(it);
      return json(res, 200, grouped);
    }
    if (path === '/api/auth/guest' && req.method === 'POST') {
      const { nickname } = await readBody(req);
      const user = { id: id('u_'), nickname: String(nickname || 'Guest').slice(0, 40) };
      db.prepare('INSERT INTO users (id,nickname) VALUES (?,?)').run(user.id, user.nickname);
      return json(res, 200, { token: issueToken(user), user: publicUser(user) });
    }
    if (path === '/api/auth/email-code' && req.method === 'POST') return emailCode(req, res);
    if (path === '/api/auth/email' && req.method === 'POST') return emailLogin(req, res);
    if (path === '/api/auth/wechat-mini' && req.method === 'POST') return wechatMiniLogin(req, res);
    if (path.startsWith('/api/admin/catalog'))
      return adminCatalog(req, res, req.method, decodeURIComponent(path.split('/')[4] || ''));
    const shared = path.match(/^\/api\/shared\/([\w-]+)(\/claim)?$/);
    if (shared && req.method === 'GET') return viewShared(res, shared[1]);
    if (path.startsWith('/assets/') && req.method === 'GET') {
      const name = decodeURIComponent(path.slice('/assets/'.length));
      if (!/^[\w-]+\.webp$/.test(name)) return json(res, 404, { error: 'not found' });
      try {
        const buf = await readFile(join(ROOT, 'assets', name));
        res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400' });
        return res.end(buf);
      } catch { return json(res, 404, { error: 'not found' }); }
    }
    if (path === '/' || path.startsWith('/receive/')) {
      const html = await readFile(join(ROOT, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }

    const user = authUser(req);
    if (!user) return json(res, 401, { error: 'login required' });
    if (path === '/api/me') return json(res, 200, publicUser(user));
    if (shared && shared[2] && req.method === 'POST') return claimShared(req, res, user, shared[1]);
    if (path === '/api/bouquets' && req.method === 'POST') return createBouquet(req, res, user);
    if (path === '/api/bouquets/mine')
      return json(res, 200, db.prepare(
        'SELECT * FROM bouquets WHERE owner_id=? ORDER BY created_at DESC').all(user.id).map(bouquetView));
    if (path === '/api/bouquets/received')
      return json(res, 200, db.prepare(
        'SELECT * FROM bouquets WHERE recipient_id=? ORDER BY received_at DESC').all(user.id).map(bouquetView));
    const send = path.match(/^\/api\/bouquets\/([\w-]+)\/send$/);
    if (send && req.method === 'POST') return sendBouquet(res, user, send[1]);

    json(res, 404, { error: 'not found' });
  } catch (e) {
    console.error(e);
    json(res, 500, { error: 'server error' });
  }
});
server.listen(PORT, () => console.log(`flowers-diy server on http://localhost:${PORT}`));
