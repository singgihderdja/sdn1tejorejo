/**
 * ============================================================
 * SD N 1 Tejorejo — Frontend (js/core.js)
 * Prinsip GAS Instant UX:
 *  1) SPA murni: semua navigasi client-side (0 ms), tanpa ?page= / redirect.
 *  2) Data publik di-cache di localStorage (SWR) → render pertama instan pada kunjungan berikutnya.
 *  3) Optimistic UI: aksi admin langsung tampil, sinkron server di latar belakang.
 *  4) Antrean sinkronisasi berurutan + rollback otomatis bila server menolak.
 * ============================================================
 */
'use strict';

// ════════════════════════════════════════════════════════
// BAGIAN 1: UTILITAS DASAR
// ════════════════════════════════════════════════════════
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ICONS['image'] || ''}</svg>`;
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => { const n = Number(v); return isNaN(n) ? 0 : n; };
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const MON3 = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
const fmtDate = iso => { const p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? `${+p[2]} ${MONTHS[+p[1] - 1] || ''} ${p[0]}` : ''; };
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const uuid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const plural = (n, s) => `${n} ${s}`;

/** Perkecil gambar Drive (lh3) untuk thumbnail: ...=w1280 → ...=w600 */
const sized = (url, w) => url && /googleusercontent\.com\/d\//.test(url) ? url.replace(/=[ws]\d+$/, '=w' + w) : url;

/** Blok gambar dengan ukuran tetap (tanpa CLS) + placeholder bila kosong. */
function media(url, { ph = 'image', alt = '', w = 640, cls = '', style = '' } = {}) {
  const inner = url
    ? `<img src="${esc(sized(url, w))}" alt="${esc(alt)}" loading="lazy" decoding="async">`
    : `<div class="ph" aria-hidden="true">${icon(ph)}</div>`;
  return `<div class="media ${cls}" style="${style}">${inner}</div>`;
}
function avatar(url, size = 80, alt = '') {
  const inner = url
    ? `<img src="${esc(sized(url, size * 2))}" alt="${esc(alt)}" loading="lazy" decoding="async">`
    : `<div class="ph" aria-hidden="true">${icon('user')}</div>`;
  return `<span class="avatar" style="width:${size}px;height:${size}px">${inner}</span>`;
}

/** Pembersih HTML (daftar putih) untuk isi berita — pertahanan XSS di sisi klien. */
function cleanHtml(html) {
  const allowed = { P: 1, BR: 1, STRONG: 1, B: 1, EM: 1, I: 1, U: 1, UL: 1, OL: 1, LI: 1, H2: 1, H3: 1, BLOCKQUOTE: 1, A: 1 };
  const doc = new DOMParser().parseFromString('<body>' + String(html || '') + '</body>', 'text/html');
  const walk = node => {
    Array.from(node.childNodes).forEach(ch => {
      if (ch.nodeType === 3) return;
      if (ch.nodeType !== 1) { ch.remove(); return; }
      if (!allowed[ch.tagName]) {
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH)$/.test(ch.tagName)) { ch.remove(); return; }
        walk(ch);
        while (ch.firstChild) node.insertBefore(ch.firstChild, ch);
        ch.remove();
        return;
      }
      const href = ch.tagName === 'A' ? ch.getAttribute('href') : null;
      Array.from(ch.attributes).forEach(a => ch.removeAttribute(a.name));
      if (ch.tagName === 'A') {
        if (href && /^https?:\/\//i.test(href)) { ch.setAttribute('href', href); ch.setAttribute('target', '_blank'); ch.setAttribute('rel', 'noopener noreferrer'); }
      }
      walk(ch);
    });
  };
  walk(doc.body);
  return doc.body.innerHTML;
}
const textOf = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };

// ════════════════════════════════════════════════════════
// BAGIAN 2: STATE APLIKASI
// ════════════════════════════════════════════════════════
const S = {
  pub: null,            // data publik (dari server, atau turunan dari data admin)
  admin: null,          // data admin lengkap (setelah login)
  token: null,          // token sesi — disimpan di memori runtime (bukan di URL)
  user: null,
  route: { page: null, params: {} },
  hist: [],
  rev: { guru: 0, prestasi: 0, berita: 0, profil: 0, settings: 0, pengguna: 0 },
  rendered: {},
  f: {                  // state filter (dipertahankan antar-navigasi)
    prestasi: { tahun: '', tingkat: '', bidang: '', page: 1 },
    berita: { q: '', kat: '', page: 1 },
    aGuru: { q: '', kel: '', st: '' }, aPrestasi: { q: '', tingkat: '', bidang: '' },
    aBerita: { q: '', kat: '', tab: 'Semua' }, aProfilTab: 'identitas'
  },
  pending: 0, syncState: 'ok', queue: Promise.resolve(),
  lastCheck: Date.now()
};
const bump = (...names) => names.forEach(n => { S.rev[n] = (S.rev[n] || 0) + 1; });
const isAdmin = () => S.user && S.user.Peran === 'admin';

// ════════════════════════════════════════════════════════
// BAGIAN 3: ANTREAN SINKRONISASI (klien API ada di api.js)
// ════════════════════════════════════════════════════════
/** Antrean berurutan agar urutan tulis ke server sama dengan urutan aksi pengguna. */
function enqueue(task) {
  const run = S.queue.then(task, task);
  S.queue = run.catch(() => { });
  return run;
}

function setSync(state) {
  S.syncState = state;
  const el = $('#sync-chip');
  if (el) el.outerHTML = syncChip();
}
function syncChip() {
  const map = {
    ok: ['ok', 'circle-check', 'Tersimpan'],
    busy: ['busy', 'refresh-cw', 'Menyimpan…'],
    bad: ['bad', 'triangle-alert', 'Gagal menyimpan']
  };
  const m = map[S.pending > 0 ? 'busy' : S.syncState] || map.ok;
  return `<span id="sync-chip" class="sync ${m[0]}" role="status">${icon(m[1], 'i-14' + (m[0] === 'busy' ? ' spin' : ''))}<span>${m[2]}</span></span>`;
}

/**
 * Optimistic UI: apply() mengubah tampilan seketika, request() berjalan di latar belakang,
 * rollback() dipanggil otomatis bila server menolak.
 */
function optimistic({ apply, rollback, request, onSuccess, okMessage }) {
  apply && apply();
  S.pending++; setSync('busy');
  return enqueue(async () => {
    try {
      const r = await request();
      if (!r || !r.success) {
        const err = new Error((r && r.message) || 'Gagal menyimpan.'); err.code = r && r.code; throw err;
      }
      S.pending--;
      onSuccess && onSuccess(r);
      setSync('ok');
      if (okMessage) toast(okMessage, 'success', 2600);
      return r;
    } catch (e) {
      S.pending--;
      rollback && rollback();
      setSync('bad');
      if (e.code === 'SESSION_EXPIRED') { sessionExpired(); } else { toast(e.message || 'Gagal menyimpan.', 'error', 6000); }
      return null;
    }
  });
}

function sessionExpired() {
  S.token = null; S.user = null; S.admin = null;
  try { sessionStorage.removeItem('sdn1_token'); } catch (e) { }
  derivePublicFromServer();
  toast('Sesi berakhir, silakan masuk kembali.', 'warning', 6000);
  go('a-login', {}, { replace: true });
}

// ════════════════════════════════════════════════════════
// BAGIAN 4: TEMA (token warna) + MODE GELAP
// ════════════════════════════════════════════════════════
const COLOR_DEFAULTS = {
  colorPrimary: '#7A1220', colorPrimaryDark: '#5A0D18', colorAccent: '#D4A017', colorBackground: '#FFFFFF',
  colorSurface: '#F8F5F4', colorText: '#1F1A1A', colorHeader: '#FFFFFF', colorFooter: '#5A0D18', colorButton: '#7A1220', colorCard: '#FFFFFF'
};
const isHex = v => /^#[0-9A-Fa-f]{6}$/.test(String(v || ''));
function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const onColor = hex => contrast(hex, '#FFFFFF') >= contrast(hex, '#1F1A1A') ? '#FFFFFF' : '#1F1A1A';
function themeVars(s) {
  const g = k => isHex(s[k]) ? s[k] : COLOR_DEFAULTS[k];
  return `--primary:${g('colorPrimary')};--primary-dark:${g('colorPrimaryDark')};--accent:${g('colorAccent')};--bg:${g('colorBackground')};--surface:${g('colorSurface')};--text:${g('colorText')};--header:${g('colorHeader')};--footer:${g('colorFooter')};--btn:${g('colorButton')};--card:${g('colorCard')};` +
    `--on-primary:${onColor(g('colorPrimary'))};--on-primary-dark:${onColor(g('colorPrimaryDark'))};--on-accent:${onColor(g('colorAccent'))};--on-header:${onColor(g('colorHeader'))};--on-footer:${onColor(g('colorFooter'))};--on-btn:${onColor(g('colorButton'))};`;
}
function applyTheme(settings) {
  const css = ':root{' + themeVars(settings) + '}';
  $('#theme-vars').textContent = css;
  try { localStorage.setItem('sdn1:v1:themecss', css); } catch (e) { }
  const name = settings.appName || 'SD N 1 Tejorejo';
  document.title = name;
  const fav = settings.logo64 || settings.logoUrl;
  if (fav) { const l = $('#favicon'); if (l) l.href = fav; }
}
function toggleTheme() {
  const dark = document.documentElement.getAttribute('data-theme') !== 'dark';
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  try { localStorage.setItem('sdn1_theme', dark ? 'dark' : 'light'); } catch (e) { }
  $$('[data-act="toggle-theme"]').forEach(b => { b.innerHTML = icon(dark ? 'sun' : 'moon'); });
}
const themeBtn = (cls = '') => `<button type="button" class="btn-icon ${cls}" data-act="toggle-theme" aria-label="Ganti mode terang atau gelap">${icon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon')}</button>`;

// ════════════════════════════════════════════════════════
// BAGIAN 5: TOAST, MODAL, TOOLTIP
// ════════════════════════════════════════════════════════
function toast(msg, type = 'info', ms = 4000) {
  const root = $('#toast-root');
  const icons = { success: 'circle-check', error: 'circle-alert', warning: 'triangle-alert', info: 'info' };
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `${icon(icons[type] || 'info')}<div style="flex:1">${esc(msg)}</div><button type="button" class="btn-icon sm" aria-label="Tutup notifikasi" style="margin:-6px -6px -6px 0">${icon('x', 'i-16')}</button>`;
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
  el.querySelector('button').onclick = close;
  root.appendChild(el);
  while (root.children.length > 4) root.firstChild.remove();
  if (ms) setTimeout(close, ms);
}

/** Menjamin akses form.namaField di semua lingkungan (browser lama / WebView). */
function bindForms(root) {
  $$('form', root).forEach(f => Array.from(f.elements).forEach(el => {
    if (el.name && !(el.name in f)) { try { Object.defineProperty(f, el.name, { value: el, configurable: true }); } catch (e) { } }
  }));
}

let modalStack = [];
function openModal({ title = '', body = '', foot = '', size = '', onOpen, onClose, staticBack = false }) {
  const prev = document.activeElement;
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="btn-icon sm" data-modal-close aria-label="Tutup">${icon('x')}</button></div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
  $('#modal-root').appendChild(back);
  bindForms(back);
  document.body.style.overflow = 'hidden';
  const api_ = {
    el: back, body: $('.modal-body', back),
    close() {
      if (!back.isConnected) return;
      back.remove(); modalStack = modalStack.filter(m => m !== api_);
      if (!modalStack.length) document.body.style.overflow = '';
      onClose && onClose();
      prev && prev.focus && prev.focus({ preventScroll: true });
    }
  };
  back.addEventListener('mousedown', e => { if (e.target === back && !staticBack) api_.close(); });
  back.addEventListener('click', e => { if (e.target.closest('[data-modal-close]')) api_.close(); });
  modalStack.push(api_);
  const first = $('input:not([type=hidden]):not([type=file]),select,textarea,button:not([data-modal-close])', api_.body) || $('[data-modal-close]', back);
  setTimeout(() => first && first.focus({ preventScroll: true }), 30);
  onOpen && onOpen(api_);
  return api_;
}
document.addEventListener('keydown', e => {
  const top = modalStack[modalStack.length - 1];
  if (e.key === 'Escape') { if (top) { top.close(); } else if (!$('#pub-drawer').hidden) closeDrawer(); else closeAdminMenu(); return; }
  if (e.key === 'Tab' && top) { // jebakan fokus dalam modal
    const f = $$('button:not([disabled]),input:not([type=hidden]):not([disabled]),select,textarea,a[href],[tabindex]:not([tabindex="-1"])', top.el).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});
function confirmDialog({ title = 'Konfirmasi', message = '', confirmText = 'Ya, lanjutkan', danger = false }) {
  return new Promise(resolve => {
    let done = false;
    const m = openModal({
      title, size: 'sm', body: `<p>${esc(message)}</p>`,
      foot: `<button type="button" class="btn btn-ghost" data-r="0">Batal</button><button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-r="1">${esc(confirmText)}</button>`,
      onClose: () => { if (!done) { done = true; resolve(false); } }
    });
    m.el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { done = true; resolve(b.dataset.r === '1'); m.close(); } });
  });
}

