const express = require('express');
const multer = require('multer');
const Database = require('better-sqlite3');
const helmet = require('helmet');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = __dirname;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'informasi-pidana.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS submissions (
 id TEXT PRIMARY KEY, author TEXT NOT NULL, email TEXT NOT NULL, identity TEXT DEFAULT '',
 title TEXT NOT NULL, field TEXT NOT NULL, abstract TEXT NOT NULL,
 file_name TEXT NOT NULL, stored_name TEXT NOT NULL, file_type TEXT NOT NULL, file_size INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'Masuk', editor_note TEXT DEFAULT '', created_at TEXT NOT NULL, published_at TEXT DEFAULT ''
)`);

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;
const secret = process.env.SESSION_SECRET;
if (!username || !password || password.length < 12 || !secret || secret.length < 32) {
 console.error('Konfigurasi belum aman. Isi ADMIN_USERNAME, ADMIN_PASSWORD (minimal 12 karakter), dan SESSION_SECRET (minimal 32 karakter) pada .env.');
 process.exit(1);
}
const allowedFields = ['Teori dan asas hukum pidana','Hukum pidana materiil','Hukum acara pidana','Pemidanaan dan pemasyarakatan','Tindak pidana khusus','Pidana lingkungan','Siber dan teknologi','Pidana anak','Kriminologi dan viktimologi','Ilmu forensik dan kriminalistik'];
const statuses = ['Masuk','Dalam Review','Disetujui','Ditolak','Terbit'];
const hash = value => crypto.createHash('sha256').update(value).digest();
const safeEqual = (a,b) => { const x=Buffer.from(a), y=Buffer.from(b); return x.length===y.length && crypto.timingSafeEqual(x,y); };
function makeToken(){const payload=Buffer.from(JSON.stringify({u:username,exp:Date.now()+8*60*60*1000,nonce:crypto.randomBytes(12).toString('hex')})).toString('base64url');return payload+'.'+crypto.createHmac('sha256',secret).update(payload).digest('base64url')}
function validToken(token){try{const [p,s]=String(token||'').split('.');if(!p||!s)return false;const sig=crypto.createHmac('sha256',secret).update(p).digest('base64url');if(!safeEqual(sig,s))return false;const data=JSON.parse(Buffer.from(p,'base64url').toString());return data.u===username&&data.exp>Date.now()}catch{return false}}
function auth(req,res,next){const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ip_admin='))?.slice(9);if(!validToken(token))return res.status(401).json({error:'Unauthorized'});next()}
function sameOrigin(req,res,next){const origin=req.get('origin');if(origin){try{const u=new URL(origin);if(u.host!==req.get('host'))return res.status(403).json({error:'Permintaan lintas asal ditolak.'})}catch{return res.status(403).json({error:'Origin tidak valid.'})}}next()}
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:false,crossOriginEmbedderPolicy:false}));
app.use(express.json({limit:'30mb'}));
app.use('/api',sameOrigin);
app.use((req,res,next)=>{res.setHeader('Cache-Control','no-store');next()});
const upload=multer({storage:multer.diskStorage({destination:(req,file,cb)=>cb(null,UPLOAD_DIR),filename:(req,file,cb)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).toLowerCase())}),limits:{fileSize:15*1024*1024,files:1},fileFilter:(req,file,cb)=>{const ext=path.extname(file.originalname).toLowerCase();if(!['.pdf','.doc','.docx'].includes(ext))return cb(new Error('Format naskah harus PDF, DOC, atau DOCX.'));cb(null,true)}});
const publicRow = r => ({id:r.id,author:r.author,email:r.email,identity:r.identity,title:r.title,field:r.field,abstract:r.abstract,fileName:r.file_name,fileSize:r.file_size,status:r.status,editorNote:r.editor_note,createdAt:r.created_at,publishedAt:r.published_at});
const selectAll=db.prepare('SELECT * FROM submissions ORDER BY created_at DESC');
app.post('/api/login',(req,res)=>{const {username: u,password:p}=req.body||{};if(typeof u!=='string'||typeof p!=='string'||!safeEqual(hash(u).toString('hex'),hash(username).toString('hex'))||!safeEqual(hash(p).toString('hex'),hash(password).toString('hex')))return res.status(401).json({error:'Nama pengguna atau kata sandi salah.'});res.cookie('ip_admin',makeToken(),{httpOnly:true,sameSite:'strict',secure:process.env.COOKIE_SECURE==='true',maxAge:8*60*60*1000,path:'/'});res.json({ok:true})});
app.get('/api/me',(req,res)=>{const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ip_admin='))?.slice(9);res.json({authenticated:validToken(token)})});
app.post('/api/logout',(req,res)=>{res.clearCookie('ip_admin',{httpOnly:true,sameSite:'strict',secure:process.env.COOKIE_SECURE==='true',path:'/'});res.json({ok:true})});
app.post('/api/submissions',upload.single('manuscript'),(req,res)=>{try{const b=req.body||{};const required=['author','email','title','field','abstract'];for(const k of required)if(typeof b[k]!=='string'||!b[k].trim())return res.status(400).json({error:'Lengkapi semua kolom wajib.'});if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)||b.email.length>160)return res.status(400).json({error:'Alamat email tidak valid.'});if(!allowedFields.includes(b.field))return res.status(400).json({error:'Bidang hukum tidak valid.'});if(b.author.length>120||b.title.length>220||b.abstract.length>1800||String(b.identity||'').length>120)return res.status(400).json({error:'Ada isian yang melebihi batas karakter.'});if(!req.file)return res.status(400).json({error:'Unggah file naskah terlebih dahulu.'});const id='IP-'+Date.now().toString(36).toUpperCase()+'-'+crypto.randomBytes(3).toString('hex').toUpperCase();db.prepare(`INSERT INTO submissions (id,author,email,identity,title,field,abstract,file_name,stored_name,file_type,file_size,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,'Masuk',?)`).run(id,b.author.trim(),b.email.trim(),String(b.identity||'').trim(),b.title.trim(),b.field,b.abstract.trim(),path.basename(req.file.originalname),req.file.filename,req.file.mimetype,req.file.size,new Date().toISOString());res.status(201).json({ok:true,id})}catch(e){if(req.file)fs.rmSync(req.file.path,{force:true});console.error(e);res.status(500).json({error:'Naskah gagal disimpan ke server.'})}});
// Pengaturan tampilan dibaca publik, tetapi hanya admin yang dapat mengubahnya.
app.get('/api/site-settings',(req,res)=>{const row=db.prepare("SELECT value FROM site_settings WHERE key='visual'").get();if(!row)return res.json({design:null});try{return res.json({design:JSON.parse(row.value)})}catch{return res.status(500).json({error:'Pengaturan tampilan rusak.'})}});
app.put('/api/site-settings',auth,(req,res)=>{const design=req.body?.design;if(!design||typeof design!=='object'||Array.isArray(design))return res.status(400).json({error:'Format pengaturan tidak valid.'});const raw=JSON.stringify(design);if(Buffer.byteLength(raw,'utf8')>25*1024*1024)return res.status(413).json({error:'Ukuran desain maksimal 25 MB.'});db.prepare("INSERT INTO site_settings(key,value,updated_at) VALUES('visual',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").run(raw,new Date().toISOString());res.json({ok:true,updatedAt:new Date().toISOString()})});

app.get('/api/articles',(req,res)=>{const rows=db.prepare("SELECT author,title,field,abstract,published_at FROM submissions WHERE status='Terbit' ORDER BY published_at DESC,created_at DESC").all();res.json(rows.map(r=>({author:r.author,title:r.title,field:r.field,abstract:r.abstract,publishedAt:r.published_at}))) });
app.get('/api/submissions',auth,(req,res)=>res.json(selectAll.all().map(publicRow)));
app.get('/api/submissions/:id/file',auth,(req,res)=>{const r=db.prepare('SELECT * FROM submissions WHERE id=?').get(req.params.id);if(!r)return res.status(404).json({error:'Naskah tidak ditemukan.'});const file=path.join(UPLOAD_DIR,path.basename(r.stored_name));if(!fs.existsSync(file))return res.status(404).json({error:'Berkas tidak ditemukan di server.'});res.download(file,r.file_name)});
app.patch('/api/submissions/:id',auth,(req,res)=>{const r=db.prepare('SELECT * FROM submissions WHERE id=?').get(req.params.id);if(!r)return res.status(404).json({error:'Naskah tidak ditemukan.'});const {status,editorNote}=req.body||{};if(status!==undefined&&!statuses.includes(status))return res.status(400).json({error:'Status tidak valid.'});if(editorNote!==undefined&&(typeof editorNote!=='string'||editorNote.length>5000))return res.status(400).json({error:'Catatan redaksi tidak valid.'});const nextStatus=status??r.status;const note=editorNote??r.editor_note;const publishedAt=nextStatus==='Terbit'?(r.published_at||new Date().toLocaleDateString('id-ID')):'';db.prepare('UPDATE submissions SET status=?,editor_note=?,published_at=? WHERE id=?').run(nextStatus,note,publishedAt,r.id);res.json({ok:true})});
app.delete('/api/submissions/:id',auth,(req,res)=>{const r=db.prepare('SELECT * FROM submissions WHERE id=?').get(req.params.id);if(!r)return res.status(404).json({error:'Naskah tidak ditemukan.'});db.prepare('DELETE FROM submissions WHERE id=?').run(r.id);fs.rmSync(path.join(UPLOAD_DIR,path.basename(r.stored_name)),{force:true});res.json({ok:true})});
app.use(express.static(ROOT,{index:'index.html',dotfiles:'deny',setHeaders:(res,file)=>{if(file.endsWith('.html'))res.setHeader('Cache-Control','no-cache')}}));
app.use((err,req,res,next)=>{console.error(err);const msg=err instanceof multer.MulterError?(err.code==='LIMIT_FILE_SIZE'?'Ukuran file maksimal 15 MB.':'Unggahan file tidak valid.'):err.message||'Terjadi kesalahan server.';res.status(400).json({error:msg})});
app.listen(PORT,HOST,()=>console.log(`INFORMASI PIDANA berjalan di http://${HOST}:${PORT}`));
