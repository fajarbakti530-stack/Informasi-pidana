# INFORMASI PIDANA — Backend dan Panel Redaksi

Paket ini mengubah penerimaan naskah dari penyimpanan browser menjadi database SQLite pada server. Panel Umum dapat menerima kiriman dari perangkat lain yang membuka alamat server yang sama. Panel Admin dilindungi login server. Pengaturan visual juga disimpan pada server dan hanya dapat diterbitkan oleh admin yang sudah login.

## Kebutuhan
- Node.js 20 atau lebih baru dan npm.
- Untuk penggunaan online: hosting/VPS yang mendukung Node.js, domain, HTTPS, dan penyimpanan persisten.

## Menjalankan di komputer sendiri
1. Ekstrak seluruh folder paket.
2. Buka terminal di folder `INFORMASI_PIDANA_DUA_PANEL`.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`.
5. Ubah `ADMIN_USERNAME`, `ADMIN_PASSWORD` (minimal 12 karakter), dan `SESSION_SECRET` (minimal 32 karakter acak). Jangan bagikan file `.env`.
6. Jalankan `npm start`.
7. Buka `http://localhost:8000` untuk Panel Umum dan `http://localhost:8000/admin.html` untuk Panel Admin.

## Uji dari perangkat lain pada jaringan yang sama
- Cari alamat IP lokal komputer server, misalnya melalui `ipconfig` pada Windows.
- Perangkat lain membuka `http://IP-KOMPUTER-SERVER:8000`.
- Izinkan port 8000 pada firewall jaringan privat bila diperlukan.
- Semua perangkat harus terhubung ke server yang sama. Jangan membuka file HTML langsung dengan `file://`.

## Editor visual terpusat
1. Login pada `http://localhost:8000/admin.html` menggunakan akun admin.
2. Klik tautan **Panel Umum & Editor Tampilan** pada bagian atas dashboard.
3. Pada Panel Umum, tombol **Edit Tampilan** muncul karena sesi admin masih aktif.
4. Ubah teks, logo, ikon, favicon, gambar/video banner, gambar bidang, atau warna.
5. Klik **Simpan perubahan** untuk mengirim konfigurasi ke database server. Pengaturan tersebut kemudian dimuat oleh semua pengunjung dari endpoint publik server.
6. Tombol **Simpan kalimat** menyimpan hasil edit teks sementara; klik **Simpan perubahan** pada bagian bawah editor untuk menerbitkannya ke server.

File gambar dan video ikut disimpan sebagai data desain di database. Batas ukuran desain yang diterima server adalah 25 MB. Video banner maksimal 12 MB dan video logo maksimal 8 MB sesuai batas editor.

## Alur redaksi
Masuk → Dalam Review → Disetujui → Terbit, atau Ditolak. Admin dapat mengunduh file naskah, menyimpan catatan, mengubah status, menghapus naskah, dan mengekspor metadata JSON. Publik hanya melihat metadata artikel yang berstatus Terbit; file naskah tetap privat dan unduhannya memerlukan login admin.

## Penyimpanan dan keamanan
- Database berada di `data/informasi-pidana.sqlite`; file naskah berada di `data/uploads/`. Cadangkan keduanya secara berkala.
- Untuk hosting publik, gunakan HTTPS dan set `COOKIE_SECURE=true`. Gunakan akun server khusus, firewall, pembaruan rutin, backup terenkripsi, dan batasi akses filesystem.
- Ini merupakan fondasi backend awal, bukan audit keamanan atau sistem jurnal siap produksi. Editor visual menggunakan sesi admin yang sama; tombol edit tidak ditampilkan kepada pengunjung biasa. Sebelum menerima naskah sensitif/volume besar, tambahkan CAPTCHA/anti-spam, verifikasi email, kebijakan privasi dan retensi data, pemindaian malware file, pembatasan percobaan login/rate limit, serta penyimpanan sesi/monitoring yang sesuai.
- Server harus selalu hidup agar website menerima naskah. Untuk akses internet publik, deploy ke hosting/VPS Node.js dengan disk persisten; jangan hanya mengunggah HTML ke hosting statis.

## Konfigurasi awal
`.env.example` hanya template. Jangan gunakan kata sandi contoh. `SESSION_SECRET` harus berupa nilai acak panjang dan unik.