// Tooltip grafik (hover & fokus keyboard)
(function () {
  const tip = () => $('#tooltip');
  const show = el => {
    const t = tip(); t.textContent = el.getAttribute('data-tip'); t.hidden = false;
    const r = el.getBoundingClientRect(), tr = t.getBoundingClientRect();
    t.style.left = Math.max(8, Math.min(innerWidth - tr.width - 8, r.left + r.width / 2 - tr.width / 2)) + 'px';
    t.style.top = Math.max(8, r.top - tr.height - 8) + 'px';
  };
  const hide = () => { tip().hidden = true; };
  document.addEventListener('pointerover', e => { const el = e.target.closest('[data-tip]'); if (el) show(el); });
  document.addEventListener('pointerout', e => { if (e.target.closest('[data-tip]')) hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); });
  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, { passive: true });
})();

// ════════════════════════════════════════════════════════
// BAGIAN 6: ROUTER SPA (tanpa reload, tanpa ?page=, aman di iframe)
// ════════════════════════════════════════════════════════
// ── Modul admin dimuat malas (lazy): pengunjung umum tidak mengunduh kode admin ──
let adminPromise = null;
function loadAdmin() {
  if (window.__ADMIN_LOADED__) return Promise.resolve();
  if (adminPromise) return adminPromise;
  adminPromise = new Promise((resolve, reject) => {
    const sc = document.createElement('script'), ref = document.querySelector('script[src*="js/core.js"]'), v = ref ? (ref.getAttribute('src').split('?v=')[1] || '') : '';
    sc.src = 'js/admin.js' + (v ? '?v=' + encodeURIComponent(v) : '');
    sc.onload = () => { window.__ADMIN_LOADED__ = true; resolve(); };
    sc.onerror = () => { adminPromise = null; reject(new Error('Gagal memuat modul admin. Periksa koneksi internet lalu coba lagi.')); };
    document.head.appendChild(sc);
  });
  return adminPromise;
}
// Penampung sementara; admin.js menimpanya dengan versi lengkap.
function closeAdminMenu() { }
function updateAdminNav() { }
function renderAdminChrome() { }
const openAdminStub = async () => {
  try { toast('Memuat panel admin…', 'info', 1500); await loadAdmin(); } catch (e) { toast(e.message, 'error'); return; }
  if (ACT['open-admin'] !== openAdminStub) ACT['open-admin']();
};

