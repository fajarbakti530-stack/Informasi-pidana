# Panduan Aktivasi Supabase — INFORMASI PIDANA

## Status
Repositori berisi rancangan skema basis data, kontrol akses berbasis peran, dan template konfigurasi frontend. Login belum aktif sampai proyek Supabase milik pengelola dibuat dan dikonfigurasi.

## Langkah aktivasi
1. Buat proyek di https://supabase.com/dashboard.
2. Buka SQL Editor, lalu jalankan seluruh isi `supabase/schema.sql`.
3. Buka Project Settings → API dan salin Project URL serta anon/publishable key.
4. Salin `assets/supabase-config.example.js` menjadi `assets/supabase-config.js` dan isi kedua nilai tersebut.
5. Pastikan `assets/supabase-config.js` tidak di-commit (sudah masuk .gitignore).
6. Pada Authentication → URL Configuration, atur Site URL dan Redirect URLs sesuai domain hosting.
7. Buat/invite akun pertama pada Authentication → Users.
8. Salin UUID akun tersebut, lalu jalankan SQL berikut di SQL Editor:

```sql
update public.profiles
set role = 'admin', full_name = 'Administrator INFORMASI PIDANA'
where id = 'UUID_DARI_AUTH_USERS';
```

9. Untuk editor bidang, ubah role menjadi `section_editor` dan isi `assigned_field` dengan nama bidang yang persis sama dengan data artikel.
10. Uji akses dengan akun admin, editor, dan penulis sebelum dipakai secara publik.

## Peran
- `admin`: akses administrasi dan seluruh naskah.
- `editor_in_chief`: mengawasi seluruh naskah dan publikasi.
- `section_editor`: mengelola naskah pada bidang yang ditugaskan.
- `author`: mengirim dan mengelola naskah sendiri sesuai status yang diizinkan.

## Keamanan wajib
- Jangan pernah memasukkan service_role/secret key ke browser, repositori, atau chat.
- Gunakan hanya anon/publishable key pada frontend.
- Matikan public sign-ups jika pendaftaran terbuka tidak diinginkan.
- Aktifkan verifikasi email dan MFA untuk akun admin.
- Kebijakan RLS dan trigger perlu diuji pada proyek Supabase sebelum produksi.
- Bucket `manuscripts` bersifat privat. Formulir upload naskah perlu dihubungkan ke Storage sebelum fitur unggah dapat digunakan.
- Publik hanya boleh membaca kolom artikel yang memang dipublikasikan.

## Batasan implementasi saat ini
Skema menyiapkan tabel, profil pengguna, role, status editorial, kebijakan RLS, dan bucket privat. Aktivasi proyek, pengisian konfigurasi, deploy, integrasi unggah berkas, serta pengujian keamanan masih harus dilakukan.
