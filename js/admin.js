/* =========================================================
   Amplang Sejati — Panel Admin
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rp = n => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TXT = { MENUNGGU: 'Menunggu', BERHASIL: 'Lunas', GAGAL: 'Gagal', KEDALUWARSA: 'Kedaluwarsa', BARU: 'Baru', DIPROSES: 'Diproses', DIKIRIM: 'Dikirim',
    SELESAI: 'Selesai', DIBATALKAN: 'Dibatalkan', TAMPIL: 'Tampil', DISEMBUNYIKAN: 'Disembunyikan' };
  const chip = (s, label) => `<span class="chip c-${esc(s)}">${esc(label || TXT[s] || s)}</span>`;
  const tgl = s => { s = String(s || ''); return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + ' ' + s.slice(11, 16) : '-'; };
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  let token = '';
  try { token = localStorage.getItem('as-admin-token') || ''; } catch (e) {}
  const saveToken = t => { token = t; try { t ? localStorage.setItem('as-admin-token', t) : localStorage.removeItem('as-admin-token'); } catch (e) {} };

  async function call(action, data) {
    const r = await API.call(action, data, token);
    if (!r.success && r.code === 'AUTH') { saveToken(''); showLogin('Sesi berakhir. Silakan masuk lagi.'); }
    return r;
  }
  let toastT = 0;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
  const busy = (btn, on) => { if (!btn) return; btn.disabled = on; if (on) { btn.dataset.l = btn.innerHTML; btn.innerHTML = '<span class="spin"></span>'; } else if (btn.dataset.l) btn.innerHTML = btn.dataset.l; };

  /* ---------------- login ---------------- */
  function showLogin(msg) {
    $('#app').hidden = true; $('#login').hidden = false;
    $('#loginHint').textContent = msg || (API.demo ? 'Mode demo — sandi: demo1234' : 'Masuk untuk mengelola toko.');
    setTimeout(() => $('#loginPw').focus(), 50);
  }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button[type=submit]', e.target), err = $('#loginErr');
    busy(btn, true);
    const r = await API.call('admin.login', { password: $('#loginPw').value });
    busy(btn, false);
    if (!r.success) { err.textContent = r.message; err.hidden = false; return; }
    err.hidden = true; $('#loginPw').value = ''; saveToken(r.data.token); startApp();
  });
  $('#logoutBtn').addEventListener('click', () => { saveToken(''); showLogin('Anda sudah keluar.'); });

  /* ---------------- navigasi ---------------- */
  let page = 'dasbor';
  const PAGES = {};
  function go(p, opt) {
    page = p;
    $$('#sideNav button, #tabbar [data-page], #more [data-page]').forEach(b => b.classList.toggle('is-active', b.dataset.page === p));
    $('#tabbar [data-more]').classList.toggle('is-active', ['transaksi', 'ongkir', 'ulasan', 'pengaturan'].includes(p));
    closeMore();
    $('#page').innerHTML = '<div class="loading"><span class="spin"></span></div>';
    PAGES[p](opt || {});
    $('#main').focus({ preventScroll: true }); scrollTo(0, 0);
  }
  $('#sideNav').addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) go(b.dataset.page); });
  // menu HP: tab bawah + lembar "Lainnya"
  const more = $('#more'), moreBtn = $('#tabbar [data-more]');
  function openMore() { more.classList.add('is-open'); more.setAttribute('aria-hidden', 'false'); moreBtn.setAttribute('aria-expanded', 'true'); setTimeout(() => $('.more__grid button', more).focus(), 60); }
  function closeMore() { if (!more.classList.contains('is-open')) return; more.classList.remove('is-open'); more.setAttribute('aria-hidden', 'true'); moreBtn.setAttribute('aria-expanded', 'false'); }
  $('#tabbar').addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) go(b.dataset.page); else if (e.target.closest('[data-more]')) more.classList.contains('is-open') ? closeMore() : openMore(); });
  more.addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) go(b.dataset.page); else if (e.target.closest('[data-mclose]')) closeMore(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMore(); });
  $('#logoutBtnM').addEventListener('click', () => { closeMore(); saveToken(''); showLogin('Anda sudah keluar.'); });
  function startApp() {
    $('#login').hidden = true; $('#app').hidden = false;
    $('#demoNote').hidden = !API.demo;
    go('dasbor');
  }
  $('#resetDemo').addEventListener('click', () => { API.resetDemo(); toast('Data demo direset.'); go(page); });
  const setBadges = d => {
    const p = d.menunggu_verifikasi + d.perlu_dikirim, u = d.ulasan_baru;
    $('#nbPesanan').hidden = !p; $('#nbPesanan').textContent = p;
    $('#nbUlasan').hidden = !u; $('#nbUlasan').textContent = u;
    $('#tbPesanan').hidden = !p; $('#tbPesanan').textContent = p > 99 ? '99+' : p;
    $('#tbUlasan').hidden = !u; $('#tbUlasan').textContent = u;
    $('#tbMore').hidden = !u;
  };

  /* ---------------- sheet (panel samping) ---------------- */
  const sheet = $('#sheet');
  function openSheet(title, html) { $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false'); $('#sheetBody').scrollTop = 0; setTimeout(() => $('[data-sclose].icon-btn', sheet).focus(), 50); }
  function closeSheet() { sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true'); }
  sheet.addEventListener('click', e => { if (e.target.closest('[data-sclose]')) closeSheet(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  /* ---------------- grafik batang (satu seri) ---------------- */
  function niceMax(v) { if (v <= 0) return 100000; const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p) * p; }
  const short = n => n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0).replace('.', ',') + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(n);
  function bars(data, labelOf, tipOf) {
    const max = niceMax(Math.max(0, ...data.map(d => d.v)));
    const every = Math.ceil(data.length / 12);
    return `<div class="bars">
      <div class="bars__y">${[1, .75, .5, .25, 0].map(k => `<span>${short(max * k)}</span>`).join('')}</div>
      <div class="bars__plot">${data.map((d, i) => `<div class="bar${d.v ? '' : ' is-zero'}" tabindex="0" data-tip="${esc(tipOf(d))}"><i style="height:${(d.v / max * 100).toFixed(1)}%"></i></div>`).join('')}</div>
      <div class="bars__x">${data.map((d, i) => `<span>${i % every === 0 ? esc(labelOf(d)) : ''}</span>`).join('')}</div>
    </div>`;
  }
  const tip = $('#tip');
  const showTip = (el, x, y) => { tip.innerHTML = el.dataset.tip; tip.hidden = false; const w = tip.offsetWidth; tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, x - w / 2)) + 'px'; tip.style.top = (y - tip.offsetHeight - 12) + 'px'; };
  document.addEventListener('pointerover', e => { const b = e.target.closest('.bar'); if (b) { const r = b.getBoundingClientRect(); showTip(b, r.left + r.width / 2, r.top + r.height - (b.firstElementChild.offsetHeight || 0)); } });
  document.addEventListener('pointerout', e => { if (e.target.closest('.bar')) tip.hidden = true; });
  document.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest('.bar'); if (b) { const r = b.getBoundingClientRect(); showTip(b, r.left + r.width / 2, r.top + 40); } else tip.hidden = true; });

  /* =========================================================
     DASBOR
     ========================================================= */
  PAGES.dasbor = async () => {
    const r = await call('admin.dashboard', {}); if (!r.success) return fail(r);
    const d = r.data; setBadges(d);
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Dasbor</h1><p>Ringkasan toko hari ini.</p></div></div>
      <div class="kpis">
        <div class="kpi"><small>Omzet hari ini</small><b>${rp(d.omzet_hari_ini)}</b></div>
        <div class="kpi"><small>Omzet bulan ini</small><b>${rp(d.omzet_bulan_ini)}</b></div>
        <div class="kpi"><small>Pesanan hari ini</small><b>${d.pesanan_hari_ini}</b></div>
        <button class="kpi" data-goto="VERIFIKASI"><small>Perlu verifikasi bayar</small><b>${d.menunggu_verifikasi}</b><em>${d.menunggu_bayar} menunggu pembayaran</em></button>
        <button class="kpi" data-goto="PERLU_KIRIM"><small>Perlu dikirim</small><b>${d.perlu_dikirim}</b></button>
        <button class="kpi" data-goto="PO"><small>Pre-order berjalan</small><b>${d.preorder_berjalan || 0}</b><em>Belum dikirim</em></button>
        <button class="kpi" data-gopage="ulasan"><small>Ulasan baru</small><b>${d.ulasan_baru}</b></button>
      </div>
      <div class="cols">
        <div class="card"><h3>Omzet 7 hari terakhir</h3>
          ${bars(d.tujuh_hari.map(x => ({ v: x.omzet, t: x.tanggal })), x => x.t.slice(8, 10) + '/' + x.t.slice(5, 7), x => `<b>${rp(x.v)}</b>${x.t.slice(8, 10)} ${BULAN[+x.t.slice(5, 7) - 1]}`)}
        </div>
        <div class="card"><h3>Stok menipis</h3>
          ${d.stok_menipis.length ? `<div class="items">${d.stok_menipis.map(p => `<div><span>${esc(p.nama)} ${esc(p.ukuran)}</span><b style="color:${p.stok ? 'var(--warn)' : p.preorder ? 'var(--brand)' : 'var(--bad)'}">${p.stok ? 'Sisa ' + p.stok : p.preorder ? 'Habis · PO dibuka' : 'Habis'}</b></div>`).join('')}</div>
            <button class="btn btn--ghost btn--sm" data-gopage="produk" style="margin-top:14px">Atur stok</button>` : '<p class="muted">Semua stok aman.</p>'}
        </div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Pesanan terbaru</h3>${orderTable(d.terbaru)}</div>`;
    bindOrderRows();
    $$('[data-goto]').forEach(b => b.addEventListener('click', () => go('pesanan', { status: b.dataset.goto })));
    $$('[data-gopage]').forEach(b => b.addEventListener('click', () => go(b.dataset.gopage)));
  };
  const fail = r => { $('#page').innerHTML = `<div class="card empty">${esc(r.message || 'Gagal memuat data.')}</div>`; };

  /* =========================================================
     PESANAN
     ========================================================= */
  let ORDERS = {};
  function orderTable(list) {
    list.forEach(o => (ORDERS[o.kode] = o));
    if (!list.length) return '<p class="empty">Belum ada pesanan.</p>';
    return `<div class="tbl-wrap"><table><thead><tr><th>Pesanan</th><th>Pelanggan</th><th class="r">Total</th><th>Pembayaran</th><th>Pengiriman</th>${TH_ACT}</tr></thead><tbody>
      ${list.map(o => `<tr class="click" data-kode="${esc(o.kode)}" tabindex="0">
        <td><b>${esc(o.kode)}</b>${o.jenis === 'PO' ? ' ' + chip('PO', 'Pre-Order') : ''}<span class="sub">${tgl(o.waktu)}</span></td>
        <td>${esc(o.nama)}<span class="sub">${esc(o.zona)}</span></td>
        <td class="r num">${rp(o.total)}</td>
        <td>${chip(o.status_bayar)}${o.status_bayar === 'MENUNGGU' && o.bukti ? ' ' + chip('BUKTI', 'Ada bukti') : ''}</td>
        <td>${o.status_bayar === 'BERHASIL' || o.status_kirim === 'SELESAI' ? chip(o.status_kirim) : '<span class="sub">—</span>'}</td>${rowActs('pesanan ' + o.kode)}</tr>`).join('')}
    </tbody></table></div>`;
  }
  function bindOrderRows() {
    bindRows('tr[data-kode]', tr => tr.dataset.kode, k => openOrder(ORDERS[k]), async k => {
      const o = ORDERS[k];
      if (!await confirmDel('Hapus pesanan ' + k + '?', `Pesanan ${o.nama} (${rp(o.total)}) beserta riwayat transaksinya akan dihapus permanen. Stok yang masih ditahan pesanan ini dikembalikan.`)) return;
      const r = await call('admin.orderDelete', { kode: k }); toast(r.message); if (r.success) refreshList();
    });
  }
  const FILTERS = [['', 'Semua'], ['VERIFIKASI', 'Perlu verifikasi'], ['MENUNGGU', 'Menunggu bayar'], ['PERLU_KIRIM', 'Perlu dikirim'], ['PO', 'Pre-Order'], ['DIKIRIM', 'Dikirim'], ['SELESAI', 'Selesai'], ['KEDALUWARSA', 'Kedaluwarsa'], ['GAGAL', 'Gagal']];
  let oFilter = { status: '', q: '' };
  PAGES.pesanan = async opt => {
    if (opt.status !== undefined) oFilter.status = opt.status;
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Pesanan</h1><p>Verifikasi pembayaran, perbarui pengiriman, dan kabari pelanggan.</p></div></div>
      <div class="filters"><div class="fchips">${FILTERS.map(([k, l]) => `<button class="fchip${oFilter.status === k ? ' is-on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
        <input class="search" type="search" id="oq" placeholder="Cari kode, nama, nomor WA…" value="${esc(oFilter.q)}"></div>
      <div id="olist"><div class="loading"><span class="spin"></span></div></div>`;
    $$('[data-f]').forEach(b => b.addEventListener('click', () => { oFilter.status = b.dataset.f; $$('[data-f]').forEach(x => x.classList.toggle('is-on', x === b)); loadOrders(); }));
    let t = 0; $('#oq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { oFilter.q = e.target.value; loadOrders(); }, 300); });
    loadOrders();
  };
  async function loadOrders() {
    const r = await call('admin.orders', oFilter); if (!r.success) return;
    $('#olist').innerHTML = (r.data.total > r.data.items.length ? `<p class="muted" style="margin-bottom:8px">Menampilkan ${r.data.items.length} dari ${r.data.total} pesanan.</p>` : '') + orderTable(r.data.items);
    bindOrderRows();
  }
  function openOrder(o) {
    if (!o) return;
    const wait = o.status_bayar === 'MENUNGGU', lunas = o.status_bayar === 'BERHASIL', dead = o.status_bayar === 'GAGAL' || o.status_bayar === 'KEDALUWARSA';
    const proof = o.bukti_url ? (/^data:image/.test(o.bukti_url) ? `<a class="proof" href="${esc(o.bukti_url)}" target="_blank" rel="noopener"><img src="${esc(o.bukti_url)}" alt="Bukti transfer ${esc(o.kode)}"></a>`
      : /^https:/.test(o.bukti_url) ? `<a class="btn btn--ghost btn--block" href="${esc(o.bukti_url)}" target="_blank" rel="noopener">Buka bukti transfer di Google Drive ↗</a>` : '<p class="muted">Bukti tersimpan (mode demo).</p>') : '<p class="muted">Pelanggan belum mengunggah bukti transfer.</p>';
    openSheet(o.kode, `
      <div class="acts">${o.jenis === 'PO' ? chip('PO', 'Pre-Order') + ' ' : ''}${chip(o.status_bayar)} ${lunas || o.status_kirim === 'SELESAI' ? chip(o.status_kirim) : ''}</div>
      ${o.jenis === 'PO' ? `<div class="po-box"><b>Pesanan Pre-Order</b><span>${esc(o.estimasi_po || 'Tanpa estimasi')}. Item PO tidak memotong stok — siapkan produksinya, lalu kirim seperti biasa.</span></div>` : ''}
      <div class="card"><dl class="kv">
        <dt>Waktu pesan</dt><dd>${esc(o.waktu)}</dd>
        <dt>Batas bayar</dt><dd>${esc(o.batas_bayar)}</dd>
        <dt>Pelanggan</dt><dd>${esc(o.nama)}</dd>
        <dt>WhatsApp</dt><dd><a href="https://wa.me/${esc(o.wa)}" target="_blank" rel="noopener">+${esc(o.wa)}</a></dd>
        <dt>Alamat</dt><dd>${esc(o.alamat)}</dd>
        <dt>Wilayah</dt><dd>${esc(o.zona)} · ${(o.berat_gram / 1000).toLocaleString('id-ID')} kg</dd>
        ${o.catatan ? `<dt>Catatan</dt><dd>${esc(o.catatan)}</dd>` : ''}
      </dl></div>
      <div class="card"><h3>Rincian</h3><div class="items">
        ${o.items.map(i => `<div><span>${esc(i.nama)} ${esc(i.ukuran)} × ${i.qty}${i.po ? ' ' + chip('PO', 'PO') : ''}</span><span class="num">${rp(i.harga * i.qty)}</span></div>`).join('')}
        <div class="muted"><span>Ongkir</span><span class="num">${rp(o.ongkir)}</span></div>
        ${o.kode_unik ? `<div class="muted"><span>Kode unik</span><span class="num">${rp(o.kode_unik)}</span></div>` : ''}
        <div class="tot"><span>Total transfer</span><span class="num">${rp(o.total)}</span></div></div></div>
      <div class="card"><h3>Pembayaran</h3>${proof}
        <div class="acts" style="margin-top:12px">
          ${wait ? `<button class="btn btn--ok" data-pay="BERHASIL">✓ Tandai lunas</button><button class="btn btn--bad" data-pay="GAGAL">Tandai gagal</button>` : ''}
          ${lunas ? `<button class="btn btn--bad btn--sm" data-pay="MENUNGGU">Batalkan status lunas</button>` : ''}
          ${dead ? `<button class="btn btn--ghost btn--sm" data-pay="MENUNGGU">Aktifkan lagi (menunggu)</button><button class="btn btn--ok btn--sm" data-pay="BERHASIL">Tandai lunas</button>` : ''}
        </div></div>
      ${lunas ? `<div class="card"><h3>Pengiriman</h3><form class="form" id="shipForm">
        <label class="fld"><span>Status</span><select name="status_kirim">${['DIPROSES', 'DIKIRIM', 'SELESAI', 'DIBATALKAN'].map(s => `<option value="${s}"${o.status_kirim === s ? ' selected' : ''}>${TXT[s]}</option>`).join('')}</select></label>
        <div class="row2"><label class="fld"><span>Kurir</span><input name="kurir" value="${esc(o.kurir)}" placeholder="JNE, J&T, SiCepat…"></label>
        <label class="fld"><span>No. resi</span><input name="resi" value="${esc(o.resi)}"></label></div>
        <label class="fld"><span>Catatan internal</span><textarea name="catatan_admin" rows="2">${esc(o.catatan_admin)}</textarea></label>
        <button class="btn btn--primary" type="submit">Simpan pengiriman</button></form></div>` : ''}
      <div class="card"><h3>Kirim pesan WhatsApp ke pelanggan</h3>
        <p class="muted" style="font-size:.84rem;margin:-6px 0 12px">Pesan sudah terisi otomatis dari templat — tinggal tekan kirim di WhatsApp.</p>
        <div class="wa-grid">
          <a class="btn btn--wa btn--sm" href="${esc(o.waLinks.konfirmasi)}" target="_blank" rel="noopener"><img class="wa-ic" src="assets/img/whatsapp.webp" alt="" width="18" height="18">Info pembayaran</a>
          <a class="btn btn--wa btn--sm" href="${esc(o.waLinks.lunas)}" target="_blank" rel="noopener"><img class="wa-ic" src="assets/img/whatsapp.webp" alt="" width="18" height="18">Pembayaran diterima</a>
          <a class="btn btn--wa btn--sm" href="${esc(o.waLinks.dikirim)}" target="_blank" rel="noopener"><img class="wa-ic" src="assets/img/whatsapp.webp" alt="" width="18" height="18">Pesanan dikirim</a>
          <a class="btn btn--wa btn--sm" href="${esc(o.waLinks.kedaluwarsa)}" target="_blank" rel="noopener"><img class="wa-ic" src="assets/img/whatsapp.webp" alt="" width="18" height="18">Pesanan kedaluwarsa</a>
        </div></div>`);
    $$('[data-pay]', sheet).forEach(b => b.addEventListener('click', async () => {
      const s = b.dataset.pay;
      if (s !== 'BERHASIL' && !confirmInline(b, s === 'GAGAL' ? 'Yakin tandai gagal? Stok dikembalikan.' : 'Yakin ubah status?')) return;
      busy(b, true);
      const r = await call('admin.orderUpdate', { kode: o.kode, status_bayar: s });
      busy(b, false);
      if (!r.success) return toast(r.message);
      toast(s === 'BERHASIL' ? 'Ditandai lunas. Jangan lupa kabari pelanggan.' : r.message);
      ORDERS[o.kode] = r.data.order; openOrder(r.data.order); refreshList();
    }));
    const sf = $('#shipForm', sheet);
    if (sf) sf.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('button[type=submit]', sf), f = sf.elements;
      busy(btn, true);
      const r = await call('admin.orderUpdate', { kode: o.kode, status_kirim: f.status_kirim.value, kurir: f.kurir.value, resi: f.resi.value, catatan_admin: f.catatan_admin.value });
      busy(btn, false);
      if (!r.success) return toast(r.message);
      toast(f.status_kirim.value === 'DIKIRIM' ? 'Disimpan. Kirim info resi ke pelanggan lewat tombol WhatsApp.' : 'Pengiriman disimpan.');
      ORDERS[o.kode] = r.data.order; openOrder(r.data.order); refreshList();
    });
  }
  // konfirmasi dua langkah tanpa dialog (klik sekali lagi untuk yakin)
  /* ---------- ikon & aksi baris (edit / hapus) ---------- */
  const IC = {
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.7M6.6 6.9C4 8.6 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  const TH_ACT = '<th class="acts-col"><span class="sr-only">Aksi</span></th>';
  const rowActs = label => `<td class="acts-col"><div class="ract"><button type="button" class="ibtn" data-act="edit" aria-label="Edit ${esc(label)}" title="Edit">${IC.edit}</button><button type="button" class="ibtn ibtn--del" data-act="del" aria-label="Hapus ${esc(label)}" title="Hapus">${IC.del}</button></div></td>`;
  // pasang klik baris (= edit) + tombol pensil & tong sampah pada setiap baris tabel
  function bindRows(sel, getKey, onEdit, onDel) {
    $$(sel).forEach(tr => {
      const key = getKey(tr), edit = () => onEdit(key);
      tr.addEventListener('click', e => { if (!e.target.closest('.ract')) edit(); });
      tr.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === tr) edit(); });
      $('[data-act="edit"]', tr).addEventListener('click', e => { e.stopPropagation(); edit(); });
      $('[data-act="del"]', tr).addEventListener('click', e => { e.stopPropagation(); onDel(key, e.currentTarget); });
    });
  }
  // dialog konfirmasi hapus
  function confirmDel(title, msg) {
    return new Promise(res => {
      const d = document.createElement('div');
      d.className = 'cdlg'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
      d.innerHTML = `<div class="cdlg__bd" data-no></div><div class="cdlg__box"><span class="cdlg__ic">${IC.del}</span><h3>${esc(title)}</h3><p>${esc(msg)}</p>
        <div class="cdlg__act"><button type="button" class="btn btn--ghost" data-no>Batal</button><button type="button" class="btn btn--bad" data-yes>Ya, hapus</button></div></div>`;
      document.body.appendChild(d);
      requestAnimationFrame(() => d.classList.add('is-open'));
      const done = v => { removeEventListener('keydown', key, true); d.classList.remove('is-open'); setTimeout(() => d.remove(), 250); res(v); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
      addEventListener('keydown', key, true);
      d.addEventListener('click', e => { if (e.target.closest('[data-yes]')) done(true); else if (e.target.closest('[data-no]')) done(false); });
      setTimeout(() => $('[data-no].btn', d).focus(), 30);
    });
  }
  // ikon mata pada kolom kata sandi
  function addEyes(root) {
    $$('input[type="password"]:not([data-eye])', root || document).forEach(inp => {
      inp.dataset.eye = '1';
      const wrap = document.createElement('span'); wrap.className = 'pw';
      inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pw__eye'; b.innerHTML = IC.eye;
      b.setAttribute('aria-label', 'Tampilkan kata sandi'); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        const show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
        b.innerHTML = show ? IC.eyeOff : IC.eye; b.setAttribute('aria-pressed', String(show));
        b.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
        inp.focus({ preventScroll: true });
      });
      wrap.appendChild(b);
    });
  }
  addEyes();
  new MutationObserver(() => addEyes($('#page'))).observe($('#page'), { childList: true, subtree: true });
  function confirmInline(btn, msg) {
    if (btn.dataset.sure) return true;
    btn.dataset.sure = '1'; const old = btn.textContent; btn.textContent = 'Klik lagi untuk yakin';
    toast(msg);
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = old; }, 3500);
    return false;
  }
  const refreshList = () => { if (page === 'pesanan') { loadOrders(); call('admin.dashboard', {}).then(r => r.success && setBadges(r.data)); } else if (page === 'dasbor') PAGES.dasbor(); };

  /* =========================================================
     TRANSAKSI
     ========================================================= */
  PAGES.transaksi = async opt => {
    const now = new Date(), m = opt.bulan || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const r = await call('admin.transactions', { bulan: m }); if (!r.success) return fail(r);
    const items = r.data.items, ok = items.filter(t => t.status === 'BERHASIL');
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Riwayat transaksi</h1><p>Setiap perubahan status pembayaran tercatat di sini.</p></div>
        <div class="ph__act"><input type="month" id="tm" value="${m}" style="width:auto"></div></div>
      <div class="kpis"><div class="kpi"><small>Pembayaran diterima</small><b>${rp(ok.reduce((a, t) => a + t.jumlah, 0))}</b><em style="color:var(--ink-3)">${ok.length} transaksi</em></div>
        <div class="kpi"><small>Kedaluwarsa / gagal</small><b>${items.filter(t => t.status === 'KEDALUWARSA' || t.status === 'GAGAL').length}</b></div></div>
      ${items.length ? `<div class="tbl-wrap"><table><thead><tr><th>Waktu</th><th>Pesanan</th><th class="r">Jumlah</th><th>Status</th><th>Keterangan</th>${TH_ACT}</tr></thead><tbody>
        ${items.map(t => `<tr class="click" data-tid="${esc(t.id)}" tabindex="0"><td>${tgl(t.waktu)}</td><td><b>${esc(t.kode)}</b><span class="sub">${esc(t.nama)}</span></td><td class="r num">${rp(t.jumlah)}</td><td>${chip(t.status)}</td><td>${esc(t.catatan)}<span class="sub">oleh ${esc(t.oleh)}</span></td>${rowActs('transaksi ' + t.kode)}</tr>`).join('')}
      </tbody></table></div>` : '<div class="card empty">Belum ada transaksi di bulan ini.</div>'}`;
    $('#tm').addEventListener('change', e => go('transaksi', { bulan: e.target.value }));
    const TX = {}; items.forEach(t => (TX[t.id] = t));
    bindRows('tr[data-tid]', tr => tr.dataset.tid, id => editTx(TX[id], m), async id => {
      const t = TX[id];
      if (!await confirmDel('Hapus catatan transaksi?', `Catatan ${t.status.toLowerCase()} ${rp(t.jumlah)} untuk pesanan ${t.kode} dihapus dari riwayat. Status pesanannya sendiri tidak berubah.`)) return;
      const r = await call('admin.transactionDelete', { id, bulan: m }); if (!r.success) return toast(r.message);
      toast('Transaksi dihapus.'); go('transaksi', { bulan: m });
    });
  };
  function editTx(t, m) {
    openSheet('Ubah transaksi', `<form class="form" id="txf">
      <dl class="kv"><dt>Pesanan</dt><dd><b>${esc(t.kode)}</b></dd><dt>Pelanggan</dt><dd>${esc(t.nama || '-')}</dd>
        <dt>Jumlah</dt><dd><b>${rp(t.jumlah)}</b></dd><dt>Status</dt><dd>${chip(t.status)}</dd><dt>Waktu</dt><dd>${tgl(t.waktu)}</dd></dl>
      <label class="fld"><span>Keterangan</span><textarea name="catatan" rows="3" maxlength="300">${esc(t.catatan || '')}</textarea><small>Jumlah & status mengikuti pesanan — ubah lewat halaman Pesanan.</small></label>
      <p class="err" id="txErr" hidden></p>
      <div class="acts"><button class="btn btn--primary" type="submit">Simpan</button><button class="btn btn--ghost" type="button" id="txOpen">Buka pesanan</button></div></form>`);
    $('#txf').addEventListener('submit', async e => {
      e.preventDefault(); const btn = $('button[type=submit]', e.target); busy(btn, true);
      const r = await call('admin.transactionUpdate', { id: t.id, catatan: e.target.elements.catatan.value, bulan: m }); busy(btn, false);
      if (!r.success) { $('#txErr').textContent = r.message; $('#txErr').hidden = false; return; }
      toast('Keterangan disimpan.'); closeSheet(); go('transaksi', { bulan: m });
    });
    $('#txOpen').addEventListener('click', async () => {
      const r = await call('admin.orders', { q: t.kode }); const o = r.success && r.data.items.find(x => x.kode === t.kode);
      if (!o) return toast('Pesanan ini sudah tidak ada.'); ORDERS[o.kode] = o; openOrder(o);
    });
  }

  /* =========================================================
     PRODUK
     ========================================================= */
  let PRODUK = [];
  PAGES.produk = async () => {
    const r = await call('admin.products', {}); if (!r.success) return fail(r);
    PRODUK = r.data.items; renderProduk();
  };
  function renderProduk() {
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Produk & stok</h1><p>Harga, stok, berat (untuk ongkir), dan pre-order. Stok berkurang otomatis saat ada pesanan siap kirim.</p></div>
        <div class="ph__act"><button class="btn btn--primary" id="addP">+ Tambah produk</button></div></div>
      <div class="tbl-wrap"><table><thead><tr><th>Produk</th><th class="r">Harga</th><th class="r">Berat</th><th class="r">Stok</th><th>Pre-Order</th><th>Status</th>${TH_ACT}</tr></thead><tbody>
        ${PRODUK.map(p => `<tr class="click" data-pid="${esc(p.id)}" tabindex="0"><td><b>${esc(p.nama)} ${esc(p.ukuran)}</b><span class="sub">${esc(p.label)}</span></td>
          <td class="r num">${rp(p.harga)}</td><td class="r num">${p.berat_gram} g</td><td class="r num" style="color:${p.stok <= 5 ? 'var(--bad)' : 'inherit'}">${p.stok}</td>
          <td>${p.preorder ? chip('PO', p.po_kuota ? `Dibuka · ${p.po_terpakai}/${p.po_kuota}` : `Dibuka${p.po_terpakai ? ' · ' + p.po_terpakai + ' antre' : ''}`) : '<span class="sub">—</span>'}</td>
          <td>${p.aktif ? chip('TAMPIL', 'Aktif') : chip('DISEMBUNYIKAN', 'Nonaktif')}</td>${rowActs(p.nama + ' ' + p.ukuran)}</tr>`).join('')}
      </tbody></table></div>`;
    $('#addP').addEventListener('click', () => editProduk({ aktif: true, fitur: [], urutan: PRODUK.length + 1 }));
    bindRows('tr[data-pid]', tr => tr.dataset.pid, id => editProduk(PRODUK.find(p => p.id === id)), async id => {
      const p = PRODUK.find(x => x.id === id);
      if (!await confirmDel(`Hapus ${p.nama} ${p.ukuran}?`, 'Produk dihapus dari toko. Bila sudah pernah dipesan, produk hanya dinonaktifkan agar riwayat pesanan tetap utuh.')) return;
      const r = await call('admin.productDelete', { id }); toast(r.message); if (r.success) { PRODUK = r.data.items; renderProduk(); }
    });
  }
  function editProduk(p) {
    openSheet(p.id ? 'Ubah produk' : 'Produk baru', `<form class="form" id="pf">
      <div class="row2"><label class="fld"><span>Nama</span><input name="nama" required value="${esc(p.nama || 'Amplang Bandeng')}"></label>
      <label class="fld"><span>Ukuran</span><input name="ukuran" required value="${esc(p.ukuran || '')}" placeholder="250 gr"></label></div>
      <div class="row3"><label class="fld"><span>Harga (Rp)</span><input name="harga" type="number" min="0" step="500" required value="${p.harga || ''}"></label>
      <label class="fld"><span>Berat (gram)</span><input name="berat_gram" type="number" min="1" required value="${p.berat_gram || ''}"></label>
      <label class="fld"><span>Stok</span><input name="stok" type="number" min="0" required value="${p.stok ?? 0}"></label></div>
      <fieldset class="po-set">
        <label class="check"><input type="checkbox" name="preorder"${p.preorder ? ' checked' : ''}> <b>Buka Pre-Order</b></label>
        <small>Bila stok siap kirim habis atau kurang, pembeli tetap bisa memesan & membayar. Item PO tidak memotong stok.</small>
        <div class="row2 po-fields"${p.preorder ? '' : ' hidden'}>
          <label class="fld"><span>Estimasi pengiriman</span><input name="po_estimasi" maxlength="80" value="${esc(p.po_estimasi || '')}" placeholder="Dikirim 7–10 hari setelah pembayaran"></label>
          <label class="fld"><span>Kuota pre-order</span><input name="po_kuota" type="number" min="0" value="${p.po_kuota || 0}"><small>0 = tanpa batas${p.po_terpakai ? ` · terpakai ${p.po_terpakai}` : ''}</small></label>
        </div>
      </fieldset>
      <label class="fld"><span>Label singkat</span><input name="label" value="${esc(p.label || '')}" placeholder="Paling banyak dipilih"></label>
      <label class="fld"><span>Deskripsi</span><textarea name="deskripsi" rows="2">${esc(p.deskripsi || '')}</textarea></label>
      <label class="fld"><span>Keunggulan</span><textarea name="fitur" rows="3">${esc((p.fitur || []).join('\n'))}</textarea><small>Satu poin per baris.</small></label>
      <div class="row3"><label class="fld"><span>Urutan tampil</span><input name="urutan" type="number" value="${p.urutan || 1}"></label>
        <label class="check"><input type="checkbox" name="aktif"${p.aktif ? ' checked' : ''}> Aktif dijual</label>
        <label class="check"><input type="checkbox" name="terlaris"${p.terlaris ? ' checked' : ''}> Pilihan utama</label></div>
      <p class="err" id="pErr" hidden></p>
      <div class="acts"><button class="btn btn--primary" type="submit">Simpan</button>${p.id ? '<button class="btn btn--bad" type="button" id="delP">Hapus</button>' : ''}</div></form>`);
    const f = $('#pf');
    f.elements.preorder.addEventListener('change', e => { $('.po-fields', f).hidden = !e.target.checked; if (e.target.checked) f.elements.po_estimasi.focus(); });
    f.addEventListener('submit', async e => {
      e.preventDefault(); const el = f.elements, btn = $('button[type=submit]', f);
      busy(btn, true);
      const r = await call('admin.productSave', { produk: { id: p.id, nama: el.nama.value, ukuran: el.ukuran.value, harga: el.harga.value, berat_gram: el.berat_gram.value, stok: el.stok.value,
        label: el.label.value, deskripsi: el.deskripsi.value, fitur: el.fitur.value, urutan: el.urutan.value, aktif: el.aktif.checked, terlaris: el.terlaris.checked,
        preorder: el.preorder.checked, po_estimasi: el.po_estimasi.value, po_kuota: el.po_kuota.value } });
      busy(btn, false);
      if (!r.success) { $('#pErr').textContent = r.message; $('#pErr').hidden = false; return; }
      toast(r.message); PRODUK = r.data.items; closeSheet(); renderProduk();
    });
    const del = $('#delP');
    if (del) del.addEventListener('click', async () => {
      if (!confirmInline(del, 'Produk akan dihapus (atau dinonaktifkan bila pernah dipesan).')) return;
      const r = await call('admin.productDelete', { id: p.id }); if (!r.success) return toast(r.message);
      toast(r.message); PRODUK = r.data.items; closeSheet(); renderProduk();
    });
  }

  /* =========================================================
     ONGKIR
     ========================================================= */
  let ZONA = [];
  PAGES.ongkir = async () => { const r = await call('admin.zones', {}); if (!r.success) return fail(r); ZONA = r.data.items; renderZona(); };
  function renderZona() {
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Ongkos kirim</h1><p>Ongkir = tarif per kg × berat pesanan (dibulatkan ke atas, minimal 1 kg).</p></div>
        <div class="ph__act"><button class="btn btn--primary" id="addZ">+ Tambah wilayah</button></div></div>
      <div class="tbl-wrap"><table><thead><tr><th>Wilayah</th><th class="r">Tarif / kg</th><th>Estimasi</th><th>Status</th>${TH_ACT}</tr></thead><tbody>
        ${ZONA.map(z => `<tr class="click" data-zid="${esc(z.id)}" tabindex="0"><td><b>${esc(z.nama)}</b></td><td class="r num">${z.tarif_per_kg ? rp(z.tarif_per_kg) : 'Gratis'}</td><td>${esc(z.estimasi)}</td><td>${z.aktif ? chip('TAMPIL', 'Aktif') : chip('DISEMBUNYIKAN', 'Nonaktif')}</td>${rowActs(z.nama)}</tr>`).join('')}
      </tbody></table></div>
      <p class="muted" style="margin-top:12px;font-size:.84rem">Contoh: pesanan 1,25 kg ke wilayah bertarif Rp 18.000/kg → 2 kg × Rp 18.000 = Rp 36.000.</p>`;
    $('#addZ').addEventListener('click', () => editZona({ aktif: true, urutan: ZONA.length + 1 }));
    bindRows('tr[data-zid]', tr => tr.dataset.zid, id => editZona(ZONA.find(z => z.id === id)), async id => {
      const z = ZONA.find(x => x.id === id);
      if (!await confirmDel(`Hapus wilayah ${z.nama}?`, 'Wilayah ini tidak bisa dipilih lagi saat checkout. Pesanan lama tidak terpengaruh.')) return;
      const r = await call('admin.zoneDelete', { id }); toast(r.message); if (r.success) { ZONA = r.data.items; renderZona(); }
    });
  }
  function editZona(z) {
    openSheet(z.id ? 'Ubah wilayah' : 'Wilayah baru', `<form class="form" id="zf">
      <label class="fld"><span>Nama wilayah</span><input name="nama" required value="${esc(z.nama || '')}" placeholder="Mis. Kalimantan Timur"></label>
      <div class="row2"><label class="fld"><span>Tarif per kg (Rp)</span><input name="tarif" type="number" min="0" step="500" value="${z.tarif_per_kg ?? ''}"></label>
      <label class="fld"><span>Estimasi</span><input name="estimasi" value="${esc(z.estimasi || '')}" placeholder="2–3 hari"></label></div>
      <div class="row2"><label class="fld"><span>Urutan</span><input name="urutan" type="number" value="${z.urutan || 1}"></label><label class="check"><input type="checkbox" name="aktif"${z.aktif ? ' checked' : ''}> Aktif</label></div>
      <p class="err" id="zErr" hidden></p>
      <div class="acts"><button class="btn btn--primary" type="submit">Simpan</button>${z.id ? '<button class="btn btn--bad" type="button" id="delZ">Hapus</button>' : ''}</div></form>`);
    const f = $('#zf');
    f.addEventListener('submit', async e => {
      e.preventDefault(); const el = f.elements;
      const r = await call('admin.zoneSave', { zona: { id: z.id, nama: el.nama.value, tarif_per_kg: el.tarif.value, estimasi: el.estimasi.value, urutan: el.urutan.value, aktif: el.aktif.checked } });
      if (!r.success) { $('#zErr').textContent = r.message; $('#zErr').hidden = false; return; }
      toast(r.message); ZONA = r.data.items; closeSheet(); renderZona();
    });
    const del = $('#delZ');
    if (del) del.addEventListener('click', async () => {
      if (!confirmInline(del, 'Wilayah akan dihapus.')) return;
      const r = await call('admin.zoneDelete', { id: z.id }); if (!r.success) return toast(r.message);
      toast(r.message); ZONA = r.data.items; closeSheet(); renderZona();
    });
  }

  /* =========================================================
     ULASAN
     ========================================================= */
  let rvFilter = 'MENUNGGU';
  PAGES.ulasan = async () => { const r = await call('admin.reviews', {}); if (!r.success) return fail(r); renderUlasan(r.data.items); };
  function renderUlasan(items) {
    const n = s => items.filter(i => i.status === s).length;
    $('#nbUlasan').hidden = !n('MENUNGGU'); $('#nbUlasan').textContent = n('MENUNGGU');
    const list = items.filter(i => !rvFilter || i.status === rvFilter);
    const st = k => '★'.repeat(k) + `<i>${'★'.repeat(5 - k)}</i>`;
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Ulasan pelanggan</h1><p>Ulasan baru masuk sebagai “Menunggu” dan baru tampil di website setelah Anda setujui.</p></div></div>
      <div class="filters">${[['MENUNGGU', 'Menunggu'], ['TAMPIL', 'Tampil'], ['DISEMBUNYIKAN', 'Disembunyikan'], ['', 'Semua']].map(([k, l]) => `<button class="fchip${rvFilter === k ? ' is-on' : ''}" data-rf="${k}">${l}${k ? ` (${n(k)})` : ''}</button>`).join('')}</div>
      <div class="grid">${list.length ? list.map(r => `
        <div class="card rv" data-rid="${esc(r.id)}">
          <div class="rv__top"><div><b>${esc(r.nama)}</b> <span class="muted">${esc(r.kota)}</span> ${r.terverifikasi ? '<span class="ver">✓ Pembeli terverifikasi</span>' : ''}<span class="sub">${tgl(r.waktu)}${r.kode ? ' · ' + esc(r.kode) : ''}</span></div>
            <div class="rv__meta"><span class="stars">${st(r.rating)}</span> ${chip(r.status)}<div class="ract"><button type="button" class="ibtn" data-act="edit" aria-label="Edit ulasan ${esc(r.nama)}" title="Edit">${IC.edit}</button><button type="button" class="ibtn ibtn--del" data-act="del" aria-label="Hapus ulasan ${esc(r.nama)}" title="Hapus">${IC.del}</button></div></div></div>
          <p>${esc(r.pesan)}</p>
          <label class="fld"><span>Balasan toko (opsional, tampil di bawah ulasan)</span><textarea rows="2" data-reply>${esc(r.balasan)}</textarea></label>
          <div class="acts">
            ${r.status !== 'TAMPIL' ? '<button class="btn btn--ok btn--sm" data-rs="TAMPIL">Setujui & tampilkan</button>' : '<button class="btn btn--ghost btn--sm" data-rs="TAMPIL">Simpan balasan</button>'}
            ${r.status !== 'DISEMBUNYIKAN' ? '<button class="btn btn--ghost btn--sm" data-rs="DISEMBUNYIKAN">Sembunyikan</button>' : ''}</div>
        </div>`).join('') : '<div class="card empty">Tidak ada ulasan di kategori ini.</div>'}</div>`;
    $$('[data-rf]').forEach(b => b.addEventListener('click', () => { rvFilter = b.dataset.rf; renderUlasan(items); }));
    $$('[data-rid]').forEach(card => {
      const id = card.dataset.rid;
      $$('[data-rs]', card).forEach(b => b.addEventListener('click', async () => {
        busy(b, true);
        const r = await call('admin.reviewUpdate', { id, status: b.dataset.rs, balasan: $('[data-reply]', card).value });
        if (!r.success) { busy(b, false); return toast(r.message); }
        toast(b.dataset.rs === 'TAMPIL' ? 'Ulasan tampil di website.' : 'Ulasan disembunyikan.'); renderUlasan(r.data.items);
      }));
      const rv = items.find(x => x.id === id);
      $('[data-act="edit"]', card).addEventListener('click', () => editUlasan(rv));
      $('[data-act="del"]', card).addEventListener('click', async () => {
        if (!await confirmDel(`Hapus ulasan dari ${rv.nama}?`, 'Ulasan dihapus permanen dan tidak tampil lagi di website.')) return;
        const r = await call('admin.reviewDelete', { id }); if (r.success) { toast('Ulasan dihapus.'); renderUlasan(r.data.items); } else toast(r.message);
      });
    });
  }
  function editUlasan(rv) {
    openSheet('Ubah ulasan', `<form class="form" id="uf">
      <div class="row2"><label class="fld"><span>Nama</span><input name="nama" required maxlength="60" value="${esc(rv.nama)}"></label>
        <label class="fld"><span>Kota</span><input name="kota" maxlength="60" value="${esc(rv.kota || '')}"></label></div>
      <label class="fld"><span>Rating</span><select name="rating">${[5, 4, 3, 2, 1].map(n => `<option value="${n}"${rv.rating === n ? ' selected' : ''}>${'★'.repeat(n)} (${n})</option>`).join('')}</select></label>
      <label class="fld"><span>Isi ulasan</span><textarea name="pesan" rows="4" maxlength="1000" required>${esc(rv.pesan)}</textarea></label>
      <label class="fld"><span>Balasan toko</span><textarea name="balasan" rows="3" maxlength="600">${esc(rv.balasan || '')}</textarea></label>
      <p class="err" id="uErr" hidden></p>
      <div class="acts"><button class="btn btn--primary" type="submit">Simpan</button></div></form>`);
    $('#uf').addEventListener('submit', async e => {
      e.preventDefault(); const el = e.target.elements, btn = $('button[type=submit]', e.target); busy(btn, true);
      const r = await call('admin.reviewUpdate', { id: rv.id, nama: el.nama.value, kota: el.kota.value, rating: el.rating.value, pesan: el.pesan.value, balasan: el.balasan.value });
      busy(btn, false);
      if (!r.success) { $('#uErr').textContent = r.message; $('#uErr').hidden = false; return; }
      toast('Ulasan disimpan.'); closeSheet(); renderUlasan(r.data.items);
    });
  }

  /* =========================================================
     LAPORAN
     ========================================================= */
  let rep = { mode: 'harian' };
  PAGES.laporan = async () => {
    const now = new Date(); rep.tahun = rep.tahun || now.getFullYear(); rep.bulan = rep.bulan || now.getMonth() + 1;
    const r = await call('admin.report', rep); if (!r.success) return fail(r);
    const d = r.data, harian = d.mode === 'harian';
    const years = []; for (let y = now.getFullYear(); y >= now.getFullYear() - 4; y--) years.push(y);
    const lab = row => harian ? row.label.slice(8, 10) : BULAN[+row.label.slice(5, 7) - 1];
    const labLong = row => harian ? `${+row.label.slice(8, 10)} ${BULAN_P[d.bulan - 1]}` : `${BULAN_P[+row.label.slice(5, 7) - 1]} ${d.tahun}`;
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Laporan penjualan</h1><p>Berdasarkan pesanan yang sudah lunas. Omzet = harga produk (tanpa ongkir).</p></div>
        <div class="ph__act">
          <div class="filters" style="margin:0"><button class="fchip${harian ? ' is-on' : ''}" data-m="harian">Harian</button><button class="fchip${!harian ? ' is-on' : ''}" data-m="bulanan">Bulanan</button></div>
          ${harian ? `<select id="rb" style="width:auto">${BULAN_P.map((b, i) => `<option value="${i + 1}"${i + 1 === d.bulan ? ' selected' : ''}>${b}</option>`).join('')}</select>` : ''}
          <select id="ry" style="width:auto">${years.map(y => `<option${y === d.tahun ? ' selected' : ''}>${y}</option>`).join('')}</select>
          <button class="btn btn--ghost" id="csv">Unduh CSV</button></div></div>
      <div class="kpis">
        <div class="kpi"><small>Omzet produk</small><b>${rp(d.total.omzet)}</b></div>
        <div class="kpi"><small>Pesanan lunas</small><b>${d.total.pesanan}</b></div>
        <div class="kpi"><small>Kemasan terjual</small><b>${d.total.item}</b></div>
        <div class="kpi"><small>Total diterima (incl. ongkir)</small><b>${rp(d.total.total)}</b></div>
      </div>
      <div class="card" style="margin-bottom:16px"><h3>Omzet ${harian ? 'harian · ' + BULAN_P[d.bulan - 1] + ' ' + d.tahun : 'bulanan · ' + d.tahun}</h3>
        ${bars(d.rows.map(x => ({ v: x.omzet, row: x })), x => lab(x.row), x => `<b>${rp(x.v)}</b>${labLong(x.row)} · ${x.row.pesanan} pesanan`)}</div>
      <div class="cols">
        <div class="tbl-wrap"><table><thead><tr><th>${harian ? 'Tanggal' : 'Bulan'}</th><th class="r">Pesanan</th><th class="r">Kemasan</th><th class="r">Omzet</th><th class="r">Ongkir</th></tr></thead><tbody>
          ${d.rows.filter(x => x.pesanan || !harian).map(x => `<tr><td>${labLong(x)}</td><td class="r num">${x.pesanan}</td><td class="r num">${x.item}</td><td class="r num">${rp(x.omzet)}</td><td class="r num">${rp(x.ongkir)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Belum ada penjualan lunas di periode ini.</td></tr>'}
          </tbody><tfoot><tr><td>Total</td><td class="r num">${d.total.pesanan}</td><td class="r num">${d.total.item}</td><td class="r num">${rp(d.total.omzet)}</td><td class="r num">${rp(d.total.ongkir)}</td></tr></tfoot></table></div>
        <div class="card"><h3>Per produk</h3>${d.perProduk.length ? `<div class="items">${d.perProduk.map(p => `<div><span>${esc(p.produk)} <span class="muted">× ${p.qty}</span></span><b class="num">${rp(p.omzet)}</b></div>`).join('')}</div>` : '<p class="muted">Belum ada data.</p>'}</div>
      </div>`;
    $$('[data-m]').forEach(b => b.addEventListener('click', () => { rep.mode = b.dataset.m; go('laporan'); }));
    const rb = $('#rb'); if (rb) rb.addEventListener('change', () => { rep.bulan = +rb.value; go('laporan'); });
    $('#ry').addEventListener('change', e => { rep.tahun = +e.target.value; go('laporan'); });
    $('#csv').addEventListener('click', () => {
      const rows = [['periode', 'pesanan', 'kemasan', 'omzet', 'ongkir', 'total']].concat(d.rows.map(x => [x.label, x.pesanan, x.item, x.omzet, x.ongkir, x.total]));
      const blob = new Blob(['\ufeff' + rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `laporan-${d.mode}-${d.tahun}${harian ? '-' + String(d.bulan).padStart(2, '0') : ''}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
    });
  };

  /* =========================================================
     PENGATURAN
     ========================================================= */
  const SET_UI = {
    nama_toko: ['Nama toko', 'input'], wa_toko: ['Nomor WhatsApp toko', 'input'], alamat_toko: ['Alamat toko', 'input'],
    rekening: ['Rekening tujuan transfer', 'textarea'], batas_bayar_jam: ['Batas waktu pembayaran (jam)', 'number'], kode_unik: ['Kode unik pembayaran', 'yn'],
    stok_menipis: ['Peringatan stok menipis', 'number'], url_situs: ['Alamat website', 'input'],
    tpl_konfirmasi: ['Templat WA — info pembayaran', 'textarea'], tpl_lunas: ['Templat WA — pembayaran diterima', 'textarea'],
    tpl_dikirim: ['Templat WA — pesanan dikirim', 'textarea'], tpl_kedaluwarsa: ['Templat WA — kedaluwarsa', 'textarea']
  };
  PAGES.pengaturan = async () => {
    const r = await call('admin.settings', {}); if (!r.success) return fail(r);
    const field = it => {
      const [label, type] = SET_UI[it.key] || [it.key, 'input'];
      const ctl = type === 'textarea' ? `<textarea name="${it.key}" rows="${it.key.indexOf('tpl_') === 0 ? 5 : 3}">${esc(it.value)}</textarea>`
        : type === 'yn' ? `<select name="${it.key}"><option value="YA"${it.value === 'YA' ? ' selected' : ''}>Aktif</option><option value="TIDAK"${it.value !== 'YA' ? ' selected' : ''}>Nonaktif</option></select>`
        : `<input name="${it.key}" type="${type === 'number' ? 'number' : 'text'}" value="${esc(it.value)}">`;
      return `<label class="fld"><span>${label}</span>${ctl}<small>${esc(it.keterangan)}</small></label>`;
    };
    const items = r.data.items, toko = items.filter(i => i.key.indexOf('tpl_') !== 0), tpl = items.filter(i => i.key.indexOf('tpl_') === 0);
    $('#page').innerHTML = `
      <div class="ph"><div><h1>Pengaturan</h1><p>Data toko, rekening, dan templat pesan WhatsApp.</p></div></div>
      <form class="grid" id="sf">
        <div class="card form"><h3>Toko & pembayaran</h3>${toko.map(field).join('')}</div>
        <div class="card form"><h3>Templat pesan WhatsApp</h3><p class="muted" style="font-size:.84rem;margin-top:-8px">Kata dalam kurung kurawal diganti otomatis: {nama} {kode} {items} {total} {batas} {rekening} {link} {kurir} {resi} {toko} {po} <span style="opacity:.75">({po} = keterangan Pre-Order &amp; estimasinya, kosong bila bukan PO)</span></p>${tpl.map(field).join('')}</div>
        <div><button class="btn btn--primary" type="submit">Simpan pengaturan</button></div>
      </form>
      <div class="card form" style="margin-top:16px;max-width:520px"><h3>Ganti kata sandi admin</h3>
        <form class="form" id="pwf"><label class="fld"><span>Sandi lama</span><input type="password" name="lama" autocomplete="current-password" required></label>
        <label class="fld"><span>Sandi baru</span><input type="password" name="baru" autocomplete="new-password" required><small>Minimal 10 karakter, berisi huruf dan angka.</small></label>
        <p class="err" id="pwErr" hidden></p><div><button class="btn btn--ghost" type="submit">Ganti sandi</button></div></form></div>`;
    $('#sf').addEventListener('submit', async e => {
      e.preventDefault(); const btn = $('button[type=submit]', e.target), obj = {};
      $$('[name]', e.target).forEach(el => (obj[el.name] = el.value));
      busy(btn, true); const r2 = await call('admin.settingsSave', { pengaturan: obj }); busy(btn, false);
      toast(r2.success ? 'Pengaturan disimpan.' : r2.message);
    });
    $('#pwf').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target.elements, err = $('#pwErr');
      const r2 = await call('admin.changePassword', { lama: f.lama.value, baru: f.baru.value });
      if (!r2.success) { err.textContent = r2.message; err.hidden = false; return; }
      saveToken(''); showLogin('Sandi diganti. Silakan masuk dengan sandi baru.');
    });
  };

  /* ---------------- mulai ---------------- */
  if (token) startApp(); else showLogin();
})();