const PAGES = {};   // diisi oleh bagian publik & admin: {mode, nav, title, deps, render, after}

function setMode(mode) {
  document.body.setAttribute('data-mode', mode);
  $('#public-shell').hidden = mode !== 'public';
  $('#admin-shell').hidden = mode === 'public';
}

function pageHost(def) { return def.mode === 'public' ? $('#public-main') : $('#admin-main'); }

function go(page, params = {}, opts = {}) {
  let def = PAGES[page];
  if (!def && /^a-/.test(page)) {   // halaman admin: muat modul admin.js dulu (hanya sekali)
    loadAdmin().then(() => go(page, params, opts)).catch(e => toast(e.message, 'error'));
    return;
  }
  if (!def) { page = 'home'; def = PAGES.home; }
  if (def.mode === 'admin' && !S.token) { page = 'a-login'; def = PAGES[page]; }
  if (def.role && !(S.user && def.role.indexOf(S.user.Peran) >= 0)) { toast('Anda tidak memiliki akses ke halaman ini.', 'warning'); page = 'a-dashboard'; def = PAGES[page]; }

  if (!opts.replace && !opts.fromPop && S.route.page) S.hist.push({ page: S.route.page, params: S.route.params });
  if (S.hist.length > 40) S.hist.shift();
  S.route = { page, params };

  setMode(def.mode === 'login' ? 'login' : def.mode);
  const host = pageHost(def.mode === 'login' ? { mode: 'admin' } : def);
  const key = 'pg-' + page;
  let el = document.getElementById(key);
  const sig = (def.deps || []).map(d => S.rev[d]).join('.') + '|' + (def.param ? JSON.stringify(params) : '');
  if (!el) { el = document.createElement('section'); el.id = key; el.className = 'page'; host.appendChild(el); }
  if (S.rendered[page] !== sig || def.always) {
    el.innerHTML = def.render(params, el);
    bindForms(el);
    S.rendered[page] = sig;
    def.after && def.after(el, params);
  } else if (def.refresh) { def.refresh(el, params); }

  $$('.page', host).forEach(p => p.classList.toggle('active', p === el));
  document.title = (def.title ? def.title(params) + ' — ' : '') + ((S.pub && S.pub.settings.appName) || 'SD N 1 Tejorejo');
  def.mode === 'public' ? updatePublicNav(def.nav || page) : updateAdminNav(def.nav || page);
  closeDrawer(); closeAdminMenu();
  if (!opts.noScroll) { window.scrollTo(0, 0); host.scrollTop = 0; }
  if (!opts.fromPop && !opts.replace) { try { history.pushState({ p: page }, ''); } catch (e) { } }
  if (!opts.silent) { try { host.focus({ preventScroll: true }); } catch (e) { } }
  if (params.anchor) setTimeout(() => { const t = document.getElementById(params.anchor); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  if (def.mode === 'admin') renderAdminChrome();
  animateCounts(el);
}

function goBack() {
  const prev = S.hist.pop();
  if (prev) go(prev.page, prev.params, { fromPop: true });
  else go(S.token && PAGES[S.route.page] && PAGES[S.route.page].mode === 'admin' ? 'a-dashboard' : 'home', {}, { fromPop: true });
}
window.addEventListener('popstate', () => goBack());

/** Render ulang halaman aktif (dipakai setelah data atau tema berubah). */
function rerender() {
  const { page, params } = S.route;
  if (page && !(PAGES[page] && PAGES[page].noRerender)) { delete S.rendered[page]; go(page, params, { replace: true, noScroll: true, silent: true }); }
}

/** Animasi hitung angka pada kartu statistik. */
function animateCounts(root) {
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('[data-count]', root).forEach(el => {
    const target = num(el.dataset.count), dur = 700, t0 = performance.now();
    if (!target) return;
    const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); else el.textContent = target; };
    requestAnimationFrame(step);
  });
}

