# INFORMASI PIDANA — Panduan Publikasi Online (Render)

Paket ini disiapkan untuk diterapkan pada Render sebagai satu aplikasi Node.js yang melayani Panel Umum, Panel Admin, API, database SQLite, dan file naskah.

## Domain publik

Render memberikan subdomain `onrender.com` secara otomatis. Nama layanan yang disiapkan dalam `render.yaml` adalah `informasi-pidana-portal`, sehingga alamat yang diharapkan adalah:

`https://informasi-pidana-portal.onrender.com`

Alamat tersebut baru menjadi aktif jika nama layanan masih tersedia dan deployment berhasil. Jika nama sudah digunakan, Render meminta nama layanan lain dan subdomain ikut berubah. Ini bukan domain yang sudah terdaftar atau website yang sudah online.

## Mengapa konfigurasi ini memakai layanan berbayar

Aplikasi menyimpan database SQLite dan dokumen yang diunggah ke filesystem. Render menyatakan filesystem layanan gratis bersifat sementara, layanan gratis tidur setelah 15 menit tanpa trafik, dan layanan gratis tidak mendukung persistent disk. Karena itu, konfigurasi menggunakan web service berbayar tingkat Starter dan persistent disk 1 GB agar data tidak hilang saat restart/deploy. Disk Render ditagih terpisah per GB per bulan. Periksa harga terbaru pada https://render.com/pricing sebelum menyetujui deployment.

## Langkah publikasi

1. Buat atau masuk ke akun GitHub dan Render.
2. Buat repository GitHub baru, misalnya `informasi-pidana`.
3. Unggah seluruh isi folder proyek ini ke root repository. Sertakan `render.yaml`, `server.js`, `package.json`, `index.html`, `admin.html`, `.gitignore`, dan panduan. Jangan unggah `.env`, folder `data`, database, atau naskah penulis.
4. Buka https://dashboard.render.com/ dan pilih **New → Blueprint**.
5. Hubungkan GitHub, pilih repository `informasi-pidana`, dan lanjutkan.
6. Render membaca `render.yaml`. Pastikan region Singapore, plan Starter, dan disk 1 GB sesuai kebutuhan. Pastikan memahami biaya sebelum menekan **Apply** / **Deploy**.
7. Saat diminta, isi `ADMIN_USERNAME` dengan nama pengguna redaksi dan `ADMIN_PASSWORD` dengan kata sandi unik minimal 12 karakter. Jangan gunakan contoh atau kata sandi yang pernah dipakai di layanan lain.
8. Tunggu build dan deploy selesai. Buka URL `onrender.com` yang ditampilkan Render.
9. Uji Panel Umum, kirim satu naskah uji, login ke `/admin.html`, ubah status naskah, lalu pastikan data tetap ada setelah restart/deploy.
10. Siapkan backup rutin untuk database dan file naskah. Persistent disk bukan pengganti backup.

## Alamat setelah berhasil deploy

- Panel Umum: `https://NAMA-LAYANAN.onrender.com/`
- Panel Admin: `https://NAMA-LAYANAN.onrender.com/admin.html`

Gunakan URL yang benar-benar diberikan Render; jangan menganggap contoh domain di atas sudah aktif.

## Catatan keamanan dan operasional

- Jangan pernah memasukkan kata sandi atau secret ke GitHub, file HTML, atau pesan publik.
- Jangan mengunggah `.env`, `data/`, file database, atau naskah pengguna ke repository.
- Gunakan akun administrator yang kuat dan batasi aksesnya kepada redaksi.
- Tambahkan CAPTCHA/anti-spam, verifikasi email, kebijakan privasi/retensi, pemindaian malware, rate limiting, dan prosedur backup sebelum membuka penerimaan naskah secara luas.
- Paket ini memakai satu instance aplikasi dan satu disk persisten untuk SQLite. Jangan menaikkan jumlah instance menjadi lebih dari satu tanpa migrasi ke database bersama dan arsitektur file storage yang mendukung multi-instance.
- Jika memakai domain milik sendiri di kemudian hari, tambahkan domain melalui pengaturan Custom Domains Render dan atur DNS sesuai petunjuk Render. Sertifikat TLS dikelola Render.

## Dokumentasi resmi

- Render deploy Node web service: https://render.com/docs/web-services
- Render Blueprint: https://render.com/docs/blueprint-spec
- Render persistent disk: https://render.com/docs/disks
- Render free service limitations: https://render.com/docs/free
- Render pricing: https://render.com/pricing
