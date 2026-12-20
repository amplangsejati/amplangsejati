# Amplang Sejati — Toko Online

Website statis (GitHub Pages) + backend Google Apps Script.

- `index.html` — toko: produk, checkout, cek pesanan, ulasan
- `admin.html` — panel admin (tidak ditautkan dari toko; buka `/admin.html`)
- `js/config.js` — **satu-satunya yang diisi**: `GAS_URL` dari Apps Script
- `js/core.js` — logika toko (sama persis dengan bagian 1 di `Kode.gs`)
- `js/api.js` — penghubung ke backend; tanpa `GAS_URL` berjalan sebagai mode demo

Harga, stok, ongkir, rekening, dan templat WhatsApp diatur dari panel admin
(tersimpan di Google Sheets), bukan di file website.
