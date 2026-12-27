/**
 * app.js — titik masuk aplikasi.
 * Strategi kecepatan (GAS Instant UX PRO):
 *  • SWR: tampilkan data tersimpan di localStorage SEKETIKA, lalu cek versi ke server di latar belakang.
 *  • Pengambilan data dimulai di <head> index.html (paralel dengan unduhan CSS/JS).
 *  • Server membalas {changed:false} kecil bila data belum berubah.
 *  • Modul admin dimuat malas hanya saat dibutuhkan.
 */
'use strict';
const CACHE_KEY = 'sdn1:v1:pub';
const readCache = () => { try { const j = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); return j && j.v && j.settings && j.profil ? j : null; } catch (e) { return null; } };
const writeCache = b => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(b)); } catch (e) { /* kuota penuh: abaikan */ } };

function hideLoader() { const l = $('#boot-loader'); if (!l) return; l.classList.add('done'); setTimeout(() => { const x = $('#boot-loader'); x && x.remove(); }, 400); }

function showMessage(title, html) {
  hideLoader(); $('#public-shell').hidden = false;
  $('#public-main').innerHTML = `<div class="card card-lg card-pad setup-note"><h1 style="font-size:28px;margin-bottom:12px">${title}</h1>${html}</div>`;
}
function renderSetup() {
  showMessage('Frontend belum dikonfigurasi', `<p style="margin-bottom:12px">Buka berkas <b>js/config.js</b>, ganti nilai <b>GAS_URL</b> dengan alamat Web App Apps Script Anda (berakhiran <code>/exec</code>), lalu simpan dan unggah ulang ke GitHub.</p><pre>window.APP_CONFIG = {\n  GAS_URL: 'https://script.google.com/macros/s/XXXX/exec'\n};</pre>`);
}
function renderRetry(msg) {
  showMessage('Data belum dapat dimuat', `<p style="margin-bottom:16px">${esc(msg)}</p><button type="button" class="btn btn-primary" data-act="retry-boot">${icon('refresh-cw', 'i-16')} Coba Lagi</button>`);
}
ACT['retry-boot'] = () => location.reload();

function startPublic(bundle) {
  S.pub = bundle;
  applyTheme(S.pub.settings);
  renderPublicChrome();
  go('home', {}, { replace: true, silent: true, noScroll: true });
  hideLoader();
}
/** Terapkan data baru dari server (hanya untuk pengunjung; sesi admin memakai data admin). */
function applyBundle(b) {
  writeCache(b);
  if (S.token && S.admin) return;
  S.pub = b; applyTheme(b.settings); renderPublicChrome();
  bump('guru', 'prestasi', 'berita', 'profil', 'settings'); rerender();
}
/** Pakai fetch yang sudah dimulai di <head> bila ada; jika tidak, panggil API sekarang. */
async function fetchPublic(v) {
  const early = window.__PUB__; window.__PUB__ = null;
  if (early) { try { const r = await early; if (r && r.success) return r; } catch (e) { /* lanjut ke api() */ } }
  return api('getPublicUpdate', v);
}
function checkUpdate() {
  if (document.hidden || S.token || !S.pub || !S.pub.v) return;
  S.lastCheck = Date.now();
  api('getPublicUpdate', S.pub.v).then(r => { if (r.success && r.data.changed) applyBundle(r.data.bundle); }).catch(() => { });
}
function restoreSession() {
  if (!S.token) return;
  const t = S.token;
  loadAdmin().then(() => api('adminSync', t)).then(r => {
    if (r.success) { S.user = r.data.user; S.admin = r.data.admin; afterAdminLoad(); renderPublicChrome(); }
    else { S.token = null; try { sessionStorage.removeItem('sdn1_token'); } catch (e) { } renderPublicChrome(); }
  }).catch(() => { });
}

async function init() {
  if (!gasConfigured()) { renderSetup(); return; }
  try { S.token = sessionStorage.getItem('sdn1_token'); } catch (e) { }
  const cached = readCache();
  if (cached) {                       // ① tampil seketika dari cache
    startPublic(cached); restoreSession();
    fetchPublic(cached.v).then(r => { if (r.success && r.data.changed) applyBundle(r.data.bundle); }).catch(() => { });   // ② segarkan senyap
  } else {                            // kunjungan pertama: tunggu data dari server
    try {
      const r = await fetchPublic(0);
      if (!r.success || !r.data || !r.data.bundle) throw new Error(r.message || 'Server tidak mengirim data.');
      writeCache(r.data.bundle); startPublic(r.data.bundle); restoreSession();
    } catch (e) { renderRetry(e.message); return; }
  }
  setInterval(checkUpdate, 3 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.lastCheck > 60000) checkUpdate(); });
  window.addEventListener('offline', () => toast('Anda sedang offline. Data terakhir tetap ditampilkan.', 'warning', 5000));
  window.addEventListener('online', () => { toast('Kembali online.', 'success', 2500); checkUpdate(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
