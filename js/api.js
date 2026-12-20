/* =========================================================
   API — penghubung website ↔ backend
   • GAS_URL terisi  → kirim ke Google Apps Script (fetch POST)
   • GAS_URL kosong  → MODE DEMO: logika toko yang sama (core.js)
                       berjalan di browser, data di localStorage.
   ========================================================= */
var API = (function () {
  'use strict';
  var URL = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || '';
  var DEMO = !URL || /GANTI|XXXX/.test(URL);

  /* ---------- Database memori (localStorage) untuk demo ---------- */
  var STORE_KEY = 'amplang-demo-db-v3';
  function MemDB(initial) {
    var data = initial;
    function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) {} }
    return {
      raw: function () { return data; },
      all: function (n) { return (data[n] || []).map(function (r) { return Object.assign({}, r); }); },
      insert: function (n, o) { (data[n] = data[n] || []).push(Object.assign({}, o)); save(); },
      update: function (n, k, v, patch) {
        var r = (data[n] || []).filter(function (x) { return String(x[k]) === String(v); })[0];
        if (!r) return false; Object.assign(r, patch); save(); return true;
      },
      remove: function (n, k, v) { data[n] = (data[n] || []).filter(function (x) { return String(x[k]) !== String(v); }); save(); return true; }
    };
  }
  function seedDB() {
    var d = {};
    Object.keys(Core.SCHEMA).forEach(function (n) { d[n] = (Core.SEED[n] || []).map(function (r) { return Object.assign({}, r); }); });
    return d;
  }
  function loadDB() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { d = null; }
    return MemDB(d || seedDB());
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(d, f) {
    return f.replace(/yyyy|yy|MM|dd|HH|mm|ss/g, function (t) {
      return { yyyy: d.getFullYear(), yy: String(d.getFullYear()).slice(2), MM: pad(d.getMonth() + 1), dd: pad(d.getDate()), HH: pad(d.getHours()), mm: pad(d.getMinutes()), ss: pad(d.getSeconds()) }[t];
    });
  }
  var memCache = {};
  var DemoEnv = {
    now: function () { return new Date(); },
    fmt: fmtDate,
    uid: function (n) { var c = 'abcdefghjkmnpqrstuvwxyz23456789', s = ''; while (s.length < n) s += c[Math.floor(Math.random() * c.length)]; return s; },
    rand: Math.random,
    lock: function (fn) { return fn(); },
    cacheGet: function (k) { var v = memCache[k]; return v && v.exp > Date.now() ? v.val : null; },
    cachePut: function (k, v, s) { memCache[k] = { val: v, exp: Date.now() + s * 1000 }; },
    cacheDel: function (k) { delete memCache[k]; },
    saveFile: function (name, type, b64) {
      // demo: simpan pratinjau kecil saja (bukti asli tersimpan di Google Drive saat backend aktif)
      return b64.length < 250000 ? 'data:' + type + ';base64,' + b64 : 'demo://' + name;
    },
    login: function (pw) { if (pw !== 'demo1234') { var e = new Error('Kata sandi salah. (Mode demo: demo1234)'); e.userFacing = true; throw e; } return 'demo-token'; },
    verify: function (t) { return t === 'demo-token'; },
    changePassword: function () { var e = new Error('Ganti sandi hanya tersedia saat backend aktif.'); e.userFacing = true; throw e; }
  };
  var db = DEMO ? loadDB() : null;

  async function call(action, data, token) {
    if (DEMO) {
      await new Promise(function (r) { setTimeout(r, 180); });   // terasa seperti jaringan
      return JSON.parse(JSON.stringify(Core.handle(action, data || {}, token || '', db, DemoEnv)));
    }
    try {
      var res = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // wajib: hindari CORS preflight
        body: JSON.stringify({ action: action, data: data || {}, token: token || '' })
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda.', code: 'NETWORK' };
    }
  }

  return {
    call: call,
    demo: DEMO,
    resetDemo: function () { try { localStorage.removeItem(STORE_KEY); } catch (e) {} db = loadDB(); },
    _MemDB: MemDB, _seedDB: seedDB, _DemoEnv: DemoEnv
  };
})();
