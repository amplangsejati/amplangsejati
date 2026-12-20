/* =========================================================
   AMPLANG SEJATI — LOGIKA TOKO (dipakai bersama)
   File ini SAMA PERSIS dipakai oleh:
   1) backend Google Apps Script (disalin ke Kode.gs), dan
   2) mode demo di browser (sebelum GAS_URL diisi).
   Penyimpanan & keamanan disediakan "adapter" (DB & ENV).
   ========================================================= */
var Core = (function () {
  'use strict';

  /* ---------- Struktur tabel (= sheet & kolom di Google Sheets) ---------- */
  var SCHEMA = {
    Produk:    ['id', 'nama', 'ukuran', 'berat_gram', 'harga', 'stok', 'aktif', 'terlaris', 'label', 'deskripsi', 'fitur', 'urutan', 'preorder', 'po_estimasi', 'po_kuota'],
    Pesanan:   ['kode', 'waktu', 'nama', 'wa', 'alamat', 'zona_id', 'zona', 'items', 'berat_gram', 'subtotal', 'ongkir', 'kode_unik', 'total',
                'status_bayar', 'batas_bayar', 'bukti_url', 'bukti_waktu', 'status_kirim', 'kurir', 'resi', 'catatan', 'catatan_admin', 'diperbarui', 'jenis', 'estimasi_po'],
    Transaksi: ['id', 'waktu', 'kode', 'jumlah', 'status', 'catatan', 'oleh'],
    Ongkir:    ['id', 'nama', 'tarif_per_kg', 'estimasi', 'aktif', 'urutan'],
    Ulasan:    ['id', 'waktu', 'nama', 'kota', 'rating', 'pesan', 'kode', 'terverifikasi', 'status', 'balasan'],
    Pengaturan:['key', 'value', 'keterangan']
  };
  var KEY = { Produk: 'id', Pesanan: 'kode', Transaksi: 'id', Ongkir: 'id', Ulasan: 'id', Pengaturan: 'key' };

  var BAYAR = ['MENUNGGU', 'BERHASIL', 'GAGAL', 'KEDALUWARSA'];
  var KIRIM = ['BARU', 'DIPROSES', 'DIKIRIM', 'SELESAI', 'DIBATALKAN'];
  var ULASAN = ['MENUNGGU', 'TAMPIL', 'DISEMBUNYIKAN'];

  /* ---------- Data awal (contoh — ubah dari panel admin) ---------- */
  var SEED = {
    Produk: [
      { id: 'P250', nama: 'Amplang Bandeng', ukuran: '250 gr', berat_gram: 250, harga: 25000, stok: 50, aktif: 'YA', terlaris: 'TIDAK', label: 'Camilan pribadi', urutan: 1, preorder: 'TIDAK', po_estimasi: '', po_kuota: 0,
        deskripsi: 'Ukuran pas untuk menemani santai sore atau bekal perjalanan.', fitur: 'Ikan bandeng pilihan|Gurih & renyah|Kemasan tersegel rapat' },
      { id: 'P500', nama: 'Amplang Bandeng', ukuran: '500 gr', berat_gram: 500, harga: 45000, stok: 40, aktif: 'YA', terlaris: 'YA', label: 'Paling banyak dipilih', urutan: 2, preorder: 'YA', po_estimasi: 'Dikirim 5–7 hari setelah pembayaran', po_kuota: 0,
        deskripsi: 'Pilihan favorit untuk dinikmati bersama keluarga di rumah.', fitur: 'Ikan bandeng pilihan|Gurih & renyah|Cukup untuk berbagi' },
      { id: 'P1000', nama: 'Amplang Bandeng', ukuran: '1 kg', berat_gram: 1000, harga: 85000, stok: 0, aktif: 'YA', terlaris: 'TIDAK', label: 'Hemat untuk oleh-oleh', urutan: 3, preorder: 'YA', po_estimasi: 'Dikirim 7–10 hari setelah pembayaran', po_kuota: 30,
        deskripsi: 'Kemasan besar untuk acara, arisan, atau buah tangan khas Kalimantan.', fitur: 'Ikan bandeng pilihan|Gurih & renyah|Harga per gram paling hemat' }
    ],
    Ongkir: [
      { id: 'Z1', nama: 'Dalam kota', tarif_per_kg: 10000, estimasi: '1 hari', aktif: 'YA', urutan: 1 },
      { id: 'Z2', nama: 'Satu provinsi', tarif_per_kg: 18000, estimasi: '1–3 hari', aktif: 'YA', urutan: 2 },
      { id: 'Z3', nama: 'Pulau Kalimantan', tarif_per_kg: 28000, estimasi: '2–4 hari', aktif: 'YA', urutan: 3 },
      { id: 'Z4', nama: 'Jawa & Bali', tarif_per_kg: 38000, estimasi: '3–5 hari', aktif: 'YA', urutan: 4 },
      { id: 'Z5', nama: 'Wilayah lainnya', tarif_per_kg: 50000, estimasi: '4–7 hari', aktif: 'YA', urutan: 5 },
      { id: 'Z0', nama: 'Ambil sendiri di toko', tarif_per_kg: 0, estimasi: 'Setelah konfirmasi', aktif: 'YA', urutan: 6 }
    ],
    Pengaturan: [
      { key: 'nama_toko', value: 'Amplang Sejati', keterangan: 'Nama toko' },
      { key: 'wa_toko', value: '6281234567890', keterangan: 'Nomor WhatsApp toko, format 62…' },
      { key: 'alamat_toko', value: 'Kalimantan, Indonesia', keterangan: 'Alamat toko (tampil di footer)' },
      { key: 'rekening', value: 'BCA|1234567890|Amplang Sejati\nBRI|0987654321|Amplang Sejati', keterangan: 'Satu rekening per baris: BANK|NOMOR|ATAS NAMA' },
      { key: 'batas_bayar_jam', value: '24', keterangan: 'Batas waktu pembayaran (jam)' },
      { key: 'kode_unik', value: 'YA', keterangan: 'Tambah 3 digit kode unik ke total agar transfer mudah dicocokkan (YA/TIDAK)' },
      { key: 'stok_menipis', value: '5', keterangan: 'Batas peringatan stok menipis' },
      { key: 'url_situs', value: '', keterangan: 'Alamat website (untuk link cek pesanan di pesan WA)' },
      { key: 'tpl_konfirmasi', value: 'Halo {nama}, terima kasih sudah memesan di {toko}.\n\nNo. pesanan: {kode}\n{items}\n{po}Total transfer: *{total}*\nBatas pembayaran: {batas}\n\nTransfer ke:\n{rekening}\n\nCek status & unggah bukti: {link}', keterangan: 'Templat WA: menunggu pembayaran' },
      { key: 'tpl_lunas', value: 'Halo {nama}, pembayaran pesanan {kode} sebesar {total} sudah kami terima. Pesanan sedang kami siapkan.{po} Terima kasih!', keterangan: 'Templat WA: pembayaran berhasil' },
      { key: 'tpl_dikirim', value: 'Halo {nama}, pesanan {kode} sudah dikirim via {kurir}.\nNo. resi: {resi}\n\nSelamat menikmati Amplang Sejati!', keterangan: 'Templat WA: pesanan dikirim' },
      { key: 'tpl_kedaluwarsa', value: 'Halo {nama}, batas pembayaran pesanan {kode} sudah lewat sehingga pesanan dibatalkan otomatis. Silakan pesan ulang di {link} bila masih berminat.', keterangan: 'Templat WA: kedaluwarsa' }
    ]
  };
  var SETTING_KEYS = SEED.Pengaturan.map(function (s) { return s.key; });

  /* ---------- Utilitas ---------- */
  function ok(data, message) { return { success: true, data: data === undefined ? null : data, message: message || '' }; }
  function fail(message, code) { return { success: false, message: message, code: code || 'ERROR' }; }
  function Err(msg) { var e = new Error(msg); e.userFacing = true; return e; }
  function num(v) { var n = Number(String(v === undefined || v === null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; }
  function str(v, max) { return String(v === undefined || v === null ? '' : v).trim().slice(0, max || 500); }
  function yes(v) { return String(v).toUpperCase() === 'YA' || v === true; }
  function rupiah(n) { return 'Rp ' + Math.round(num(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function normWa(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('0') === 0) d = '62' + d.slice(1);
    else if (d.indexOf('8') === 0) d = '62' + d;
    return d;
  }
  function parseItems(v) { try { return typeof v === 'string' ? JSON.parse(v || '[]') : (v || []); } catch (e) { return []; } }

  /* ---------- Konteks per permintaan ---------- */
  var DB, ENV;
  function settings() {
    var map = {};
    SEED.Pengaturan.forEach(function (s) { map[s.key] = s.value; });
    DB.all('Pengaturan').forEach(function (r) { if (r.key) map[r.key] = String(r.value === undefined ? '' : r.value); });
    return map;
  }
  function rekeningList(s) {
    return String(s.rekening || '').split(/\n+/).map(function (l) {
      var p = l.split('|');
      return p[0] && p[1] ? { bank: str(p[0], 40), nomor: str(p[1], 40), nama: str(p[2], 80) } : null;
    }).filter(Boolean);
  }
  function now() { return ENV.now(); }
  function fmt(d, f) { return ENV.fmt(d, f || 'yyyy-MM-dd HH:mm:ss'); }

  /* ---------- Produk & ongkir ---------- */
  function products(all) {
    return DB.all('Produk').filter(function (p) { return p.id && (all || yes(p.aktif)); })
      .sort(function (a, b) { return num(a.urutan) - num(b.urutan); })
      .map(function (p) {
        return {
          id: String(p.id), nama: str(p.nama), ukuran: str(p.ukuran), berat_gram: num(p.berat_gram), harga: num(p.harga),
          stok: num(p.stok), aktif: yes(p.aktif), terlaris: yes(p.terlaris), label: str(p.label), deskripsi: str(p.deskripsi, 1000),
          fitur: str(p.fitur, 1000).split('|').map(function (x) { return x.trim(); }).filter(Boolean), urutan: num(p.urutan),
          preorder: yes(p.preorder), po_estimasi: str(p.po_estimasi, 80), po_kuota: Math.max(0, Math.floor(num(p.po_kuota)))
        };
      }).map(function (p) {
        // sisa kuota PO = kuota − jumlah PO yang masih berjalan (belum dikirim & tidak batal). Kuota 0 = tanpa batas.
        p.po_terpakai = p.preorder ? poUsed(p.id) : 0;
        p.po_sisa = p.preorder && p.po_kuota ? Math.max(0, p.po_kuota - p.po_terpakai) : null;
        return p;
      });
  }
  var _poMemo = null;
  function poUsed(id) {
    if (!_poMemo) {
      _poMemo = {};
      DB.all('Pesanan').forEach(function (o) {
        if (!(o.status_bayar === 'MENUNGGU' || o.status_bayar === 'BERHASIL')) return;
        if (!(o.status_kirim === 'BARU' || o.status_kirim === 'DIPROSES')) return;
        parseItems(o.items).forEach(function (it) { if (it.po) _poMemo[it.id] = (_poMemo[it.id] || 0) + num(it.qty); });
      });
    }
    return _poMemo[String(id)] || 0;
  }
  function resetPoMemo() { _poMemo = null; }
  function zones(all) {
    return DB.all('Ongkir').filter(function (z) { return z.id && (all || yes(z.aktif)); })
      .sort(function (a, b) { return num(a.urutan) - num(b.urutan); })
      .map(function (z) { return { id: String(z.id), nama: str(z.nama), tarif_per_kg: num(z.tarif_per_kg), estimasi: str(z.estimasi), aktif: yes(z.aktif), urutan: num(z.urutan) }; });
  }
  function shipping(beratGram, zone) {
    if (!zone) return 0;
    var kg = Math.max(1, Math.ceil(num(beratGram) / 1000));
    return kg * num(zone.tarif_per_kg);
  }
  function adjustStock(items, sign) {
    var byId = {};
    DB.all('Produk').forEach(function (p) { byId[String(p.id)] = p; });
    items.forEach(function (it) {
      var p = byId[String(it.id)];
      if (!p || it.po) return;                          // item Pre-Order tidak memotong stok siap kirim
      DB.update('Produk', 'id', p.id, { stok: Math.max(0, num(p.stok) + sign * num(it.qty)) });
      p.stok = Math.max(0, num(p.stok) + sign * num(it.qty));
    });
  }
  function ensureStock(items) {
    var byId = {};
    DB.all('Produk').forEach(function (p) { byId[String(p.id)] = p; });
    items.forEach(function (it) {
      var p = byId[String(it.id)];
      if (it.po) return;
      if (!p || num(p.stok) < num(it.qty)) throw Err('Stok ' + (it.nama || 'produk') + ' ' + (it.ukuran || '') + ' tidak mencukupi.');
    });
  }

  /* ---------- Pesanan ---------- */
  function logTx(kode, jumlah, status, catatan, oleh) {
    DB.insert('Transaksi', { id: 'T' + ENV.uid(8), waktu: fmt(now()), kode: kode, jumlah: num(jumlah), status: status, catatan: str(catatan, 300), oleh: oleh || 'sistem' });
  }
  function findOrder(kode) {
    kode = str(kode, 30).toUpperCase();
    var list = DB.all('Pesanan');
    for (var i = 0; i < list.length; i++) if (String(list[i].kode).toUpperCase() === kode) return list[i];
    return null;
  }
  // tandai pesanan lewat batas bayar → KEDALUWARSA, stok dikembalikan
  function expireDue() {
    var t = fmt(now()), n = 0;
    DB.all('Pesanan').forEach(function (o) {
      if (o.status_bayar === 'MENUNGGU' && o.batas_bayar && String(o.batas_bayar) < t) {
        DB.update('Pesanan', 'kode', o.kode, { status_bayar: 'KEDALUWARSA', status_kirim: 'DIBATALKAN', diperbarui: t });
        adjustStock(parseItems(o.items), +1);
        logTx(o.kode, o.total, 'KEDALUWARSA', 'Lewat batas pembayaran', 'sistem');
        n++;
      }
    });
    if (n) { ENV.cacheDel('catalog'); _poMemo = null; }
    return n;
  }
  function publicOrder(o) {
    return {
      kode: o.kode, waktu: o.waktu, nama: o.nama, alamat: o.alamat, zona: o.zona, items: parseItems(o.items),
      berat_gram: num(o.berat_gram), subtotal: num(o.subtotal), ongkir: num(o.ongkir), kode_unik: num(o.kode_unik), total: num(o.total),
      status_bayar: o.status_bayar, batas_bayar: o.batas_bayar, bukti: !!o.bukti_url, bukti_waktu: o.bukti_waktu || '',
      status_kirim: o.status_kirim, kurir: o.kurir || '', resi: o.resi || '',
      jenis: o.jenis === 'PO' ? 'PO' : 'READY', estimasi_po: o.estimasi_po || ''
    };
  }
  function adminOrder(o, s) {
    var p = publicOrder(o);
    p.wa = String(o.wa); p.zona_id = o.zona_id; p.bukti_url = o.bukti_url || ''; p.catatan = o.catatan || '';
    p.catatan_admin = o.catatan_admin || ''; p.diperbarui = o.diperbarui || '';
    p.waLinks = waLinks(o, s || settings());
    return p;
  }
  function checkOwner(o, wa4) {
    var d = String(wa4 || '').replace(/\D/g, '');
    return o && d.length >= 4 && String(o.wa).slice(-4) === d.slice(-4);
  }
  function waLinks(o, s) {
    var items = parseItems(o.items).map(function (i) { return '• ' + i.nama + ' ' + i.ukuran + ' × ' + i.qty; }).join('\n');
    var rek = rekeningList(s).map(function (r) { return r.bank + ' ' + r.nomor + ' a.n. ' + r.nama; }).join('\n');
    var link = s.url_situs ? String(s.url_situs).replace(/\/$/, '') + '/?pesanan=' + o.kode : '(website toko)';
    var vars = { nama: o.nama, toko: s.nama_toko, kode: o.kode, items: items, total: rupiah(o.total), batas: String(o.batas_bayar || '').slice(0, 16),
      rekening: rek, link: link, kurir: o.kurir || '-', resi: o.resi || '-',
      po: o.jenis === 'PO' ? '\n(Pre-Order' + (o.estimasi_po ? ' — ' + o.estimasi_po : '') + ')\n' : '' };
    var out = {};
    ['konfirmasi', 'lunas', 'dikirim', 'kedaluwarsa'].forEach(function (k) {
      var text = String(s['tpl_' + k] || '').replace(/\{(\w+)\}/g, function (m, v) { return vars[v] !== undefined ? vars[v] : m; });
      out[k] = 'https://wa.me/' + o.wa + '?text=' + encodeURIComponent(text);
    });
    return out;
  }

  /* ---------- AKSI PUBLIK ---------- */
  var PUBLIC = {
    catalog: function () {
      var cached = ENV.cacheGet('catalog');
      if (cached) return ok(JSON.parse(cached));
      var s = settings();
      var data = {
        toko: { nama: s.nama_toko, wa: normWa(s.wa_toko), alamat: s.alamat_toko, batas_bayar_jam: num(s.batas_bayar_jam) || 24, kode_unik: yes(s.kode_unik), rekening: rekeningList(s) },
        products: products(false).map(function (p) { return Object.assign(p, { stok: p.stok }); }),
        zones: zones(false)
      };
      ENV.cachePut('catalog', JSON.stringify(data), 120);
      return ok(data);
    },

    'order.create': function (d) {
      var nama = str(d.nama, 80), wa = normWa(d.wa), alamat = str(d.alamat, 400), catatan = str(d.catatan, 300);
      if (nama.length < 2) throw Err('Nama penerima wajib diisi.');
      if (wa.length < 10 || wa.length > 15) throw Err('Nomor WhatsApp tidak valid.');
      if (alamat.length < 10) throw Err('Alamat lengkap wajib diisi (jalan, kelurahan, kota, kode pos).');
      var rl = 'ord_' + wa, cnt = num(ENV.cacheGet(rl));
      if (cnt >= 5) throw Err('Terlalu banyak pesanan dari nomor ini. Coba lagi nanti atau hubungi kami lewat WhatsApp.');
      var req = Array.isArray(d.items) ? d.items : [];
      if (!req.length) throw Err('Keranjang masih kosong.');

      return ENV.lock(function () {
        var s = settings();
        var zone = zones(false).filter(function (z) { return z.id === String(d.zona_id); })[0];
        if (!zone) throw Err('Pilih wilayah pengiriman.');
        var byId = {};
        resetPoMemo();
        products(false).forEach(function (p) { byId[p.id] = p; });
        var items = [], subtotal = 0, berat = 0, est = [];
        req.forEach(function (r) {
          var p = byId[String(r.id)], q = Math.floor(num(r.qty));
          if (!p) throw Err('Produk tidak tersedia lagi. Muat ulang halaman.');
          if (q < 1 || q > 99) throw Err('Jumlah produk tidak valid.');
          var it = { id: p.id, nama: p.nama, ukuran: p.ukuran, harga: p.harga, qty: q, berat: p.berat_gram };
          if (p.stok < q) {
            // stok siap kirim kurang → jadi Pre-Order bila produk membuka PO
            if (!p.preorder) throw Err('Stok ' + p.nama + ' ' + p.ukuran + ' tinggal ' + p.stok + '.');
            if (p.po_sisa !== null && p.po_sisa < q) throw Err(p.po_sisa ? 'Kuota pre-order ' + p.ukuran + ' tinggal ' + p.po_sisa + '.' : 'Kuota pre-order ' + p.ukuran + ' sudah penuh.');
            it.po = true; it.estimasi = p.po_estimasi;
            if (p.po_estimasi && est.indexOf(p.po_estimasi) === -1) est.push(p.po_estimasi);
          }
          items.push(it);
          subtotal += p.harga * q; berat += p.berat_gram * q;
        });
        var isPO = items.some(function (i) { return i.po; });
        var ongkir = shipping(berat, zone);
        var unik = yes(s.kode_unik) ? 1 + Math.floor(ENV.rand() * 299) : 0;
        var kode;
        do { kode = 'AS' + fmt(now(), 'yyMMdd') + '-' + ENV.uid(4).toUpperCase(); } while (findOrder(kode));
        var jam = num(s.batas_bayar_jam) || 24, t = now();
        var o = {
          kode: kode, waktu: fmt(t), nama: nama, wa: wa, alamat: alamat, zona_id: zone.id, zona: zone.nama, items: JSON.stringify(items),
          berat_gram: berat, subtotal: subtotal, ongkir: ongkir, kode_unik: unik, total: subtotal + ongkir + unik,
          status_bayar: 'MENUNGGU', batas_bayar: fmt(new Date(t.getTime() + jam * 3600e3)), bukti_url: '', bukti_waktu: '',
          status_kirim: 'BARU', kurir: '', resi: '', catatan: catatan, catatan_admin: '', diperbarui: fmt(t),
          jenis: isPO ? 'PO' : 'READY', estimasi_po: est.join('; ')
        };
        DB.insert('Pesanan', o);
        adjustStock(items, -1);
        resetPoMemo();
        ENV.cachePut(rl, String(cnt + 1), 3600);
        ENV.cacheDel('catalog');
        return ok({ order: publicOrder(o), bayar: { rekening: rekeningList(s), wa_toko: normWa(s.wa_toko) } }, isPO ? 'Pre-order dibuat.' : 'Pesanan dibuat.');
      });
    },

    'order.get': function (d) {
      expireDue();
      var o = findOrder(d.kode);
      if (!checkOwner(o, d.wa4)) throw Err('Pesanan tidak ditemukan. Periksa nomor pesanan dan 4 digit terakhir WhatsApp.');
      var s = settings();
      return ok({ order: publicOrder(o), bayar: { rekening: rekeningList(s), wa_toko: normWa(s.wa_toko) } });
    },

    'order.uploadProof': function (d) {
      var o = findOrder(d.kode);
      if (!checkOwner(o, d.wa4)) throw Err('Pesanan tidak ditemukan.');
      if (o.status_bayar !== 'MENUNGGU') throw Err('Pesanan ini tidak sedang menunggu pembayaran.');
      var f = d.file || {};
      if (!/^image\/(jpeg|png|webp)$/.test(f.type || '')) throw Err('Bukti transfer harus berupa foto (JPG/PNG).');
      if (!f.base64 || f.base64.length > 7e6) throw Err('Ukuran foto terlalu besar (maks. 5 MB).');
      var url = ENV.saveFile('Bukti ' + o.kode + ' ' + fmt(now(), 'yyyyMMdd-HHmmss') + (f.type === 'image/png' ? '.png' : '.jpg'), f.type, f.base64);
      DB.update('Pesanan', 'kode', o.kode, { bukti_url: url, bukti_waktu: fmt(now()), diperbarui: fmt(now()) });
      o.bukti_url = url; o.bukti_waktu = fmt(now());
      return ok({ order: publicOrder(o) }, 'Bukti transfer terkirim. Kami akan memverifikasi secepatnya.');
    },

    'review.list': function () {
      var list = DB.all('Ulasan').filter(function (r) { return r.status === 'TAMPIL'; })
        .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
      var avg = list.length ? list.reduce(function (a, r) { return a + num(r.rating); }, 0) / list.length : 0;
      return ok({
        rata: Math.round(avg * 10) / 10, jumlah: list.length,
        items: list.slice(0, 24).map(function (r) {
          return { nama: str(r.nama, 60), kota: str(r.kota, 60), rating: num(r.rating), pesan: str(r.pesan, 600), waktu: String(r.waktu).slice(0, 10), terverifikasi: yes(r.terverifikasi), balasan: str(r.balasan, 600) };
        })
      });
    },

    'review.submit': function (d) {
      if (d.web) return ok(null, 'Terima kasih!');               // honeypot anti-bot
      var nama = str(d.nama, 60), kota = str(d.kota, 60), pesan = str(d.pesan, 600), rating = Math.round(num(d.rating));
      if (nama.length < 2) throw Err('Nama wajib diisi.');
      if (rating < 1 || rating > 5) throw Err('Pilih rating 1–5 bintang.');
      if (pesan.length < 10) throw Err('Ulasan minimal 10 karakter.');
      var c = num(ENV.cacheGet('rev_jam'));
      if (c >= 30) throw Err('Sedang banyak ulasan masuk. Coba lagi beberapa saat lagi.');
      ENV.cachePut('rev_jam', String(c + 1), 3600);
      var o = d.kode ? findOrder(d.kode) : null;
      var verified = !!(o && checkOwner(o, d.wa4) && o.status_bayar === 'BERHASIL');
      DB.insert('Ulasan', { id: 'U' + ENV.uid(8), waktu: fmt(now()), nama: nama, kota: kota, rating: rating, pesan: pesan, kode: o ? o.kode : '',
        terverifikasi: verified ? 'YA' : 'TIDAK', status: 'MENUNGGU', balasan: '' });
      return ok({ terverifikasi: verified }, 'Terima kasih! Ulasan Anda akan tampil setelah kami tinjau.');
    }
  };

  /* ---------- AKSI ADMIN (wajib token) ---------- */
  function monthPrefix(t) { return fmt(t, 'yyyy-MM'); }
  var ADMIN = {
    'admin.dashboard': function () {
      expireDue();
      var s = settings(), t = now(), today = fmt(t, 'yyyy-MM-dd'), month = monthPrefix(t);
      var orders = DB.all('Pesanan'), paid = orders.filter(function (o) { return o.status_bayar === 'BERHASIL'; });
      var sum = function (arr) { return arr.reduce(function (a, o) { return a + num(o.subtotal); }, 0); };
      var days = [];
      for (var i = 6; i >= 0; i--) {
        var dd = fmt(new Date(t.getTime() - i * 864e5), 'yyyy-MM-dd');
        days.push({ tanggal: dd, omzet: sum(paid.filter(function (o) { return String(o.waktu).indexOf(dd) === 0; })) });
      }
      var limit = num(s.stok_menipis) || 5;
      return ok({
        omzet_hari_ini: sum(paid.filter(function (o) { return String(o.waktu).indexOf(today) === 0; })),
        omzet_bulan_ini: sum(paid.filter(function (o) { return String(o.waktu).indexOf(month) === 0; })),
        pesanan_hari_ini: orders.filter(function (o) { return String(o.waktu).indexOf(today) === 0; }).length,
        menunggu_bayar: orders.filter(function (o) { return o.status_bayar === 'MENUNGGU'; }).length,
        menunggu_verifikasi: orders.filter(function (o) { return o.status_bayar === 'MENUNGGU' && o.bukti_url; }).length,
        perlu_dikirim: paid.filter(function (o) { return o.status_kirim === 'BARU' || o.status_kirim === 'DIPROSES'; }).length,
        preorder_berjalan: orders.filter(function (o) { return o.jenis === 'PO' && (o.status_bayar === 'MENUNGGU' || o.status_bayar === 'BERHASIL') && (o.status_kirim === 'BARU' || o.status_kirim === 'DIPROSES'); }).length,
        ulasan_baru: DB.all('Ulasan').filter(function (r) { return r.status === 'MENUNGGU'; }).length,
        stok_menipis: products(true).filter(function (p) { return p.aktif && p.stok <= limit; }),
        tujuh_hari: days,
        terbaru: orders.slice().sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); }).slice(0, 6).map(function (o) { return adminOrder(o, s); })
      });
    },

    'admin.orders': function (d) {
      expireDue();
      var s = settings(), q = str(d.q, 60).toLowerCase(), f = str(d.status, 30);
      var list = DB.all('Pesanan').filter(function (o) {
        if (f) {
          if (f === 'PO') { if (o.jenis !== 'PO') return false; }
          else if (f === 'VERIFIKASI') { if (!(o.status_bayar === 'MENUNGGU' && o.bukti_url)) return false; }
          else if (f === 'PERLU_KIRIM') { if (!(o.status_bayar === 'BERHASIL' && (o.status_kirim === 'BARU' || o.status_kirim === 'DIPROSES'))) return false; }
          else if (BAYAR.indexOf(f) > -1) { if (o.status_bayar !== f) return false; }
          else if (KIRIM.indexOf(f) > -1) { if (o.status_kirim !== f) return false; }
        }
        if (q && (String(o.kode) + ' ' + o.nama + ' ' + o.wa).toLowerCase().indexOf(q) === -1) return false;
        return true;
      }).sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
      return ok({ total: list.length, items: list.slice(0, 500).map(function (o) { return adminOrder(o, s); }) });
    },

    'admin.orderUpdate': function (d) {
      return ENV.lock(function () {
        var o = findOrder(d.kode);
        if (!o) throw Err('Pesanan tidak ditemukan.');
        var patch = {}, t = fmt(now()), items = parseItems(o.items);
        var prev = o.status_bayar, next = str(d.status_bayar, 20);
        if (next && next !== prev) {
          if (BAYAR.indexOf(next) === -1) throw Err('Status pembayaran tidak dikenal.');
          var wasHolding = prev === 'MENUNGGU' || prev === 'BERHASIL';
          var willHold = next === 'MENUNGGU' || next === 'BERHASIL';
          if (wasHolding && !willHold) adjustStock(items, +1);
          if (!wasHolding && willHold) { ensureStock(items); adjustStock(items, -1); }
          patch.status_bayar = next;
          if (next === 'BERHASIL' && o.status_kirim === 'BARU') patch.status_kirim = 'DIPROSES';
          if ((next === 'GAGAL' || next === 'KEDALUWARSA') && (o.status_kirim === 'BARU' || o.status_kirim === 'DIPROSES')) patch.status_kirim = 'DIBATALKAN';
          if (next === 'MENUNGGU' && o.status_kirim === 'DIBATALKAN') patch.status_kirim = 'BARU';
          logTx(o.kode, o.total, next, str(d.catatan_transaksi, 300) || ('Diubah dari ' + prev), 'admin');
        }
        var sk = str(d.status_kirim, 20);
        if (sk && sk !== (patch.status_kirim || o.status_kirim)) {
          if (KIRIM.indexOf(sk) === -1) throw Err('Status pengiriman tidak dikenal.');
          if ((sk === 'DIKIRIM' || sk === 'SELESAI') && (patch.status_bayar || prev) !== 'BERHASIL') throw Err('Pesanan belum lunas — tidak bisa ditandai dikirim.');
          patch.status_kirim = sk;
        }
        if (d.kurir !== undefined) patch.kurir = str(d.kurir, 60);
        if (d.resi !== undefined) patch.resi = str(d.resi, 60);
        if (d.catatan_admin !== undefined) patch.catatan_admin = str(d.catatan_admin, 500);
        patch.diperbarui = t;
        DB.update('Pesanan', 'kode', o.kode, patch);
        ENV.cacheDel('catalog');
        Object.keys(patch).forEach(function (k) { o[k] = patch[k]; });
        return ok({ order: adminOrder(o) }, 'Pesanan diperbarui.');
      });
    },

    'admin.transactions': function (d) {
      var m = str(d.bulan, 7);
      var list = DB.all('Transaksi').filter(function (t) { return !m || String(t.waktu).indexOf(m) === 0; })
        .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
      var names = {};
      DB.all('Pesanan').forEach(function (o) { names[o.kode] = o.nama; });
      return ok({ items: list.slice(0, 1000).map(function (t) { return { id: t.id, waktu: t.waktu, kode: t.kode, nama: names[t.kode] || '', jumlah: num(t.jumlah), status: t.status, catatan: t.catatan, oleh: t.oleh }; }) });
    },

    'admin.transactionUpdate': function (d) {
      if (!DB.all('Transaksi').some(function (t) { return String(t.id) === String(d.id); })) throw Err('Transaksi tidak ditemukan.');
      DB.update('Transaksi', 'id', d.id, { catatan: str(d.catatan, 300) });
      return ADMIN['admin.transactions']({ bulan: d.bulan });
    },
    'admin.transactionDelete': function (d) {
      DB.remove('Transaksi', 'id', d.id);
      return ADMIN['admin.transactions']({ bulan: d.bulan });
    },
    'admin.orderDelete': function (d) {
      return ENV.lock(function () {
        var kode = str(d.kode, 30), o = DB.all('Pesanan').filter(function (x) { return x.kode === kode; })[0];
        if (!o) throw Err('Pesanan tidak ditemukan.');
        // stok yang masih ditahan pesanan ini dikembalikan (belum dikirim & belum dibatalkan)
        var tahan = (o.status_bayar === 'MENUNGGU' || o.status_bayar === 'BERHASIL') && !(o.status_kirim === 'DIKIRIM' || o.status_kirim === 'SELESAI');
        if (tahan) adjustStock(parseItems(o.items), +1);
        DB.remove('Pesanan', 'kode', kode);
        DB.remove('Transaksi', 'kode', kode);
        ENV.cacheDel('catalog'); _poMemo = null;
        return ok({ kode: kode }, tahan ? 'Pesanan dihapus, stok dikembalikan.' : 'Pesanan dihapus.');
      });
    },

    'admin.products': function () { return ok({ items: products(true) }); },
    'admin.productSave': function (d) {
      var p = d.produk || {};
      var row = {
        nama: str(p.nama, 80), ukuran: str(p.ukuran, 30), berat_gram: Math.max(0, num(p.berat_gram)), harga: Math.max(0, num(p.harga)),
        stok: Math.max(0, Math.floor(num(p.stok))), aktif: p.aktif ? 'YA' : 'TIDAK', terlaris: p.terlaris ? 'YA' : 'TIDAK',
        label: str(p.label, 60), deskripsi: str(p.deskripsi, 600), fitur: (Array.isArray(p.fitur) ? p.fitur : String(p.fitur || '').split(/\n|\|/)).map(function (x) { return str(x, 80); }).filter(Boolean).join('|'),
        urutan: num(p.urutan),
        preorder: p.preorder ? 'YA' : 'TIDAK', po_estimasi: str(p.po_estimasi, 80), po_kuota: Math.max(0, Math.floor(num(p.po_kuota)))
      };
      if (row.preorder === 'YA' && !row.po_estimasi) throw Err('Isi estimasi pengiriman pre-order (mis. "Dikirim 7–10 hari setelah pembayaran").');
      if (!row.nama || !row.ukuran) throw Err('Nama dan ukuran produk wajib diisi.');
      if (row.harga <= 0) throw Err('Harga harus lebih dari 0.');
      if (row.berat_gram <= 0) throw Err('Berat (gram) harus diisi — dipakai untuk menghitung ongkir.');
      var exists = p.id && DB.all('Produk').some(function (x) { return String(x.id) === String(p.id); });
      if (exists) DB.update('Produk', 'id', p.id, row);
      else { row.id = 'P' + ENV.uid(5).toUpperCase(); DB.insert('Produk', row); }
      ENV.cacheDel('catalog');
      return ok({ items: products(true) }, 'Produk disimpan.');
    },
    'admin.productDelete': function (d) {
      var used = DB.all('Pesanan').some(function (o) { return parseItems(o.items).some(function (i) { return String(i.id) === String(d.id); }); });
      if (used) { DB.update('Produk', 'id', d.id, { aktif: 'TIDAK' }); ENV.cacheDel('catalog'); return ok({ items: products(true) }, 'Produk sudah pernah dipesan, jadi hanya dinonaktifkan.'); }
      DB.remove('Produk', 'id', d.id); ENV.cacheDel('catalog');
      return ok({ items: products(true) }, 'Produk dihapus.');
    },

    'admin.zones': function () { return ok({ items: zones(true) }); },
    'admin.zoneSave': function (d) {
      var z = d.zona || {};
      var row = { nama: str(z.nama, 80), tarif_per_kg: Math.max(0, num(z.tarif_per_kg)), estimasi: str(z.estimasi, 40), aktif: z.aktif ? 'YA' : 'TIDAK', urutan: num(z.urutan) };
      if (!row.nama) throw Err('Nama wilayah wajib diisi.');
      var exists = z.id && DB.all('Ongkir').some(function (x) { return String(x.id) === String(z.id); });
      if (exists) DB.update('Ongkir', 'id', z.id, row);
      else { row.id = 'Z' + ENV.uid(5).toUpperCase(); DB.insert('Ongkir', row); }
      ENV.cacheDel('catalog');
      return ok({ items: zones(true) }, 'Tarif ongkir disimpan.');
    },
    'admin.zoneDelete': function (d) { DB.remove('Ongkir', 'id', d.id); ENV.cacheDel('catalog'); return ok({ items: zones(true) }, 'Wilayah dihapus.'); },

    'admin.reviews': function () {
      var list = DB.all('Ulasan').sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
      return ok({ items: list.map(function (r) { return { id: r.id, waktu: r.waktu, nama: r.nama, kota: r.kota, rating: num(r.rating), pesan: r.pesan, kode: r.kode, terverifikasi: yes(r.terverifikasi), status: r.status, balasan: r.balasan || '' }; }) });
    },
    'admin.reviewUpdate': function (d) {
      var patch = {};
      if (d.status) { if (ULASAN.indexOf(d.status) === -1) throw Err('Status ulasan tidak dikenal.'); patch.status = d.status; }
      if (d.balasan !== undefined) patch.balasan = str(d.balasan, 600);
      if (d.nama !== undefined) { patch.nama = str(d.nama, 60); if (!patch.nama) throw Err('Nama wajib diisi.'); }
      if (d.kota !== undefined) patch.kota = str(d.kota, 60);
      if (d.pesan !== undefined) { patch.pesan = str(d.pesan, 1000); if (patch.pesan.length < 5) throw Err('Isi ulasan terlalu pendek.'); }
      if (d.rating !== undefined) patch.rating = Math.min(5, Math.max(1, Math.round(num(d.rating)) || 5));
      DB.update('Ulasan', 'id', d.id, patch);
      return ADMIN['admin.reviews']();
    },
    'admin.reviewDelete': function (d) { DB.remove('Ulasan', 'id', d.id); return ADMIN['admin.reviews'](); },

    'admin.report': function (d) {
      var t = now(), mode = d.mode === 'bulanan' ? 'bulanan' : 'harian';
      var tahun = num(d.tahun) || num(fmt(t, 'yyyy')), bulan = num(d.bulan) || num(fmt(t, 'MM'));
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var paid = DB.all('Pesanan').filter(function (o) { return o.status_bayar === 'BERHASIL'; });
      var prefix = mode === 'harian' ? tahun + '-' + pad(bulan) : String(tahun);
      paid = paid.filter(function (o) { return String(o.waktu).indexOf(prefix) === 0; });
      var rows = [], n = mode === 'harian' ? new Date(tahun, bulan, 0).getDate() : 12;
      for (var i = 1; i <= n; i++) {
        var key = mode === 'harian' ? prefix + '-' + pad(i) : prefix + '-' + pad(i);
        var g = paid.filter(function (o) { return String(o.waktu).indexOf(key) === 0; });
        rows.push({
          label: key, pesanan: g.length,
          item: g.reduce(function (a, o) { return a + parseItems(o.items).reduce(function (b, it) { return b + num(it.qty); }, 0); }, 0),
          omzet: g.reduce(function (a, o) { return a + num(o.subtotal); }, 0),
          ongkir: g.reduce(function (a, o) { return a + num(o.ongkir); }, 0),
          total: g.reduce(function (a, o) { return a + num(o.total); }, 0)
        });
      }
      var perProduk = {};
      paid.forEach(function (o) {
        parseItems(o.items).forEach(function (it) {
          var k = it.nama + ' ' + it.ukuran;
          perProduk[k] = perProduk[k] || { produk: k, qty: 0, omzet: 0 };
          perProduk[k].qty += num(it.qty); perProduk[k].omzet += num(it.qty) * num(it.harga);
        });
      });
      var sumOf = function (k) { return rows.reduce(function (a, r) { return a + r[k]; }, 0); };
      return ok({
        mode: mode, tahun: tahun, bulan: bulan, rows: rows,
        total: { pesanan: sumOf('pesanan'), item: sumOf('item'), omzet: sumOf('omzet'), ongkir: sumOf('ongkir'), total: sumOf('total') },
        perProduk: Object.keys(perProduk).map(function (k) { return perProduk[k]; }).sort(function (a, b) { return b.omzet - a.omzet; })
      });
    },

    'admin.settings': function () {
      var s = settings();
      return ok({ items: SEED.Pengaturan.map(function (d) { return { key: d.key, value: s[d.key], keterangan: d.keterangan }; }) });
    },
    'admin.settingsSave': function (d) {
      var obj = d.pengaturan || {}, existing = {};
      DB.all('Pengaturan').forEach(function (r) { existing[r.key] = true; });
      Object.keys(obj).forEach(function (k) {
        if (SETTING_KEYS.indexOf(k) === -1) return;
        var v = str(obj[k], 3000);
        if (k === 'wa_toko') v = normWa(v);
        var ket = SEED.Pengaturan.filter(function (x) { return x.key === k; })[0].keterangan;
        if (existing[k]) DB.update('Pengaturan', 'key', k, { value: v });
        else DB.insert('Pengaturan', { key: k, value: v, keterangan: ket });
      });
      ENV.cacheDel('catalog');
      return ADMIN['admin.settings']();
    }
  };

  /* ---------- Pintu masuk tunggal ---------- */
  function handle(action, data, token, db, env) {
    DB = db; ENV = env; _poMemo = null;
    data = data || {};
    try {
      if (action === 'admin.login') return ok({ token: ENV.login(String(data.password || '')) }, 'Berhasil masuk.');
      if (action === 'admin.changePassword') {
        if (!ENV.verify(token)) return fail('Sesi berakhir. Silakan masuk lagi.', 'AUTH');
        ENV.changePassword(String(data.lama || ''), String(data.baru || ''));
        return ok(null, 'Kata sandi diganti. Silakan masuk lagi.');
      }
      if (PUBLIC[action]) return PUBLIC[action](data);
      if (ADMIN[action]) {
        if (!ENV.verify(token)) return fail('Sesi berakhir. Silakan masuk lagi.', 'AUTH');
        return ADMIN[action](data);
      }
      return fail('Aksi tidak dikenal: ' + action);
    } catch (e) {
      return fail(e.userFacing ? e.message : 'Terjadi kesalahan di server: ' + e.message);
    }
  }

  return { handle: handle, SCHEMA: SCHEMA, KEY: KEY, SEED: SEED, expireDue: function (db, env) { DB = db; ENV = env; return expireDue(); }, rupiah: rupiah, normWa: normWa };
})();
