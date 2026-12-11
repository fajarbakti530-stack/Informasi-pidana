const express = require('express');
const multer = require('multer');
const { createClient } = require('@libsql/client');
const helmet = require('helmet');
const crypto = require('node:crypto');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = __dirname;

const databaseUrl = process.env.TURSO_DATABASE_URL;
const databaseToken = process.env.TURSO_AUTH_TOKEN;
if (!databaseUrl || !databaseToken) {
  console.error('Konfigurasi Turso belum lengkap. Isi TURSO_DATABASE_URL dan TURSO_AUTH_TOKEN.');
  process.exit(1);
}
const db = createClient({ url: databaseUrl, authToken: databaseToken });

const FILESTACK_API_KEY = process.env.FILESTACK_API_KEY;
const FILESTACK_APP_SECRET = process.env.FILESTACK_APP_SECRET;
if (!FILESTACK_API_KEY || !FILESTACK_APP_SECRET) {
  console.error('Konfigurasi Filestack belum lengkap. Isi FILESTACK_API_KEY dan FILESTACK_APP_SECRET.');
  process.exit(1);
}

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;
const secret = process.env.SESSION_SECRET;
if (!username || !password || password.length < 12 || !secret || secret.length < 32) {
  console.error('Konfigurasi belum aman. Isi ADMIN_USERNAME, ADMIN_PASSWORD (minimal 12 karakter), dan SESSION_SECRET (minimal 32 karakter).');
  process.exit(1);
}

const allowedFields = [
  'Teori dan asas hukum pidana',
  'Hukum pidana materiil',
  'Hukum acara pidana',
  'Pemidanaan dan pemasyarakatan',
  'Tindak pidana khusus',
  'Pidana lingkungan',
  'Siber dan teknologi',
  'Pidana anak',
  'Kriminologi dan viktimologi',
  'Ilmu forensik dan kriminalistik'
];
const statuses = ['Masuk', 'Dalam Review', 'Disetujui', 'Ditolak', 'Terbit'];
const hash = value => crypto.createHash('sha256').update(value).digest();
const safeEqual = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

function signFilestackPolicy(policy) {
  const encoded = Buffer.from(JSON.stringify(policy)).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_');
  const signature = crypto.createHmac('sha256', FILESTACK_APP_SECRET).update(encoded).digest('hex');
  return { policy: encoded, signature };
}
function filestackReadUrl(handle) {
  const signed = signFilestackPolicy({
    expiry: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
    call: ['read'],
    handle
  });
  return 'https://cdn.filestackcontent.com/' + encodeURIComponent(handle) +
    '?policy=' + encodeURIComponent(signed.policy) + '&signature=' + encodeURIComponent(signed.signature);
}
async function deleteFilestackFile(handle) {
  const signed = signFilestackPolicy({
    expiry: Math.floor(Date.now() / 1000) + 5 * 60,
    call: ['remove'],
    handle
  });
  const url = new URL('https://www.filestackapi.com/api/file/' + encodeURIComponent(handle));
  url.searchParams.set('key', FILESTACK_API_KEY);
  url.searchParams.set('policy', signed.policy);
  url.searchParams.set('signature', signed.signature);
  const response = await fetch(url, { method: 'DELETE' });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('Filestack delete failed:', response.status, detail);
    throw new Error('Berkas tidak dapat dihapus dari Filestack.');
  }
}
async function uploadToFilestack(file, category) {
  const signed = signFilestackPolicy({
    expiry: Math.floor(Date.now() / 1000) + 5 * 60,
    call: ['pick', 'store'],
    maxSize: file.size
  });
  const url = new URL('https://www.filestackapi.com/api/store/S3');
  url.searchParams.set('key', FILESTACK_API_KEY);
  url.searchParams.set('policy', signed.policy);
  url.searchParams.set('signature', signed.signature);
  url.searchParams.set('filename', file.originalname);
  url.searchParams.set('mimetype', file.mimetype);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': file.mimetype || 'application/octet-stream' },
    body: file.buffer
  });
  const data = await response.json().catch(() => ({}));
  const returnedUrl = typeof data.url === 'string' ? data.url : '';
  const returnedHandle = data.handle || (returnedUrl ? new URL(returnedUrl).pathname.split('/').filter(Boolean).pop() : '');
  if (!response.ok || !returnedHandle) {
    console.error('Filestack upload failed:', response.status, data);
    throw new Error('Filestack gagal menyimpan berkas. Periksa konfigurasi aplikasi Filestack.');
  }
  return {
    handle: returnedHandle,
    url: returnedUrl || 'https://cdn.filestackcontent.com/' + returnedHandle,
    filename: data.filename || file.originalname,
    size: Number(data.size || file.size),
    mimetype: data.mimetype || data.type || file.mimetype,
    category
  };
}
function signDesignUrls(value) {
  if (typeof value === 'string' && /^https:\/\/cdn\.filestackcontent\.com\/[A-Za-z0-9_-]+(?:\?.*)?$/.test(value)) {
    const handle = new URL(value).pathname.split('/').filter(Boolean)[0];
    return handle ? filestackReadUrl(handle) : value;
  }
  if (Array.isArray(value)) return value.map(signDesignUrls);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, signDesignUrls(item)]));
  }
  return value;
}
function normalizeDesignUrls(value) {
  if (typeof value === 'string' && value.startsWith('https://cdn.filestackcontent.com/')) {
    const url = new URL(value);
    return url.origin + url.pathname;
  }
  if (Array.isArray(value)) return value.map(normalizeDesignUrls);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeDesignUrls(item)]));
  }
  return value;
}

