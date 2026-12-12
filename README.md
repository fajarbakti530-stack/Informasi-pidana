# INFORMASI PIDANA

**Portal Informasi dan Literasi Hukum Pidana Indonesia**

INFORMASI PIDANA merupakan platform digital untuk menyediakan informasi, literatur, artikel ilmiah, peraturan perundang-undangan, dan putusan pengadilan di bidang hukum pidana Indonesia.

## Fitur Utama

### Panel Publik
- Menampilkan informasi dan artikel hukum pidana.
- Menyediakan fasilitas pengiriman naskah artikel.
- Menyediakan informasi sepuluh bidang hukum pidana.
- Menampilkan artikel yang telah dipublikasikan.

### Panel Admin dan Redaksi
- Login administrator.
- Melihat naskah yang masuk.
- Memeriksa dan mengelola pengajuan artikel.
- Mengubah status naskah dan memberikan catatan editorial.
- Mengunduh berkas naskah.
- Mengelola pengaturan visual website.

## Teknologi
- Node.js 20 atau lebih baru
- Express.js
- Turso (libSQL) sebagai database jarak jauh
- HTML, CSS, dan JavaScript
- Filestack untuk penyimpanan naskah, gambar, ikon, logo, dan video
- Multer untuk menerima unggahan sementara di memori server
- Helmet untuk pengamanan HTTP

## Struktur Proyek
- `index.html` — halaman utama dan editor visual.
- `admin.html` — panel administrator dan redaksi.
- `server.js` — server dan API aplikasi.
- `package.json` — konfigurasi proyek dan dependensi.
- `wrangler.jsonc` — konfigurasi deployment Cloudflare Workers.
- `worker.mjs` — entry point Cloudflare Workers.
- `local.js` — entry point untuk menjalankan aplikasi secara lokal.
- `.env.example` — contoh variabel lingkungan.

## Menjalankan Aplikasi Secara Lokal

Pastikan Node.js versi 20 atau lebih baru sudah terpasang.

1. Clone atau unduh repositori.
2. Buka terminal pada folder proyek.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`.
5. Isi `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN` dari dashboard Turso.
6. Isi `ADMIN_USERNAME`, `ADMIN_PASSWORD` (minimal 12 karakter), dan `SESSION_SECRET` (minimal 32 karakter).
7. Jalankan `npm start`.
8. Buka `http://localhost:8000`.

Aplikasi akan membuat tabel `site_settings` dan `submissions` secara otomatis pada database Turso saat server pertama kali berjalan.

## Database dan Penyimpanan Berkas

- Data pengajuan artikel, status redaksi, catatan editor, dan pengaturan visual disimpan pada Turso.
- Berkas naskah dikirim ke Filestack; database hanya menyimpan handle, nama, tipe, dan ukuran berkas.
- Logo, favicon, ikon, gambar bidang, video logo, dan video banner diunggah ke Filestack melalui endpoint admin yang memerlukan sesi login.
- Pengaturan desain visual disimpan sebagai JSON ringkas pada tabel `site_settings`, berisi URL aset Filestack, bukan data Base64.
- Server membuat policy dan signature HMAC-SHA256 untuk unggah, baca, dan hapus. App Secret tidak pernah dikirim ke browser. Untuk Cloudflare Workers, klien Turso diimpor melalui entry point web yang kompatibel dengan runtime Workers.
- Simpan salinan ekspor desain secara berkala.

## Deployment Cloudflare Workers

Aplikasi menggunakan Cloudflare Workers untuk menjalankan API dan menyajikan halaman statis dari folder `public/`. Build command dapat dikosongkan; deploy command menggunakan `npx wrangler deploy`. Turso tetap menjadi database jarak jauh dan Filestack tetap menjadi penyimpanan berkas/media. Jangan membuat database baru.

Tambahkan variabel berikut pada Settings → Variables and Secrets Worker:
- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `SESSION_SECRET` (minimal 32 karakter)
- `COOKIE_SECURE=true`
- `FILESTACK_API_KEY`
- `FILESTACK_APP_SECRET` (rahasia server; jangan pernah dimasukkan ke HTML atau JavaScript browser)

Jangan pernah memasukkan nilai rahasia ke source code atau repositori GitHub.

## Keamanan
- Jangan mengunggah file `.env` ke repositori publik.
- Jangan membagikan Auth Token Turso, kata sandi administrator, atau session secret.
- Gunakan HTTPS pada website produksi.
- Batasi akses panel administrator kepada pihak berwenang.
- Lakukan ekspor cadangan desain visual secara berkala.

## Status Proyek
Backend menggunakan Turso untuk database dan Filestack untuk penyimpanan berkas/media. Uji koneksi dan unggah wajib dilakukan sebelum mengaktifkan Security di dashboard Filestack.

---
**INFORMASI PIDANA**  
Portal Informasi dan Literasi Hukum Pidana Indonesia.
