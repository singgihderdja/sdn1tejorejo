# Website SD N 1 Tejorejo (Frontend)

Situs statis (HTML + CSS + JavaScript) untuk SD Negeri 1 Tejorejo. Data dan fitur admin dilayani oleh backend Google Apps Script (REST API JSON) yang tersimpan di akun Google sekolah.

## Struktur

```
index.html        Halaman utama (satu pintu masuk, navigasi tanpa muat ulang)
css/style.css     Seluruh tampilan (token warna, mode gelap, responsif)
js/config.js      ← ISI alamat Web App Apps Script di sini (GAS_URL)
js/api.js         Klien API (fetch, timeout, ulang otomatis)
js/core.js        Router, state, modal, grafik, tema
js/public.js      Halaman publik
js/admin.js       Panel admin (dimuat hanya saat dibutuhkan)
js/app.js         Titik masuk + cache stale-while-revalidate
js/icons.js       Ikon SVG
```

## Konfigurasi

Buka `js/config.js`, ganti `GAS_URL` dengan alamat Web App Apps Script Anda (berakhiran `/exec`).

## Pembaruan

Setelah mengubah berkas: `git add .` → `git commit -m "pesan"` → `git push`. Bila perubahan tidak tampak di browser pengunjung, ganti angka versi pada tag `?v=1.0.0` di `index.html` (misalnya menjadi `1.0.1`).