function makeToken() {
  const payload = Buffer.from(JSON.stringify({
    u: username,
    exp: Date.now() + 8 * 60 * 60 * 1000,
    nonce: crypto.randomBytes(12).toString('hex')
  })).toString('base64url');
  return payload + '.' + crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}
function validToken(token) {
  try {
    const [payload, signature] = String(token || '').split('.');
    if (!payload || !signature) return false;
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    if (!safeEqual(expected, signature)) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.u === username && data.exp > Date.now();
  } catch {
    return false;
  }
}
function getCookieToken(req) {
  return (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('ip_admin='))?.slice(9);
}
function auth(req, res, next) {
  if (!validToken(getCookieToken(req))) return res.status(401).json({ error: 'Unauthorized' });
  next();
}
function sameOrigin(req, res, next) {
  const origin = req.get('origin');
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.host !== req.get('host')) return res.status(403).json({ error: 'Permintaan lintas asal ditolak.' });
    } catch {
      return res.status(403).json({ error: 'Origin tidak valid.' });
    }
  }
  next();
}
const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: '5mb' }));
app.use('/api', sameOrigin);
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

const memoryStorage = multer.memoryStorage();
const manuscriptUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = require('node:path').extname(file.originalname).toLowerCase();
    if (!['.pdf', '.doc', '.docx'].includes(ext)) return cb(new Error('Format naskah harus PDF, DOC, atau DOCX.'));
    cb(null, true);
  }
});
const mediaUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = require('node:path').extname(file.originalname).toLowerCase();
    const allowed = ['.png', '.jpg', '.jpeg', '.webp', '.ico', '.mp4', '.webm'];
    if (!allowed.includes(ext)) return cb(new Error('Format media harus PNG, JPG, WEBP, ICO, MP4, atau WEBM.'));
    if (!/^(image\/(png|jpeg|webp|x-icon|vnd\.microsoft\.icon)|video\/(mp4|webm))$/.test(file.mimetype)) {
      return cb(new Error('Jenis media tidak sesuai dengan format berkas.'));
    }
    cb(null, true);
  }
});

const publicRow = row => ({
  id: row.id,
  author: row.author,
  email: row.email,
  identity: row.identity,
  title: row.title,
  field: row.field,
  abstract: row.abstract,
  fileName: row.file_name,
  fileSize: Number(row.file_size),
  status: row.status,
  editorNote: row.editor_note,
  createdAt: row.created_at,
  publishedAt: row.published_at
});