// ── Delegasi event global (tanpa onclick inline) ──
const ACT = {};
ACT['open-admin'] = openAdminStub;
const FORMS = {};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) {
    e.preventDefault();
    const p = {}; Object.keys(g.dataset).forEach(k => { if (k !== 'go') p[k] = g.dataset[k]; });
    go(g.dataset.go, p); return;
  }
  const a = e.target.closest('[data-act]');
  if (a && ACT[a.dataset.act]) { e.preventDefault(); ACT[a.dataset.act](a, e); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (f) { e.preventDefault(); FORMS[f.dataset.form] && FORMS[f.dataset.form](f, e); }
});
ACT['toggle-theme'] = () => toggleTheme();
ACT.skip = () => { const m = $('#public-main'); m.focus(); m.scrollIntoView(); };
ACT.back = () => goBack();

// ════════════════════════════════════════════════════════
// BAGIAN 7: GRAFIK SVG RINGAN (tanpa pustaka, tema mengikuti token)
// ════════════════════════════════════════════════════════
function barChart(items, { unit = 'prestasi' } = {}) {
  if (!items.length) return '';
  const W = 420, H = 230, L = 32, B = 28, T = 20, R = 8;
  const max = Math.max(1, ...items.map(i => i.value));
  const top = Math.max(4, Math.ceil(max / 4) * 4), step = top / 4;
  const bw = Math.min(46, (W - L - R) / items.length - 10);
  const gx = i => L + (i + .5) * ((W - L - R) / items.length);
  const gy = v => T + (H - T - B) * (1 - v / top);
  const grid = [0, 1, 2, 3, 4].map(k => `<line x1="${L}" x2="${W - R}" y1="${gy(k * step)}" y2="${gy(k * step)}"></line><text x="${L - 6}" y="${gy(k * step) + 4}" text-anchor="end">${k * step}</text>`).join('');
  const bars = items.map((it, i) => {
    const h = Math.max(it.value ? 2 : 0, (H - T - B) * it.value / top);
    return `<rect class="bar ${it.cur ? 'cur' : ''}" x="${gx(i) - bw / 2}" y="${H - B - h}" width="${bw}" height="${h}" rx="4" tabindex="0" role="img" aria-label="${esc(it.label)}: ${it.value} ${unit}" data-tip="${esc(it.label)}: ${it.value} ${unit}" style="animation-delay:${i * 70}ms"></rect>
      <text class="val" x="${gx(i)}" y="${H - B - h - 6}" text-anchor="middle">${it.value}</text><text x="${gx(i)}" y="${H - 8}" text-anchor="middle">${esc(it.label)}</text>`;
  }).join('');
  return `<svg class="bar-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Grafik batang jumlah ${unit} per tahun"><g class="grid">${grid}</g>${bars}</svg>`;
}

