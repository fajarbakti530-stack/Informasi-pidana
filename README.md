
# INFORMASI PIDANA

**Portal Informasi dan Literasi Hukum Pidana Indonesia**

INFORMASI PIDANA merupakan platform digital untuk menyediakan informasi, literatur, artikel ilmiah, peraturan perundang-undangan, dan putusan pengadilan di bidang hukum pidana Indonesia.

## Fitur Utama

### 1. Panel Publik
- Menampilkan informasi dan artikel hukum pidana.
- Menyediakan fasilitas pengiriman naskah artikel.
- Menyediakan informasi bidang-bidang hukum pidana.
- Menampilkan artikel yang telah dipublikasikan.

### 2. Panel Admin dan Redaksi
- Login administrator.
- Melihat naskah yang masuk.
- Memeriksa dan mengelola pengajuan artikel.
- Mengubah status naskah.
- Memberikan catatan editorial.
- Mengunduh berkas naskah.
- Mengelola pengaturan website.

## Teknologi

Aplikasi ini menggunakan:
- Node.js
- Express.js
- SQLite
- HTML, CSS, dan JavaScript
- Multer untuk pengelolaan unggahan berkas
- Helmet untuk pengamanan HTTP

## Struktur Proyek

- `index.html` — halaman utama dan panel publik.
- `admin.html` — panel administrator dan redaksi.
- `server.js` — server dan API aplikasi.
- `package.json` — konfigurasi proyek dan dependensi.
- `render.yaml` — konfigurasi deployment Render.
- `.env.example` — contoh konfigurasi lingkungan.
- `.gitignore` — daftar file yang tidak boleh diunggah.
- `supabase/schema.sql` — skema Supabase terdahulu, tidak digunakan oleh backend SQLite saat ini.

## Menjalankan Aplikasi Secara Lokal

Pastikan Node.js versi 20 atau lebih baru sudah terpasang.

1. Unduh atau clone repositori.
2. Buka terminal pada folder proyek.
3. Instal dependensi:

   ```bash
   npm install
   ```

4. Salin `.env.example` menjadi `.env`.
5. Ubah konfigurasi pada `.env`, khususnya username, password administrator, dan session secret.
6. Jalankan aplikasi:

   ```bash
   npm start
   ```

7. Buka aplikasi melalui alamat lokal yang sesuai dengan konfigurasi PORT, secara default:

   `http://localhost:8000`

## Deployment Online

Aplikasi disiapkan untuk deployment menggunakan Render.

File `render.yaml` berisi konfigurasi layanan, perintah instalasi, perintah menjalankan aplikasi, variabel lingkungan, dan penyimpanan permanen.

Deployment memerlukan:
- Akun Render.
- Repositori GitHub yang terhubung.
- Username dan password administrator.
- Persetujuan konfigurasi layanan dan biaya hosting.

## Database dan Penyimpanan

Aplikasi menggunakan SQLite untuk menyimpan data pengajuan artikel dan pengaturan website.

Pada deployment Render, penyimpanan permanen diarahkan ke `/var/data`.

## Keamanan

- Jangan mengunggah file `.env` ke repositori publik.
- Jangan mengunggah kata sandi administrator atau session secret.
- Gunakan password administrator yang kuat.
- Gunakan HTTPS pada website produksi.
- Lakukan pencadangan database dan berkas naskah secara berkala.
- Batasi akses panel administrator kepada pihak yang berwenang.

## Status Proyek

INFORMASI PIDANA sedang dipersiapkan untuk deployment online dan pengujian fungsional.

---

**INFORMASI PIDANA**  
Portal Informasi dan Literasi Hukum Pidana Indonesia.