async function initializeDatabase() {
  await db.batch([
    'CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY, author TEXT NOT NULL, email TEXT NOT NULL, identity TEXT DEFAULT \'\', title TEXT NOT NULL, field TEXT NOT NULL, abstract TEXT NOT NULL, file_name TEXT NOT NULL, stored_name TEXT NOT NULL, file_type TEXT NOT NULL, file_size INTEGER NOT NULL, status TEXT NOT NULL DEFAULT \'Masuk\', editor_note TEXT DEFAULT \'\', created_at TEXT NOT NULL, published_at TEXT DEFAULT \'\')',
    'CREATE INDEX IF NOT EXISTS idx_submissions_created_at ON submissions(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_submissions_status_published ON submissions(status, published_at)'
  ], 'write');
  console.log('Koneksi dan skema database Turso siap.');
}

app.post('/api/login', (req, res) => {
  const { username: inputUser, password: inputPassword } = req.body || {};
  if (
    typeof inputUser !== 'string' ||
    typeof inputPassword !== 'string' ||
    !safeEqual(hash(inputUser).toString('hex'), hash(username).toString('hex')) ||
    !safeEqual(hash(inputPassword).toString('hex'), hash(password).toString('hex'))
  ) return res.status(401).json({ error: 'Nama pengguna atau kata sandi salah.' });
  res.cookie('ip_admin', makeToken(), {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: 8 * 60 * 60 * 1000,
    path: '/'
  });
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => res.json({ authenticated: validToken(getCookieToken(req)) }));
app.post('/api/logout', (req, res) => {
  res.clearCookie('ip_admin', { httpOnly: true, sameSite: 'strict', secure: process.env.COOKIE_SECURE === 'true', path: '/' });
  res.json({ ok: true });
});

app.post('/api/submissions', manuscriptUpload.single('manuscript'), asyncRoute(async (req, res) => {
  const body = req.body || {};
  for (const key of ['author', 'email', 'title', 'field', 'abstract']) {
    if (typeof body[key] !== 'string' || !body[key].trim()) return res.status(400).json({ error: 'Lengkapi semua kolom wajib.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || body.email.length > 160) return res.status(400).json({ error: 'Alamat email tidak valid.' });
  if (!allowedFields.includes(body.field)) return res.status(400).json({ error: 'Bidang hukum tidak valid.' });
  if (body.author.length > 120 || body.title.length > 220 || body.abstract.length > 1800 || String(body.identity || '').length > 120) {
    return res.status(400).json({ error: 'Ada isian yang melebihi batas karakter.' });
  }
  if (!req.file) return res.status(400).json({ error: 'Unggah file naskah terlebih dahulu.' });
  const uploaded = await uploadToFilestack(req.file, 'manuscript');
  const id = 'IP-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  await db.execute({
    sql: 'INSERT INTO submissions (id, author, email, identity, title, field, abstract, file_name, stored_name, file_type, file_size, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'Masuk\', ?)',
    args: [id, body.author.trim(), body.email.trim(), String(body.identity || '').trim(), body.title.trim(), body.field, body.abstract.trim(), uploaded.filename, uploaded.handle, uploaded.mimetype, uploaded.size, new Date().toISOString()]
  });
  res.status(201).json({ ok: true, id });
}));

app.post('/api/media', auth, mediaUpload.single('file'), asyncRoute(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Pilih berkas media terlebih dahulu.' });
  if (req.file.size > 12 * 1024 * 1024) return res.status(413).json({ error: 'Ukuran media maksimal 12 MB.' });
  const uploaded = await uploadToFilestack(req.file, 'visual-media');
  res.status(201).json({ ok: true, url: filestackReadUrl(uploaded.handle), handle: uploaded.handle, filename: uploaded.filename, size: uploaded.size });
}));

app.get('/api/site-settings', asyncRoute(async (req, res) => {
  const result = await db.execute({ sql: 'SELECT value FROM site_settings WHERE key = ?', args: ['visual'] });
  if (!result.rows.length) return res.json({ design: null });
  try {
    return res.json({ design: signDesignUrls(JSON.parse(result.rows[0].value)) });
  } catch {
    return res.status(500).json({ error: 'Pengaturan tampilan rusak.' });
  }
}));

app.put('/api/site-settings', auth, asyncRoute(async (req, res) => {
  const design = req.body?.design;
  if (!design || typeof design !== 'object' || Array.isArray(design)) return res.status(400).json({ error: 'Format pengaturan tidak valid.' });
  const raw = JSON.stringify(normalizeDesignUrls(design));
  if (Buffer.byteLength(raw, 'utf8') > 5 * 1024 * 1024) return res.status(413).json({ error: 'Ukuran pengaturan desain maksimal 5 MB. Unggah media melalui Filestack.' });
  const updatedAt = new Date().toISOString();
  await db.execute({
    sql: 'INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
    args: ['visual', raw, updatedAt]
  });
  res.json({ ok: true, updatedAt });
}));

app.get('/api/articles', asyncRoute(async (req, res) => {
  const result = await db.execute({
    sql: 'SELECT author, title, field, abstract, published_at FROM submissions WHERE status = ? ORDER BY published_at DESC, created_at DESC',
    args: ['Terbit']
  });
  res.json(result.rows.map(row => ({ author: row.author, title: row.title, field: row.field, abstract: row.abstract, publishedAt: row.published_at })));
}));

app.get('/api/submissions', auth, asyncRoute(async (req, res) => {
  const result = await db.execute({ sql: 'SELECT * FROM submissions ORDER BY created_at DESC', args: [] });
  res.json(result.rows.map(publicRow));
}));

app.get('/api/submissions/:id/file', auth, asyncRoute(async (req, res) => {
  const result = await db.execute({ sql: 'SELECT * FROM submissions WHERE id = ?', args: [req.params.id] });
  const row = result.rows[0];
  if (!row) return res.status(404).json({ error: 'Naskah tidak ditemukan.' });
  const signedUrl = filestackReadUrl(row.stored_name);
  res.redirect(302, signedUrl + '&dl=true');
}));

app.patch('/api/submissions/:id', auth, asyncRoute(async (req, res) => {
  const result = await db.execute({ sql: 'SELECT * FROM submissions WHERE id = ?', args: [req.params.id] });
  const row = result.rows[0];
  if (!row) return res.status(404).json({ error: 'Naskah tidak ditemukan.' });
  const { status, editorNote } = req.body || {};
  if (status !== undefined && !statuses.includes(status)) return res.status(400).json({ error: 'Status tidak valid.' });
  if (editorNote !== undefined && (typeof editorNote !== 'string' || editorNote.length > 5000)) return res.status(400).json({ error: 'Catatan redaksi tidak valid.' });
  const nextStatus = status ?? row.status;
  const note = editorNote ?? row.editor_note;
  const publishedAt = nextStatus === 'Terbit' ? (row.published_at || new Date().toLocaleDateString('id-ID')) : '';
  await db.execute({
    sql: 'UPDATE submissions SET status = ?, editor_note = ?, published_at = ? WHERE id = ?',
    args: [nextStatus, note, publishedAt, row.id]
  });
  res.json({ ok: true });
}));

app.delete('/api/submissions/:id', auth, asyncRoute(async (req, res) => {
  const result = await db.execute({ sql: 'SELECT * FROM submissions WHERE id = ?', args: [req.params.id] });
  const row = result.rows[0];
  if (!row) return res.status(404).json({ error: 'Naskah tidak ditemukan.' });
  await deleteFilestackFile(row.stored_name);
  await db.execute({ sql: 'DELETE FROM submissions WHERE id = ?', args: [row.id] });
  res.json({ ok: true });
}));

app.use(express.static(ROOT, {
  index: 'index.html',
  dotfiles: 'deny',
  setHeaders: (res, file) => { if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); }
}));

app.use((error, req, res, next) => {
  console.error(error);
  const message = error instanceof multer.MulterError
    ? (error.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 15 MB.' : 'Unggahan file tidak valid.')
    : error.message || 'Terjadi kesalahan server.';
  res.status(400).json({ error: message });
});

initializeDatabase()
  .then(() => app.listen(PORT, HOST, () => console.log('INFORMASI PIDANA berjalan di http://' + HOST + ':' + PORT)))
  .catch(error => {
    console.error('Gagal menginisialisasi database Turso:', error);
    process.exit(1);
  });