function donutChart(items, { label = 'Total' } = {}) {
  const total = items.reduce((a, b) => a + b.value, 0);
  if (!total) return `<div class="empty" style="padding:24px 8px">${icon('trending-up')}<span>Belum ada data</span></div>`;
  const R = 70, C = 2 * Math.PI * R; let off = 0;
  const segs = items.filter(i => i.value > 0).map(i => {
    const len = C * i.value / total;
    const s = `<circle class="seg" cx="90" cy="90" r="${R}" stroke="var(${i.c})" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" tabindex="0" role="img" aria-label="${esc(i.label)}: ${i.value}" data-tip="${esc(i.label)}: ${i.value} (${Math.round(i.value / total * 100)}%)"></circle>`;
    off += len; return s;
  }).join('');
  const legend = items.map(i => `<li><span class="sw" style="background:var(${i.c})"></span><span>${esc(i.label)}</span><b>${i.value}</b></li>`).join('');
  return `<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="Grafik donat ${esc(label)}"><circle cx="90" cy="90" r="${R}" stroke="var(--border)"></circle>${segs}</svg><div class="mid"><b>${total}</b><span>${esc(label)}</span></div></div><ul class="legend">${legend}</ul></div>`;
}

const LEVEL_COLORS = { Sekolah: '--c4', Kecamatan: '--c3', Kabupaten: '--c2', Provinsi: '--c1', Nasional: '--c5' };
const FIELD_COLORS = { Akademik: '--c1', Olahraga: '--c5', Seni: '--c3', Lainnya: '--c4' };
const TINGKAT = ['Sekolah', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional'];
const BIDANG = ['Akademik', 'Olahraga', 'Seni', 'Lainnya'];
function chartData(prestasi) {
  const yr = new Date().getFullYear();
  const years = {}; prestasi.forEach(p => { if (p.Tahun) years[p.Tahun] = (years[p.Tahun] || 0) + 1; });
  const ys = Object.keys(years).map(Number).sort((a, b) => a - b).slice(-6);
  return {
    perTahun: ys.map(y => ({ label: String(y), value: years[y], cur: y === yr })),
    perTingkat: TINGKAT.map(t => ({ label: t, value: prestasi.filter(p => p.Tingkat === t).length, c: LEVEL_COLORS[t] })),
    perBidang: BIDANG.map(b => ({ label: b, value: prestasi.filter(p => p.Bidang === b).length, c: FIELD_COLORS[b] }))
  };
}
