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
- Multer untuk unggahan berkas sementara
- Helmet untuk pengamanan HTTP

## Struktur Proyek
- `index.html` — halaman utama dan editor visual.
- `admin.html` — panel administrator dan redaksi.
- `server.js` — server dan API aplikasi.
- `package.json` — konfigurasi proyek dan dependensi.
- `render.yaml` — konfigurasi deployment Render.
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
- Pada tahap migrasi ini, berkas naskah masih disimpan sementara pada filesystem server.
- Integrasi Filestack akan dilakukan pada tahap berikutnya agar naskah, gambar, ikon, logo, dan video tidak bergantung pada filesystem server.
- Pengaturan desain visual tetap disimpan sebagai dokumen JSON pada tabel `site_settings`. Simpan salinan ekspor desain sebelum perubahan besar.

## Deployment

Aplikasi disiapkan untuk deployment melalui Render. Blueprint saat ini masih menggunakan paket Starter dan persistent disk agar perilaku penyimpanan berkas lama tidak berubah sebelum integrasi Filestack selesai.

Tambahkan variabel berikut pada Environment Render:
- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `SESSION_SECRET` (minimal 32 karakter)
- `COOKIE_SECURE=true`

Jangan pernah memasukkan nilai rahasia ke source code atau repositori GitHub.

## Keamanan
- Jangan mengunggah file `.env` ke repositori publik.
- Jangan membagikan Auth Token Turso, kata sandi administrator, atau session secret.
- Gunakan HTTPS pada website produksi.
- Batasi akses panel administrator kepada pihak berwenang.
- Lakukan ekspor cadangan desain visual secara berkala.

## Status Proyek
Backend telah dialihkan dari SQLite lokal ke Turso. Integrasi Filestack untuk penyimpanan berkas dan media merupakan tahap berikutnya.

---
**INFORMASI PIDANA**  
Portal Informasi dan Literasi Hukum Pidana Indonesia.
