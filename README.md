# INFORMASI PIDANA

Portal informasi dan literasi hukum pidana Indonesia.

## Struktur proyek
- `index.html`: halaman utama.
- `bidang.html`: halaman kategori bidang hukum pidana.
- `admin.html`: panel redaksi.
- `assets/`: stylesheet, JavaScript, serta aset visual.
- `data/`: data artikel publik dan konfigurasi desain.
- `supabase/schema.sql`: skema basis data, trigger, dan kebijakan Row Level Security.
- `assets/supabase-config.js`: konfigurasi publik Supabase.

## Status integrasi
Repositori ini sedang disiapkan untuk integrasi Supabase. Aplikasi belum dapat digunakan untuk login atau publikasi berbasis database sampai proyek Supabase dibuat, SQL dijalankan, URL dan publishable/anon key dikonfigurasi, serta akun admin pertama dipromosikan.

## Keamanan
- Jangan pernah menaruh `service_role` key di frontend atau repositori.
- Gunakan hanya publishable/anon key pada konfigurasi browser.
- Aktifkan Row Level Security dan uji kebijakan sebelum produksi.
- Jangan memasukkan kata sandi atau kredensial rahasia ke Git.

## Menjalankan secara lokal
Buka melalui server web lokal (bukan membuka file HTML langsung) agar pemuatan modul dan data berjalan konsisten.