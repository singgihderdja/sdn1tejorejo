// ════════════════════════════════════════════════════════
// BAGIAN 16: KERANGKA ADMIN, LOGIN, SESI
// ════════════════════════════════════════════════════════
const ANAV = [
  ['a-dashboard', 'layout-dashboard', 'Dashboard'], ['a-guru', 'users', 'Guru & Tendik'], ['a-prestasi', 'trophy', 'Prestasi'],
  ['a-berita', 'newspaper', 'Berita'], ['a-profil', 'school', 'Profil & Visi Misi'],
  ['a-pengaturan', 'settings', 'Pengaturan', true], ['a-pengguna', 'user-cog', 'Pengguna', true]
];
const KELOMPOK = { kepala_sekolah: 'Kepala Sekolah', guru_kelas: 'Guru Kelas', guru_mapel: 'Guru Mata Pelajaran', tendik: 'Tenaga Kependidikan' };
const ICON_CHOICES = [['graduation-cap', 'Topi Wisuda'], ['shield-check', 'Perisai Aman'], ['trophy', 'Piala'], ['building-2', 'Gedung'], ['heart-handshake', 'Tangan Peduli'], ['star', 'Bintang'], ['check', 'Centang'], ['lightbulb', 'Lampu Ide'], ['leaf', 'Daun'], ['school', 'Sekolah'], ['library', 'Perpustakaan'], ['dumbbell', 'Olahraga'], ['monitor', 'Komputer'], ['flask-conical', 'Laboratorium'], ['book-open', 'Buku'], ['music', 'Musik'], ['users', 'Kelompok'], ['award', 'Penghargaan'], ['heart', 'Hati'], ['sprout', 'Tunas'], ['smile', 'Senyum'], ['globe', 'Dunia'], ['bus', 'Bus Sekolah'], ['calculator', 'Kalkulator'], ['microscope', 'Mikroskop'], ['brush', 'Seni']];

function renderAdminChrome() {
  if (!S.user || !S.pub) return;
  const s = S.pub.settings, def = PAGES[S.route.page] || {};
  if (def.mode !== 'admin') return;
  const drafts = S.admin ? S.admin.berita.filter(n => n.Status === 'Draf').length : 0;
  const lg = s.logo64 || s.logo192 || s.logoUrl;
  $('#admin-sidebar').innerHTML = `<div class="sb-head">${lg ? `<img class="lg" src="${esc(lg)}" alt="Logo">` : `<span class="lg" style="display:flex;align-items:center;justify-content:center;background:var(--accent);color:var(--on-accent)">${icon('graduation-cap')}</span>`}<div><b>${esc(s.appName)}</b><small>Panel Admin</small></div></div>
    <nav aria-label="Menu admin">${ANAV.filter(i => !i[3] || isAdmin()).map(i => `<a href="#" class="nav-item ${def.nav === i[0] ? 'active' : ''}" data-go="${i[0]}" ${def.nav === i[0] ? 'aria-current="page"' : ''}>${icon(i[1])}<span>${i[2]}</span>${i[0] === 'a-berita' && drafts ? `<span class="bd" title="${drafts} draf">${drafts}</span>` : ''}</a>`).join('')}
      <div class="sep"></div><a href="#" class="nav-item" data-go="home">${icon('external-link')}<span>Lihat Website</span></a></nav>
    <div class="sb-foot"><button type="button" class="nav-item" data-act="change-pw">${icon('key-round')}<span>Ganti Sandi</span></button><button type="button" class="nav-item" data-act="logout">${icon('log-out')}<span>Keluar</span></button></div>`;
  $('#admin-topbar').innerHTML = `<button type="button" id="admin-menu-btn" class="btn-icon" data-act="admin-menu" aria-label="Buka menu admin" aria-expanded="false">${icon('menu', 'i-24')}</button>
    <h2>${esc(def.aTitle || 'Panel Admin')}</h2>${syncChip()}${themeBtn()}
    <span class="user-chip">${avatar('', 36, S.user.Nama)}<span>${esc(S.user.Nama)}<small>${isAdmin() ? 'Admin' : 'Operator'}</small></span></span>`;
}
function updateAdminNav(key) { $$('#admin-sidebar .nav-item[data-go]').forEach(a => a.classList.toggle('active', a.dataset.go === key)); }
function closeAdminMenu() { const sb = $('#admin-sidebar'); if (!sb) return; sb.classList.remove('open'); const sc = $('#admin-scrim'); sc && (sc.hidden = true); const b = $('#admin-menu-btn'); b && b.setAttribute('aria-expanded', 'false'); }
ACT['admin-menu'] = () => { const sb = $('#admin-sidebar'), open = !sb.classList.contains('open'); sb.classList.toggle('open', open); $('#admin-scrim').hidden = !open; const b = $('#admin-menu-btn'); b && b.setAttribute('aria-expanded', String(open)); };
ACT['admin-menu-close'] = closeAdminMenu;

function afterAdminLoad() {
  derivePub(); bump('guru', 'prestasi', 'berita', 'profil', 'settings', 'pengguna');
  applyTheme(S.pub.settings); renderPublicChrome();
}
ACT['open-admin'] = () => {
  if (S.token && S.admin) { go('a-dashboard'); return; }
  if (!S.token) { go('a-login'); return; }
  toast('Memuat panel admin…', 'info', 1800);
  api('adminSync', S.token).then(r => {
    if (!r.success) { sessionExpired(); return; }
    S.user = r.data.user; S.admin = r.data.admin; afterAdminLoad(); go('a-dashboard');
  }).catch(e => toast(e.message, 'error'));
};

// ── Login ──
function pageLogin() {
  const s = S.pub.settings, lg = s.logo192 || s.logoUrl;
  return `<div class="login-wrap"><div class="login-card"><div class="head">${lg ? `<img src="${esc(lg)}" alt="Logo ${esc(s.appName)}" width="72" height="72">` : `<span class="lg" style="display:flex;align-items:center;justify-content:center;background:var(--primary);color:var(--on-primary);width:72px;height:72px;border-radius:var(--r-md)">${icon('graduation-cap', 'i-32')}</span>`}
    <h2 style="font-size:26px">${esc(s.appName)}</h2><span class="pill pill-primary">Panel Admin</span></div>
    <div id="login-alert" aria-live="assertive"></div>
    <form data-form="login" novalidate autocomplete="on">
      <div class="field" data-field="username"><label for="lg-user">Username / Email</label><input class="input" id="lg-user" name="username" type="text" autocomplete="username" autocapitalize="none" placeholder="contoh: admin"><span class="err" hidden></span></div>
      <div class="field" data-field="password"><label for="lg-pw">Password</label><div class="input-icon"><input class="input" id="lg-pw" name="password" type="password" autocomplete="current-password" placeholder="Masukkan sandi" style="padding-left:14px;padding-right:48px"><button type="button" class="btn-icon sm toggle" data-act="toggle-pw" aria-label="Tampilkan sandi">${icon('eye')}</button></div><span class="err" hidden></span></div>
      <button type="submit" class="btn btn-primary btn-block" id="lg-btn">Masuk</button></form>
    <div style="text-align:center;border-top:1px solid var(--border);padding-top:14px"><a href="#" data-go="home" style="font-size:14px;font-weight:600">← Kembali ke Website</a></div></div></div>`;
}
PAGES['a-login'] = { mode: 'login', nav: 'a-login', title: () => 'Masuk Admin', deps: ['settings'], render: pageLogin, after: el => setTimeout(() => { const u = $('#lg-user', el); u && u.focus({ preventScroll: true }); }, 60) };
ACT['toggle-pw'] = el => { const i = el.parentElement.querySelector('input'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.innerHTML = icon(show ? 'eye-off' : 'eye'); el.setAttribute('aria-label', show ? 'Sembunyikan sandi' : 'Tampilkan sandi'); };

function setErr(form, name, msg) {
  const w = $(`[data-field="${name}"]`, form); if (!w) return;
  const c = $('input,select,textarea', w), e = $('.err', w);
  if (c) c.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (e) { e.hidden = !msg; e.innerHTML = msg ? icon('circle-alert', 'i-14') + esc(msg) : ''; }
}
const clearErrs = form => $$('[data-field]', form).forEach(w => setErr(form, w.dataset.field, ''));
function busyBtn(btn, busy, label) { if (!btn) return; if (busy) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner sm" style="border-top-color:currentColor"></span> ${label || 'Memproses…'}`; } else { btn.disabled = false; btn.innerHTML = btn.dataset.l || label; } }

FORMS.login = async f => {
  clearErrs(f); $('#login-alert').innerHTML = '';
  const u = f.username.value.trim(), p = f.password.value;
  if (!u) setErr(f, 'username', 'Username wajib diisi.'); if (!p) setErr(f, 'password', 'Sandi wajib diisi.');
  if (!u || !p) { (!u ? f.username : f.password).focus(); return; }
  const btn = $('#lg-btn'); busyBtn(btn, true, 'Memproses…');
  try {
    const r = await api('login', u, p);
    if (!r.success) { $('#login-alert').innerHTML = `<div class="alert error" role="alert">${icon('circle-alert')}<span>${esc(r.message)}</span></div>`; f.password.value = ''; f.password.focus(); return; }
    S.token = r.data.token; S.user = r.data.user; S.admin = r.data.admin;
    try { sessionStorage.setItem('sdn1_token', S.token); } catch (e) { }
    afterAdminLoad(); toast(r.message, 'success', 2600); go('a-dashboard');
  } catch (e) {
    $('#login-alert').innerHTML = `<div class="alert error" role="alert">${icon('circle-alert')}<span>${esc(e.message)}</span></div>`;
  } finally { busyBtn(btn, false, 'Masuk'); }
};
ACT.logout = async () => {
  if (S.pending > 0) toast('Menyelesaikan penyimpanan terakhir…', 'info', 2000);
  await S.queue;
  const t = S.token; api('logout', t).catch(() => { });
  S.token = null; S.user = null; S.admin = null;
  try { sessionStorage.removeItem('sdn1_token'); } catch (e) { }
  bump('guru', 'prestasi', 'berita', 'profil', 'settings'); renderPublicChrome();
  Object.keys(S.rendered).forEach(k => { if (PAGES[k] && PAGES[k].mode === 'admin') delete S.rendered[k]; });
  $$('#admin-main .page').forEach(p => p.remove());
  S.hist = []; go('home', {}, { replace: true }); toast('Anda telah keluar.', 'info', 2500);
};
ACT['change-pw'] = () => {
  const m = openModal({
    title: 'Ganti Sandi', size: 'sm',
    body: `<form id="pw-form" data-form="pw" novalidate>${fld({ label: 'Sandi lama', name: 'old', type: 'password', req: true, attrs: 'autocomplete="current-password"' })}${fld({ label: 'Sandi baru', name: 'nw', type: 'password', req: true, hint: 'Minimal 8 karakter.', attrs: 'autocomplete="new-password"' })}${fld({ label: 'Ulangi sandi baru', name: 'nw2', type: 'password', req: true, attrs: 'autocomplete="new-password"' })}</form>`,
    foot: `<button type="button" class="btn btn-ghost" data-modal-close>Batal</button><button type="submit" form="pw-form" class="btn btn-primary">Simpan Sandi</button>`
  });
  FORMS.pw = async f => {
    clearErrs(f); const o = f.old.value, n = f.nw.value, n2 = f.nw2.value; let bad = false;
    if (!o) { setErr(f, 'old', 'Sandi lama wajib diisi.'); bad = true; }
    if (n.length < 8) { setErr(f, 'nw', 'Sandi baru minimal 8 karakter.'); bad = true; }
    if (n !== n2) { setErr(f, 'nw2', 'Ulangi sandi dengan benar.'); bad = true; }
    if (bad) return;
    const btn = $('button[type=submit]', m.el); busyBtn(btn, true, 'Menyimpan…');
    try { const r = await api('changeOwnPassword', S.token, o, n); if (r.success) { toast(r.message, 'success'); m.close(); } else { if (r.code === 'SESSION_EXPIRED') { m.close(); sessionExpired(); } else setErr(f, 'old', r.message); } }
    catch (e) { toast(e.message, 'error'); } finally { busyBtn(btn, false, 'Simpan Sandi'); }
  };
};

// ════════════════════════════════════════════════════════
// BAGIAN 17: HELPER FORM, UNGGAH GAMBAR, OPERASI LOKAL
// ════════════════════════════════════════════════════════
function fld({ label, name, type = 'text', value = '', req = false, hint = '', options = null, attrs = '', cls = '', rows = 3 }) {
  const id = 'f_' + name + '_' + Math.random().toString(36).slice(2, 6);
  let ctl;
  if (options) ctl = `<select class="select" id="${id}" name="${name}" ${attrs}>${options.map(o => { const v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o; return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
  else if (type === 'textarea') ctl = `<textarea class="textarea" id="${id}" name="${name}" rows="${rows}" ${attrs}>${esc(value)}</textarea>`;
  else ctl = `<input class="input" id="${id}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>`;
  return `<div class="field ${cls}" data-field="${name}"><label for="${id}">${esc(label)}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>${ctl}${hint ? `<span class="hint">${hint}</span>` : ''}<span class="err" role="alert" hidden></span></div>`;
}
const switchHtml = (name, label, checked) => `<label class="switch"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}><span class="track"></span><span>${esc(label)}</span></label>`;
const modalFoot = (formId, label = 'Simpan') => `<button type="button" class="btn btn-ghost" data-modal-close>Batal</button><button type="submit" form="${formId}" class="btn btn-primary">${icon('save', 'i-16')} ${label}</button>`;

function compressImage(file, { max = 1280, q = 0.82, keepAlpha = false } = {}) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error('Format gambar harus JPG, PNG, atau WebP.'));
    if (file.size > 20 * 1024 * 1024) return reject(new Error('Ukuran file terlalu besar (maksimal 20 MB).'));
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      const sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.max(1, Math.round(im.naturalWidth * sc)), h = Math.max(1, Math.round(im.naturalHeight * sc));
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      if (!keepAlpha) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
      x.drawImage(im, 0, 0, w, h);
      const mime = keepAlpha ? 'image/png' : 'image/jpeg', dataUrl = c.toDataURL(mime, q), data = dataUrl.split(',')[1];
      if (data.length * 0.75 > 2.8 * 1024 * 1024) return reject(new Error('Gambar masih terlalu besar setelah dikompres. Pilih gambar yang lebih kecil.'));
      resolve({ dataUrl, data, mime, name: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'gambar' });
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gambar tidak dapat dibaca.')); };
    im.src = url;
  });
}
function uploaderHtml({ name = 'img', url = '', round = false, wide = false, label = 'Unggah Foto', ph = 'user', max = 1280, immediate = '' }) {
  return `<div class="uploader" data-up="${name}" data-max="${max}" ${immediate ? `data-immediate="${immediate}"` : ''}><div class="pv ${round ? 'round' : ''} ${wide ? 'wide' : ''}">${url ? `<img src="${esc(sized(url, 400))}" alt="Pratinjau">` : `<div class="ph">${icon(ph)}</div>`}</div>
    <div class="ctl"><button type="button" class="btn btn-ghost btn-sm" data-act="pick-img">${icon('upload', 'i-16')} ${label}</button><input type="file" accept="image/jpeg,image/png,image/webp" hidden data-change="img-chosen"><span class="hint">JPG/PNG/WebP, dikompres otomatis di browser.</span></div></div>`;
}
ACT['pick-img'] = el => el.closest('.uploader').querySelector('input[type=file]').click();
CHG['img-chosen'] = async input => {
  const file = input.files[0]; if (!file) return;
  const up = input.closest('.uploader');
  try {
    const img = await compressImage(file, { max: num(up.dataset.max) || 1280 });
    up._img = img; $('.pv', up).innerHTML = `<img src="${img.dataUrl}" alt="Pratinjau">`;
    if (up.dataset.immediate) saveSettingImage(up.dataset.immediate, img);
  } catch (e) { toast(e.message, 'error'); }
  input.value = '';
};
const imgOf = root => { const u = $('.uploader', root); return u && u._img ? u._img : null; };
const imgPayload = i => i ? { data: i.data, mime: i.mime, name: i.name } : null;

function upsertLocal(key, rec) {
  const l = S.admin[key], i = l.findIndex(x => String(x.ID) === String(rec.ID));
  if (i >= 0) l[i] = rec; else l.push(rec);
}
const removeLocal = (key, id) => { S.admin[key] = S.admin[key].filter(x => String(x.ID) !== String(id)); };
const slugify = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'berita';

/** Simpan data dengan Optimistic UI: tampil seketika, sinkron di latar belakang. */
function saveEntity(table, key, rec, img) {
  const i = S.admin[key].findIndex(x => String(x.ID) === String(rec.ID));
  const snap = i >= 0 ? clone(S.admin[key][i]) : null;
  const urlField = table === 'Berita' ? 'CoverUrl' : 'FotoUrl';
  const local = Object.assign({}, rec); if (img) local[urlField] = img.dataUrl;
  return optimistic({
    apply() { upsertLocal(key, local); afterDataChange(key); },
    rollback() { snap ? upsertLocal(key, snap) : removeLocal(key, rec.ID); afterDataChange(key); },
    request: () => api('saveRecord', S.token, table, rec, imgPayload(img)),
    onSuccess(r) { upsertLocal(key, r.data); afterDataChange(key); },
    okMessage: 'Perubahan tersimpan.'
  });
}
async function deleteEntity(table, key, id, label) {
  const ok = await confirmDialog({ title: 'Hapus Data', message: `Hapus "${label}"? Tindakan ini tidak dapat dibatalkan.`, confirmText: 'Hapus', danger: true });
  if (!ok) return;
  const idx = S.admin[key].findIndex(x => String(x.ID) === String(id)); if (idx < 0) return;
  const snap = clone(S.admin[key][idx]);
  optimistic({
    apply() { removeLocal(key, id); afterDataChange(key); },
    rollback() { S.admin[key].splice(Math.min(idx, S.admin[key].length), 0, snap); afterDataChange(key); },
    request: () => api('deleteRecord', S.token, table, id), okMessage: 'Data dihapus.'
  });
}
const emptyRow = (cols, msg) => `<tr><td colspan="${cols}"><div class="empty" style="padding:32px 12px">${icon('inbox', 'i-32')}<span>${esc(msg)}</span></div></td></tr>`;
const thumb = (url, ph = 'image') => `<span class="thumb">${url ? `<img src="${esc(sized(url, 120))}" alt="" loading="lazy" decoding="async">` : `<span class="ph">${icon(ph, 'i-16')}</span>`}</span>`;
const adminHead = (title, sub, actions = '') => `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div><div class="quick">${actions}</div></div>`;

// ════════════════════════════════════════════════════════
// BAGIAN 18: DASHBOARD ADMIN
// ════════════════════════════════════════════════════════
function adminInsights() {
  const a = S.admin, out = [], act = a.guru.filter(g => g.Aktif === 'Ya');
  if (!act.some(g => g.Kelompok === 'kepala_sekolah')) out.push(['triangle-alert', 'Belum ada Kepala Sekolah aktif pada bagan struktur.']);
  const miss = [1, 2, 3, 4, 5, 6].filter(k => !act.some(g => g.Kelompok === 'guru_kelas' && num(g.Kelas) === k));
  if (miss.length) out.push(['triangle-alert', `Guru Kelas ${miss.join(', ')} belum terisi pada bagan struktur.`]);
  const nofoto = act.filter(g => !g.FotoUrl).length;
  if (nofoto) out.push(['image', `${nofoto} guru/tendik belum memiliki foto. Unggah foto agar bagan tampil lengkap.`]);
  const draf = a.berita.filter(n => n.Status === 'Draf').length;
  if (draf) out.push(['file-text', `${draf} berita masih berstatus draf dan belum tampil di website.`]);
  const pub = a.berita.filter(n => n.Status === 'Terbit').sort(byDateDesc)[0];
  if (pub) { const d = Math.floor((Date.now() - new Date(pub.Tanggal).getTime()) / 86400000); if (d > 30) out.push(['newspaper', `Berita terakhir terbit ${d} hari lalu. Pertimbangkan menulis kabar kegiatan terbaru.`]); }
  else out.push(['newspaper', 'Belum ada berita yang terbit. Tulis berita pertama sekolah Anda.']);
  if (a.prestasi.length) {
    const y = {}; a.prestasi.forEach(p => { y[p.Tahun] = (y[p.Tahun] || 0) + 1; });
    const top = Object.keys(y).sort((p, q) => y[q] - y[p])[0];
    out.push(['trending-up', `Tahun ${top} mencatat prestasi terbanyak (${y[top]} prestasi).`]);
    const nas = a.prestasi.filter(p => p.Tingkat === 'Nasional').length;
    if (nas) out.push(['award', `${nas} prestasi tingkat nasional. Sorot di berita agar lebih dikenal.`]);
  }
  if (!out.length) out.push(['circle-check', 'Semua data sudah lengkap.']);
  return out.slice(0, 5);
}
function pageADash() {
  const a = S.admin, cd = chartData(a.prestasi), act = a.guru.filter(g => g.Aktif === 'Ya');
  const kpi = [['users', act.length, 'Guru & Tendik Aktif', 'a-guru'], ['trophy', a.prestasi.length, 'Prestasi', 'a-prestasi'], ['newspaper', a.berita.filter(n => n.Status === 'Terbit').length, 'Berita Terbit', 'a-berita'], ['file-text', a.berita.filter(n => n.Status === 'Draf').length, 'Berita Draf', 'a-berita']];
  const recent = a.berita.slice().sort(byDateDesc).slice(0, 5);
  return adminHead('Dashboard', `Selamat datang, ${S.user.Nama}.`, `<button type="button" class="btn btn-primary btn-sm" data-go="a-berita-edit">${icon('plus', 'i-16')} Tambah Berita</button><button type="button" class="btn btn-ghost btn-sm" data-act="prestasi-add">${icon('plus', 'i-16')} Tambah Prestasi</button><button type="button" class="btn btn-ghost btn-sm" data-act="guru-add">${icon('plus', 'i-16')} Tambah Guru</button>`) +
    `<div class="stats-4">${kpi.map(k => `<a href="#" class="card kpi lift" data-go="${k[3]}" style="color:inherit"><span class="ico">${icon(k[0])}</span><span class="num tabnum" data-count="${k[1]}">${k[1]}</span><span class="lbl">${k[2]}</span></a>`).join('')}</div>
    <div class="dash-grid"><div class="stack"><div class="card card-lg chart-card"><h3>Prestasi per Tahun</h3>${cd.perTahun.length ? barChart(cd.perTahun) : emptyState('trending-up', 'Belum ada data prestasi', '')}</div>
      <div class="card card-lg" style="overflow:hidden"><div style="padding:16px 18px;display:flex;justify-content:space-between;align-items:center"><h3 style="font-size:18px">Berita Terbaru</h3><a href="#" class="link-more" data-go="a-berita" style="min-height:0">Kelola ${icon('arrow-right', 'i-16')}</a></div>
        <div class="table-wrap" style="border:0;border-top:1px solid var(--border);border-radius:0"><table class="tbl"><thead><tr><th>Judul</th><th>Status</th><th>Tanggal</th></tr></thead><tbody>${recent.map(n => `<tr><td class="ttl">${esc(n.Judul)}</td><td><span class="pill pill-${esc(n.Status)}">${esc(n.Status)}</span></td><td class="tabnum">${fmtDate(n.Tanggal)}</td></tr>`).join('') || emptyRow(3, 'Belum ada berita.')}</tbody></table></div></div></div>
      <div class="stack"><div class="insight"><h3>${icon('sparkles', 'i-16')} Analisis Otomatis</h3><ul>${adminInsights().map(i => `<li>${icon(i[0])}<span>${esc(i[1])}</span></li>`).join('')}</ul></div>
        <div class="card card-lg card-pad"><h3 style="font-size:18px;margin-bottom:8px">Aktivitas Terakhir</h3><ul class="log">${(a.log || []).slice(0, 8).map(l => `<li><span class="tm tabnum">${esc(String(l.Waktu).slice(5, 16))}</span><span><b>${esc(l.Pengguna)}</b> · ${esc(l.Aksi)}${l.Data ? ': ' + esc(l.Data) : ''}</span></li>`).join('') || '<li class="hint">Belum ada aktivitas.</li>'}</ul></div></div></div>`;
}
PAGES['a-dashboard'] = { mode: 'admin', nav: 'a-dashboard', aTitle: 'Dashboard', title: () => 'Dashboard', deps: ['guru', 'prestasi', 'berita'], render: pageADash };

// ════════════════════════════════════════════════════════
// BAGIAN 19: KELOLA GURU & TENDIK
// ════════════════════════════════════════════════════════
const KEL_ORDER = { kepala_sekolah: 0, guru_kelas: 1, guru_mapel: 2, tendik: 3 };
function guruFiltered() {
  const f = S.f.aGuru, q = f.q.trim().toLowerCase();
  return S.admin.guru.filter(g => (!f.kel || g.Kelompok === f.kel) && (!f.st || g.Aktif === f.st) && (!q || (g.Nama + ' ' + g.Jabatan).toLowerCase().indexOf(q) >= 0))
    .sort((a, b) => KEL_ORDER[a.Kelompok] - KEL_ORDER[b.Kelompok] || num(a.Urutan) - num(b.Urutan) || num(a.Kelas) - num(b.Kelas));
}
function guruTableHtml() {
  const l = guruFiltered();
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Kelompok</th><th>Jabatan</th><th>Urut</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>${l.map(g => `<tr><td><div class="who">${thumb(g.FotoUrl, 'user')}<span>${esc(g.Nama)}</span></div></td><td>${KELOMPOK[g.Kelompok]}</td><td>${esc(g.Jabatan)}${g.Kelas ? ` <span class="hint">(Kelas ${g.Kelas})</span>` : ''}</td><td class="tabnum">${esc(g.Urutan)}</td><td><span class="pill pill-${esc(g.Aktif)}">${g.Aktif === 'Ya' ? 'Aktif' : 'Nonaktif'}</span></td>
    <td><div class="acts"><button type="button" class="btn-icon sm" data-act="guru-edit" data-id="${esc(g.ID)}" aria-label="Ubah ${esc(g.Nama)}">${icon('pencil', 'i-16')}</button><button type="button" class="btn-icon sm" data-act="guru-toggle" data-id="${esc(g.ID)}" aria-label="${g.Aktif === 'Ya' ? 'Nonaktifkan' : 'Aktifkan'} ${esc(g.Nama)}">${icon(g.Aktif === 'Ya' ? 'eye-off' : 'eye', 'i-16')}</button><button type="button" class="btn-icon sm" data-act="guru-del" data-id="${esc(g.ID)}" aria-label="Hapus ${esc(g.Nama)}">${icon('trash-2', 'i-16')}</button></div></td></tr>`).join('') || emptyRow(6, 'Tidak ada data yang cocok.')}</tbody></table></div>`;
}
function miniOrg() {
  const lv = orgLevels(S.admin.guru.filter(g => g.Aktif === 'Ya'));
  if (!lv.length) return `<div class="hint">Belum ada data aktif.</div>`;
  const short = n => n.length > 16 ? n.split(',')[0].slice(0, 16) : n;
  return lv.map((l, i) => `<span class="lbl">${esc(l.stem)}</span><div class="lv ${i === 0 ? 'first' : ''}">${l.list.map(g => `<div class="n">${avatar(g.FotoUrl, 36, g.Nama)}<b>${esc(short(g.Nama))}</b></div>`).join('')}</div>`).join('');
}
function pageAGuru() {
  const f = S.f.aGuru;
  return adminHead('Guru & Tendik', 'Kelola data yang tampil pada bagan struktur di website.', `<button type="button" class="btn btn-primary" data-act="guru-add">${icon('plus', 'i-16')} Tambah</button>`) +
    `<div class="split guru"><div class="stack-sm"><div class="filters" style="margin:0"><div class="search"><label class="sr-only" for="ag-q">Cari</label>${icon('search')}<input id="ag-q" class="input" type="search" placeholder="Cari nama atau jabatan…" value="${esc(f.q)}" data-input="ag-q"></div>
      <label class="sr-only" for="ag-k">Kelompok</label><select id="ag-k" class="select" data-change="ag-f" data-k="kel"><option value="">Semua Kelompok</option>${Object.keys(KELOMPOK).map(k => `<option value="${k}" ${f.kel === k ? 'selected' : ''}>${KELOMPOK[k]}</option>`).join('')}</select>
      <label class="sr-only" for="ag-s">Status</label><select id="ag-s" class="select" data-change="ag-f" data-k="st"><option value="">Semua Status</option><option value="Ya" ${f.st === 'Ya' ? 'selected' : ''}>Aktif</option><option value="Tidak" ${f.st === 'Tidak' ? 'selected' : ''}>Nonaktif</option></select></div>
      <div id="ag-table">${guruTableHtml()}</div></div>
      <aside class="sticky-col"><div class="card card-lg"><div style="padding:16px 18px 0"><h3 style="font-size:18px">Pratinjau Bagan</h3><p class="hint">Diperbarui langsung saat data berubah.</p></div><div class="mini-org" id="ag-preview">${miniOrg()}</div></div></aside></div>`;
}
PAGES['a-guru'] = { mode: 'admin', nav: 'a-guru', aTitle: 'Guru & Tendik', title: () => 'Kelola Guru & Tendik', deps: ['guru'], render: pageAGuru };
INP['ag-q'] = debounce(el => { S.f.aGuru.q = el.value; $('#ag-table').innerHTML = guruTableHtml(); }, 120);
CHG['ag-f'] = el => { S.f.aGuru[el.dataset.k] = el.value; $('#ag-table').innerHTML = guruTableHtml(); };

function openGuruForm(id) {
  const old = id ? S.admin.guru.find(x => String(x.ID) === String(id)) : null;
  const g = old || { ID: '', Nama: '', Kelompok: 'guru_kelas', Jabatan: '', Kelas: 1, Urutan: Math.max(0, ...S.admin.guru.map(x => num(x.Urutan))) + 1, Aktif: 'Ya', Info: '', FotoUrl: '' };
  const m = openModal({
    title: old ? 'Ubah Guru / Tendik' : 'Tambah Guru / Tendik', size: 'lg',
    body: `<form id="guru-form" data-form="guru" novalidate>${uploaderHtml({ name: 'foto', url: g.FotoUrl, round: true, ph: 'user' })}<div style="height:16px"></div>
      ${fld({ label: 'Nama Lengkap', name: 'Nama', value: g.Nama, req: true, attrs: 'maxlength="80" autocomplete="off"' })}
      <div class="form-grid two">${fld({ label: 'Kelompok', name: 'Kelompok', value: g.Kelompok, options: Object.keys(KELOMPOK).map(k => ({ v: k, t: KELOMPOK[k] })), req: true })}${fld({ label: 'Kelas', name: 'Kelas', value: g.Kelas || 1, options: [1, 2, 3, 4, 5, 6].map(k => ({ v: k, t: 'Kelas ' + k })), cls: 'kelas-fld' })}</div>
      ${fld({ label: 'Jabatan', name: 'Jabatan', value: g.Jabatan, req: true, hint: 'Contoh: Guru Kelas 1, Guru PAI, Penjaga Sekolah.', attrs: 'maxlength="80"' })}
      <div class="form-grid two">${fld({ label: 'Urutan Tampil', name: 'Urutan', type: 'number', value: g.Urutan, attrs: 'min="1" max="999" inputmode="numeric"' })}${fld({ label: 'Info Singkat (opsional)', name: 'Info', value: g.Info, attrs: 'maxlength="120"', hint: 'Tampil pada jendela detail.' })}</div>
      ${switchHtml('Aktif', 'Tampilkan di website', g.Aktif !== 'Tidak')}</form>`,
    foot: modalFoot('guru-form')
  });
  const f = $('#guru-form', m.el), sync = () => { $('.kelas-fld', f).hidden = f.Kelompok.value !== 'guru_kelas'; };
  sync();
  f.Kelompok.addEventListener('change', () => { sync(); if (!f.Jabatan.value.trim() || /^Guru Kelas \d$/.test(f.Jabatan.value)) { if (f.Kelompok.value === 'guru_kelas') f.Jabatan.value = 'Guru Kelas ' + f.Kelas.value; } });
  f.Kelas.addEventListener('change', () => { if (f.Kelompok.value === 'guru_kelas' && (!f.Jabatan.value.trim() || /^Guru Kelas \d$/.test(f.Jabatan.value))) f.Jabatan.value = 'Guru Kelas ' + f.Kelas.value; });
  FORMS.guru = form => {
    clearErrs(form); let bad = false;
    const nama = form.Nama.value.trim(), jab = form.Jabatan.value.trim();
    if (!nama) { setErr(form, 'Nama', 'Nama wajib diisi.'); bad = true; }
    if (!jab) { setErr(form, 'Jabatan', 'Jabatan wajib diisi.'); bad = true; }
    if (bad) { $('[aria-invalid=true]', form).focus(); return; }
    const kel = form.Kelompok.value;
    const rec = { ID: old ? old.ID : uuid(), Nama: nama, Kelompok: kel, Jabatan: jab, Kelas: kel === 'guru_kelas' ? num(form.Kelas.value) : '', FotoUrl: old ? old.FotoUrl : '', Urutan: num(form.Urutan.value) || 99, Aktif: form.Aktif.checked ? 'Ya' : 'Tidak', Info: form.Info.value.trim() };
    const img = imgOf(form); m.close(); saveEntity('GuruTendik', 'guru', rec, img);
  };
};
ACT['guru-add'] = () => openGuruForm();
ACT['guru-edit'] = el => openGuruForm(el.dataset.id);
ACT['guru-toggle'] = el => { const g = S.admin.guru.find(x => String(x.ID) === el.dataset.id); if (g) saveEntity('GuruTendik', 'guru', Object.assign({}, g, { Aktif: g.Aktif === 'Ya' ? 'Tidak' : 'Ya' }), null); };
ACT['guru-del'] = el => { const g = S.admin.guru.find(x => String(x.ID) === el.dataset.id); if (g) deleteEntity('GuruTendik', 'guru', g.ID, g.Nama); };

// ════════════════════════════════════════════════════════
// BAGIAN 20: KELOLA PRESTASI
// ════════════════════════════════════════════════════════
function prestasiAdminFiltered() {
  const f = S.f.aPrestasi, q = f.q.trim().toLowerCase();
  return S.admin.prestasi.filter(p => (!f.tingkat || p.Tingkat === f.tingkat) && (!f.bidang || p.Bidang === f.bidang) && (!q || (p.Judul + ' ' + p.Peraih).toLowerCase().indexOf(q) >= 0)).sort((a, b) => num(b.Tahun) - num(a.Tahun));
}
function prestasiTableHtml() {
  const l = prestasiAdminFiltered();
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Prestasi</th><th>Peraih</th><th>Tingkat</th><th>Bidang</th><th>Tahun</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>${l.map(p => `<tr><td><div class="who">${thumb(p.FotoUrl, 'trophy')}<span style="max-width:300px">${esc(p.Judul)}</span></div></td><td>${esc(p.Peraih)}</td><td><span class="pill pill-${esc(p.Tingkat)}">${esc(p.Tingkat)}</span></td><td>${esc(p.Bidang)}</td><td class="tabnum">${esc(p.Tahun)}</td>
    <td><div class="acts"><button type="button" class="btn-icon sm" data-act="prestasi-edit" data-id="${esc(p.ID)}" aria-label="Ubah ${esc(p.Judul)}">${icon('pencil', 'i-16')}</button><button type="button" class="btn-icon sm" data-act="prestasi-del" data-id="${esc(p.ID)}" aria-label="Hapus ${esc(p.Judul)}">${icon('trash-2', 'i-16')}</button></div></td></tr>`).join('') || emptyRow(6, 'Tidak ada prestasi yang cocok.')}</tbody></table></div>`;
}
function pageAPrestasi() {
  const f = S.f.aPrestasi;
  return adminHead('Prestasi', 'Data ini menjadi dasar grafik capaian di website.', `<button type="button" class="btn btn-primary" data-act="prestasi-add">${icon('plus', 'i-16')} Tambah Prestasi</button>`) +
    `<div class="filters"><div class="search"><label class="sr-only" for="ap-q">Cari</label>${icon('search')}<input id="ap-q" class="input" type="search" placeholder="Cari judul atau peraih…" value="${esc(f.q)}" data-input="ap-q"></div>
    <label class="sr-only" for="ap-t">Tingkat</label><select id="ap-t" class="select" data-change="ap-f" data-k="tingkat"><option value="">Semua Tingkat</option>${TINGKAT.map(t => `<option ${f.tingkat === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <label class="sr-only" for="ap-b">Bidang</label><select id="ap-b" class="select" data-change="ap-f" data-k="bidang"><option value="">Semua Bidang</option>${BIDANG.map(t => `<option ${f.bidang === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div id="ap-table">${prestasiTableHtml()}</div>`;
}
PAGES['a-prestasi'] = { mode: 'admin', nav: 'a-prestasi', aTitle: 'Prestasi', title: () => 'Kelola Prestasi', deps: ['prestasi'], render: pageAPrestasi };
INP['ap-q'] = debounce(el => { S.f.aPrestasi.q = el.value; $('#ap-table').innerHTML = prestasiTableHtml(); }, 120);
CHG['ap-f'] = el => { S.f.aPrestasi[el.dataset.k] = el.value; $('#ap-table').innerHTML = prestasiTableHtml(); };
function openPrestasiForm(id) {
  const old = id ? S.admin.prestasi.find(x => String(x.ID) === String(id)) : null;
  const p = old || { Judul: '', Tingkat: 'Kabupaten', Bidang: 'Akademik', Tahun: new Date().getFullYear(), Peraih: '', Keterangan: '', FotoUrl: '' };
  const m = openModal({
    title: old ? 'Ubah Prestasi' : 'Tambah Prestasi', size: 'lg',
    body: `<form id="prestasi-form" data-form="prestasi" novalidate>${uploaderHtml({ name: 'foto', url: p.FotoUrl, wide: true, ph: 'trophy', label: 'Unggah Foto' })}<div style="height:16px"></div>
      ${fld({ label: 'Judul Prestasi', name: 'Judul', value: p.Judul, req: true, attrs: 'maxlength="140"' })}
      <div class="form-grid three">${fld({ label: 'Tingkat', name: 'Tingkat', value: p.Tingkat, options: TINGKAT })}${fld({ label: 'Bidang', name: 'Bidang', value: p.Bidang, options: BIDANG })}${fld({ label: 'Tahun', name: 'Tahun', type: 'number', value: p.Tahun, req: true, attrs: 'min="2000" max="2100" inputmode="numeric"' })}</div>
      ${fld({ label: 'Nama Peraih', name: 'Peraih', value: p.Peraih, attrs: 'maxlength="100"', hint: 'Contoh: Ahmad Fauzan (Kelas 5)' })}${fld({ label: 'Keterangan', name: 'Keterangan', type: 'textarea', value: p.Keterangan, attrs: 'maxlength="300"' })}</form>`,
    foot: modalFoot('prestasi-form')
  });
  FORMS.prestasi = f => {
    clearErrs(f); let bad = false; const th = parseInt(f.Tahun.value, 10);
    if (!f.Judul.value.trim()) { setErr(f, 'Judul', 'Judul prestasi wajib diisi.'); bad = true; }
    if (!(th >= 2000 && th <= 2100)) { setErr(f, 'Tahun', 'Tahun harus berupa angka 2000–2100.'); bad = true; }
    if (bad) { $('[aria-invalid=true]', f).focus(); return; }
    const rec = { ID: old ? old.ID : uuid(), Judul: f.Judul.value.trim(), Tingkat: f.Tingkat.value, Bidang: f.Bidang.value, Tahun: th, Peraih: f.Peraih.value.trim(), FotoUrl: old ? old.FotoUrl : '', Keterangan: f.Keterangan.value.trim() };
    const img = imgOf(f); m.close(); saveEntity('Prestasi', 'prestasi', rec, img);
  };
}
ACT['prestasi-add'] = () => openPrestasiForm();
ACT['prestasi-edit'] = el => openPrestasiForm(el.dataset.id);
ACT['prestasi-del'] = el => { const p = S.admin.prestasi.find(x => String(x.ID) === el.dataset.id); if (p) deleteEntity('Prestasi', 'prestasi', p.ID, p.Judul); };


// ════════════════════════════════════════════════════════
// BAGIAN 21: KELOLA BERITA (daftar + editor)
// ════════════════════════════════════════════════════════
const STATUS_BERITA = ['Terbit', 'Draf', 'Arsip'];
function beritaAdminFiltered() {
  const f = S.f.aBerita, q = f.q.trim().toLowerCase();
  return S.admin.berita.filter(n => (f.tab === 'Semua' || n.Status === f.tab) && (!f.kat || n.Kategori === f.kat) && (!q || n.Judul.toLowerCase().indexOf(q) >= 0)).sort(byDateDesc);
}
function beritaTabsHtml() {
  const all = S.admin.berita, f = S.f.aBerita;
  return `<div class="tabs" role="tablist" aria-label="Status berita">${['Semua'].concat(STATUS_BERITA).map(t => `<button type="button" role="tab" class="tab ${f.tab === t ? 'on' : ''}" aria-selected="${f.tab === t}" data-act="ab-tab" data-k="${t}">${t}<span class="ct tabnum">${t === 'Semua' ? all.length : all.filter(n => n.Status === t).length}</span></button>`).join('')}</div>`;
}
function beritaTableHtml() {
  const l = beritaAdminFiltered();
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Judul</th><th>Kategori</th><th>Tanggal</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>${l.map(n => `<tr><td><div class="who">${thumb(n.CoverUrl, 'newspaper')}<span class="ttl">${esc(n.Judul)}<small>${esc(n.Penulis)}</small></span></div></td><td><span class="pill pill-${esc(n.Kategori)}">${esc(n.Kategori)}</span></td><td class="tabnum" style="white-space:nowrap">${fmtDate(n.Tanggal)}</td><td><span class="pill pill-${esc(n.Status)}">${esc(n.Status)}</span></td>
    <td><div class="acts"><button type="button" class="btn-icon sm" data-go="a-berita-edit" data-id="${esc(n.ID)}" aria-label="Ubah ${esc(n.Judul)}">${icon('pencil', 'i-16')}</button><button type="button" class="btn-icon sm" data-act="ab-preview" data-id="${esc(n.ID)}" aria-label="Pratinjau ${esc(n.Judul)}">${icon('eye', 'i-16')}</button><button type="button" class="btn-icon sm" data-act="ab-toggle" data-id="${esc(n.ID)}" aria-label="${n.Status === 'Terbit' ? 'Jadikan draf' : 'Terbitkan'}: ${esc(n.Judul)}" title="${n.Status === 'Terbit' ? 'Jadikan draf' : 'Terbitkan'}">${icon(n.Status === 'Terbit' ? 'file-text' : 'cloud-upload', 'i-16')}</button><button type="button" class="btn-icon sm" data-act="ab-del" data-id="${esc(n.ID)}" aria-label="Hapus ${esc(n.Judul)}">${icon('trash-2', 'i-16')}</button></div></td></tr>`).join('') || emptyRow(5, 'Tidak ada berita yang cocok.')}</tbody></table></div>`;
}
const refreshABerita = () => { $('#ab-tabs').innerHTML = beritaTabsHtml(); $('#ab-table').innerHTML = beritaTableHtml(); };
function pageABerita() {
  const f = S.f.aBerita;
  return adminHead('Berita', 'Tulis, terbitkan, dan kelola berita sekolah.', `<button type="button" class="btn btn-primary" data-go="a-berita-edit">${icon('plus', 'i-16')} Tulis Berita</button>`) +
    `<div id="ab-tabs">${beritaTabsHtml()}</div><div class="filters"><div class="search"><label class="sr-only" for="ab-q">Cari</label>${icon('search')}<input id="ab-q" class="input" type="search" placeholder="Cari judul berita…" value="${esc(f.q)}" data-input="ab-q"></div>
    <label class="sr-only" for="ab-k">Kategori</label><select id="ab-k" class="select" data-change="ab-f"><option value="">Semua Kategori</option>${KATEGORI.map(k => `<option ${f.kat === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div><div id="ab-table">${beritaTableHtml()}</div>`;
}
PAGES['a-berita'] = { mode: 'admin', nav: 'a-berita', aTitle: 'Berita', title: () => 'Kelola Berita', deps: ['berita'], render: pageABerita };
INP['ab-q'] = debounce(el => { S.f.aBerita.q = el.value; $('#ab-table').innerHTML = beritaTableHtml(); }, 120);
CHG['ab-f'] = el => { S.f.aBerita.kat = el.value; $('#ab-table').innerHTML = beritaTableHtml(); };
ACT['ab-tab'] = el => { S.f.aBerita.tab = el.dataset.k; refreshABerita(); };
ACT['ab-del'] = el => { const n = S.admin.berita.find(x => String(x.ID) === el.dataset.id); if (n) deleteEntity('Berita', 'berita', n.ID, n.Judul); };
ACT['ab-toggle'] = el => {
  const n = S.admin.berita.find(x => String(x.ID) === el.dataset.id); if (!n) return;
  saveEntity('Berita', 'berita', Object.assign({}, n, { Status: n.Status === 'Terbit' ? 'Draf' : 'Terbit' }), null);
};
function previewBeritaModal(n) {
  openModal({
    title: 'Pratinjau Berita', size: 'lg', body: `<article class="article" style="max-width:none"><div class="meta-line"><span class="pill pill-${esc(n.Kategori)}">${esc(n.Kategori)}</span><span class="pill pill-${esc(n.Status)}">${esc(n.Status)}</span><span class="it">${icon('calendar', 'i-14')}${fmtDate(n.Tanggal)}</span></div><h1 style="font-size:30px">${esc(n.Judul)}</h1>
    ${n.CoverUrl ? `<div class="media cover"><img src="${esc(sized(n.CoverUrl, 1000))}" alt=""></div>` : ''}<div class="prose">${cleanHtml(n.Isi) || '<p class="hint">(Isi berita kosong)</p>'}</div></article>`
  });
}
ACT['ab-preview'] = el => { const n = S.admin.berita.find(x => String(x.ID) === el.dataset.id); if (n) previewBeritaModal(n); };

// ── Editor berita ──
function pageBeritaEdit(params) {
  const old = params.id ? S.admin.berita.find(n => String(n.ID) === String(params.id)) : null;
  const n = old || { Judul: '', Ringkasan: '', Isi: '', Kategori: 'Kegiatan', Tanggal: todayISO(), Status: 'Draf', CoverUrl: '' };
  const btn = (c, ic, t, extra = '') => `<button type="button" class="${c}" ${extra}>${ic}</button>`;
  return adminHead(old ? 'Ubah Berita' : 'Tulis Berita', '', `<button type="button" class="btn btn-ghost btn-sm" data-go="a-berita">${icon('arrow-left', 'i-16')} Kembali</button>`) +
    `<form id="berita-form" data-form="berita" novalidate><div class="split editor"><div class="card card-lg card-pad">
      ${fld({ label: 'Judul Berita', name: 'Judul', value: n.Judul, req: true, attrs: 'maxlength="140" style="font-size:18px;font-weight:600"' })}
      ${fld({ label: 'Ringkasan', name: 'Ringkasan', type: 'textarea', rows: 2, value: n.Ringkasan, attrs: 'maxlength="260"', hint: 'Kosongkan untuk dibuat otomatis dari awal isi berita.' })}
      <div class="field" data-field="Isi"><label id="rte-l">Isi Berita <span class="req" aria-hidden="true">*</span></label>
        <div class="rte-bar" role="toolbar" aria-label="Format teks">
          <button type="button" data-act="rte" data-cmd="bold" aria-label="Tebal" title="Tebal">${icon('bold', 'i-16')}</button><button type="button" data-act="rte" data-cmd="italic" aria-label="Miring" title="Miring">${icon('italic', 'i-16')}</button>
          <button type="button" data-act="rte" data-cmd="h2" aria-label="Sub judul" title="Sub judul">${icon('heading-2', 'i-16')}</button><button type="button" data-act="rte" data-cmd="ul" aria-label="Daftar poin" title="Daftar poin">${icon('list', 'i-16')}</button>
          <button type="button" data-act="rte" data-cmd="ol" aria-label="Daftar bernomor" title="Daftar bernomor">${icon('list-ordered', 'i-16')}</button><button type="button" data-act="rte" data-cmd="quote" aria-label="Kutipan" title="Kutipan">${icon('text-quote', 'i-16')}</button>
          <button type="button" data-act="rte" data-cmd="link" aria-label="Tautan" title="Tautan">${icon('link', 'i-16')}</button></div>
        <div class="rte" id="rte" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="rte-l" data-ph="Tulis isi berita di sini…">${cleanHtml(n.Isi)}</div><span class="err" role="alert" hidden></span></div></div>
      <aside class="stack-sm"><div class="card card-lg card-pad"><h3 style="font-size:16px;font-family:var(--font-body);margin-bottom:12px">Publikasi</h3>${fld({ label: 'Status', name: 'Status', value: n.Status, options: STATUS_BERITA })}${fld({ label: 'Tanggal', name: 'Tanggal', type: 'date', value: n.Tanggal })}</div>
        <div class="card card-lg card-pad"><h3 style="font-size:16px;font-family:var(--font-body);margin-bottom:12px">Kategori</h3>${fld({ label: 'Kategori', name: 'Kategori', value: n.Kategori, options: KATEGORI })}</div>
        <div class="card card-lg card-pad"><h3 style="font-size:16px;font-family:var(--font-body);margin-bottom:12px">Gambar Sampul</h3>${uploaderHtml({ name: 'cover', url: n.CoverUrl, wide: true, ph: 'image', label: 'Unggah Gambar', max: 1400 })}</div></aside></div>
      <div class="bar-actions"><button type="button" class="btn btn-ghost" data-go="a-berita">Batal</button><button type="submit" class="btn btn-outline" data-st="">${icon('save', 'i-16')} Simpan</button><button type="submit" class="btn btn-primary" data-st="Terbit">${icon('cloud-upload', 'i-16')} Terbitkan</button></div></form>`;
}
PAGES['a-berita-edit'] = { mode: 'admin', nav: 'a-berita', aTitle: 'Editor Berita', title: () => 'Editor Berita', param: true, always: true, noRerender: true, deps: [], render: pageBeritaEdit };
document.addEventListener('mousedown', e => { if (e.target.closest('.rte-bar button')) e.preventDefault(); });
document.addEventListener('paste', e => { if (e.target.closest && e.target.closest('#rte')) { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); } });
let savedRange = null;
ACT.rte = el => {
  const cmd = el.dataset.cmd, ed = $('#rte'); ed.focus();
  const map = { bold: ['bold'], italic: ['italic'], ul: ['insertUnorderedList'], ol: ['insertOrderedList'], h2: ['formatBlock', 'H2'], quote: ['formatBlock', 'BLOCKQUOTE'] };
  if (map[cmd]) { document.execCommand(map[cmd][0], false, map[cmd][1] || null); return; }
  if (cmd === 'link') {
    const sel = getSelection(); savedRange = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    const m = openModal({ title: 'Sisipkan Tautan', size: 'sm', body: `<form id="link-form" data-form="link" novalidate>${fld({ label: 'Alamat tautan (URL)', name: 'url', type: 'url', req: true, value: 'https://', hint: 'Harus diawali http:// atau https://' })}</form>`, foot: modalFoot('link-form', 'Pasang') });
    FORMS.link = f => {
      const u = f.url.value.trim(); if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(u)) { setErr(f, 'url', 'Masukkan URL yang valid, diawali https://'); return; }
      m.close(); ed.focus();
      if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); }
      if (getSelection().isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(u)}">${esc(u)}</a>`); else document.execCommand('createLink', false, u);
    };
  }
};
FORMS.berita = (f, e) => {
  clearErrs(f);
  const old = S.route.params.id ? S.admin.berita.find(n => String(n.ID) === String(S.route.params.id)) : null;
  const st = (e && e.submitter && e.submitter.dataset.st) || f.Status.value;
  const isi = cleanHtml($('#rte').innerHTML).trim(), judul = f.Judul.value.trim();
  let bad = false;
  if (!judul) { setErr(f, 'Judul', 'Judul berita wajib diisi.'); bad = true; }
  if (st === 'Terbit' && textOf(isi).length < 10) { const w = $('[data-field="Isi"] .err', f); w.hidden = false; w.innerHTML = icon('circle-alert', 'i-14') + 'Isi berita terlalu pendek untuk diterbitkan.'; bad = true; }
  if (bad) { const t = $('[aria-invalid=true]', f); t ? t.focus() : $('#rte').focus(); return; }
  const rec = {
    ID: old ? old.ID : uuid(), Judul: judul, Slug: old ? old.Slug : slugify(judul), Isi: isi, Ringkasan: f.Ringkasan.value.trim() || textOf(isi).slice(0, 180),
    Kategori: f.Kategori.value, CoverUrl: old ? old.CoverUrl : '', Tanggal: f.Tanggal.value || todayISO(), Penulis: old ? old.Penulis : S.user.Nama, Status: st
  };
  const img = imgOf(f); saveEntity('Berita', 'berita', rec, img); go('a-berita');
};

// ════════════════════════════════════════════════════════
// BAGIAN 22: PROFIL, VISI & MISI
// ════════════════════════════════════════════════════════
const iconOptions = cur => ICON_CHOICES.map(c => `<option value="${c[0]}" ${c[0] === cur ? 'selected' : ''}>${c[1]}</option>`).join('');
function repRow(kind, v = {}, i = 0) {
  const del = `<button type="button" class="btn-icon" data-act="rep-del" aria-label="Hapus baris">${icon('trash-2', 'i-16')}</button>`;
  const ip = cur => `<div class="icon-pick"><span class="pv">${icon(cur)}</span><select class="select" name="icon" aria-label="Ikon" data-change="rep-icon">${iconOptions(cur)}</select></div>`;
  if (kind === 'misi') return `<div class="r"><span class="no tabnum">${i + 1}</span><textarea class="textarea" rows="2" name="misi" aria-label="Misi ${i + 1}" maxlength="300">${esc(v.t || '')}</textarea>${del}</div>`;
  if (kind === 'fasilitas') return `<div class="r" style="flex-wrap:wrap">${ip(v.icon || 'school')}<input class="input" name="angka" aria-label="Angka" placeholder="6" style="max-width:90px" maxlength="8" value="${esc(v.angka || '')}"><input class="input" name="label" aria-label="Label" placeholder="Ruang Kelas" value="${esc(v.label || '')}" maxlength="40">${del}</div>`;
  return `<div class="r" style="flex-wrap:wrap">${ip(v.icon || 'star')}<input class="input" name="judul" aria-label="Judul" placeholder="Judul singkat" value="${esc(v.judul || '')}" maxlength="40">${del}</div>`;
}
const REPMAX = { misi: 12, keunggulan: 5, tataNilai: 4, fasilitas: 4 };
const repBlock = (kind, title, arr, hint) => `<div class="card card-lg card-pad" style="margin-bottom:16px"><h3 style="font-size:17px;font-family:var(--font-body);margin-bottom:4px">${title}</h3><p class="hint" style="margin-bottom:12px">${hint}</p><div class="rep" data-rep="${kind}">${arr.map((v, i) => repRow(kind, kind === 'misi' ? { t: v } : v, i)).join('')}</div><button type="button" class="btn btn-ghost btn-sm" data-act="rep-add" data-rep="${kind}">${icon('plus', 'i-16')} Tambah</button></div>`;
ACT['rep-add'] = el => {
  const k = el.dataset.rep, box = $(`[data-rep="${k}"]`); if (box.children.length >= REPMAX[k]) { toast(`Maksimal ${REPMAX[k]} baris.`, 'warning'); return; }
  box.insertAdjacentHTML('beforeend', repRow(k, {}, box.children.length)); const last = box.lastElementChild; const f = $('input,textarea', last); f && f.focus();
};
ACT['rep-del'] = el => { const r = el.closest('.r'), box = r.parentElement; r.remove(); if (box.dataset.rep === 'misi') $$('.no', box).forEach((n, i) => { n.textContent = i + 1; }); };
CHG['rep-icon'] = el => { const pv = el.parentElement.querySelector('.pv'); pv.innerHTML = icon(el.value); };

function pageAProfil() {
  const p = S.admin.profil, tab = S.f.aProfilTab;
  const tabs = [['identitas', 'Identitas & Kontak'], ['sejarah', 'Sejarah & Sambutan'], ['visi', 'Visi & Misi'], ['unggul', 'Keunggulan & Angka']];
  const panel = (k, html) => `<div data-panel="${k}" ${tab === k ? '' : 'hidden'}>${html}</div>`;
  return adminHead('Profil & Visi Misi', 'Informasi yang tampil pada halaman Profil, Visi & Misi, dan Beranda.') +
    `<form id="profil-form" data-form="profil" novalidate><div class="tabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" class="tab ${tab === t[0] ? 'on' : ''}" aria-selected="${tab === t[0]}" data-act="pf-tab" data-k="${t[0]}">${t[1]}</button>`).join('')}</div>
    <div class="card card-lg card-pad">${panel('identitas', `<div class="form-grid two">${fld({ label: 'Nama Resmi Sekolah', name: 'namaResmi', value: p.namaResmi, attrs: 'maxlength="120"' })}${fld({ label: 'NPSN', name: 'npsn', value: p.npsn, attrs: 'maxlength="20" inputmode="numeric"' })}${fld({ label: 'Nama Kepala Sekolah', name: 'kepsekNama', value: p.kepsekNama, attrs: 'maxlength="100"' })}
      ${fld({ label: 'Jumlah Siswa', name: 'jumlahSiswa', type: 'number', value: p.jumlahSiswa, attrs: 'min="0" inputmode="numeric"' })}${fld({ label: 'Tahun Berdiri', name: 'tahunBerdiri', type: 'number', value: p.tahunBerdiri, attrs: 'min="1800" max="2100" inputmode="numeric"' })}${fld({ label: 'Telepon', name: 'telepon', value: p.telepon, attrs: 'maxlength="40"' })}</div>
      <div class="form-grid two">${fld({ label: 'Nomor WhatsApp', name: 'whatsapp', type: 'tel', value: p.whatsapp, attrs: 'inputmode="tel" maxlength="25" placeholder="08xxxxxxxxxx"', hint: 'Tombol "Hubungi Kami" membuka chat WhatsApp ke nomor ini. Kosongkan bila tidak dipakai.' })}${fld({ label: 'Pesan Awal WhatsApp', name: 'waPesan', value: p.waPesan, attrs: 'maxlength="200"', hint: 'Kosongkan untuk pesan standar.' })}</div>
      ${fld({ label: 'Alamat', name: 'alamat', type: 'textarea', rows: 2, value: p.alamat, attrs: 'maxlength="250"' })}${fld({ label: 'Email', name: 'email', type: 'email', value: p.email, attrs: 'maxlength="100"' })}
      ${fld({ label: 'Tautan Peta (URL embed Google Maps)', name: 'mapUrl', type: 'textarea', rows: 2, value: p.mapUrl, hint: 'Google Maps → Bagikan → Sematkan peta → salin isi src="…". Harus diawali https://www.google.com/maps/embed', attrs: 'maxlength="600"' })}
      <div class="form-grid three">${fld({ label: 'Facebook', name: 'facebook', type: 'url', value: p.facebook, attrs: 'placeholder="https://…"' })}${fld({ label: 'Instagram', name: 'instagram', type: 'url', value: p.instagram, attrs: 'placeholder="https://…"' })}${fld({ label: 'YouTube', name: 'youtube', type: 'url', value: p.youtube, attrs: 'placeholder="https://…"' })}</div>`)}
    ${panel('sejarah', `${fld({ label: 'Subjudul Beranda', name: 'heroSubjudul', value: p.heroSubjudul, attrs: 'maxlength="200"', hint: 'Kalimat di bawah judul utama pada Beranda.' })}${fld({ label: 'Judul Sambutan', name: 'sambutanJudul', value: p.sambutanJudul, attrs: 'maxlength="120"' })}${fld({ label: 'Sambutan Kepala Sekolah', name: 'sambutan', type: 'textarea', rows: 4, value: p.sambutan, attrs: 'maxlength="1200"' })}${fld({ label: 'Sejarah Singkat', name: 'sejarah', type: 'textarea', rows: 8, value: p.sejarah, attrs: 'maxlength="4000"', hint: 'Pisahkan paragraf dengan satu baris kosong.' })}`)}
    ${panel('visi', `${fld({ label: 'Visi', name: 'visi', type: 'textarea', rows: 3, value: p.visi, attrs: 'maxlength="500"' })}${repBlock('misi', 'Misi Sekolah', p.misi || [], 'Maksimal 12 butir misi.')}`)}
    ${panel('unggul', `${repBlock('keunggulan', 'Keunggulan Sekolah', p.keunggulan || [], 'Tampil sebagai baris ikon di Beranda (maks. 5).')}${repBlock('tataNilai', 'Tata Nilai Sekolah', p.tataNilai || [], 'Tampil di halaman Visi & Misi (maks. 4).')}${repBlock('fasilitas', 'Angka Fasilitas', p.fasilitas || [], 'Tampil pada pita angka di Beranda (maks. 4).')}`)}</div>
    <div class="bar-actions"><button type="button" class="btn btn-ghost" data-act="pf-reset">Batalkan</button><button type="submit" class="btn btn-primary">${icon('save', 'i-16')} Simpan Perubahan</button></div></form>`;
}
PAGES['a-profil'] = { mode: 'admin', nav: 'a-profil', aTitle: 'Profil & Visi Misi', title: () => 'Profil & Visi Misi', deps: ['profil'], render: pageAProfil };
ACT['pf-tab'] = el => { S.f.aProfilTab = el.dataset.k; $$('#profil-form .tab').forEach(t => { const on = t.dataset.k === el.dataset.k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); }); $$('#profil-form [data-panel]').forEach(p => { p.hidden = p.dataset.panel !== el.dataset.k; }); };
ACT['pf-reset'] = () => { delete S.rendered['a-profil']; rerender(); toast('Perubahan dibatalkan.', 'info', 1800); };
FORMS.profil = f => {
  clearErrs(f); let bad = false;
  const v = n => f[n].value.trim();
  const wa = normWa(v('whatsapp'));
  if (wa === null) { setErr(f, 'whatsapp', 'Nomor tidak valid. Contoh: 081234567890'); bad = true; }
  const map = v('mapUrl');
  if (map && !/^https:\/\/(www\.)?(google\.com\/maps|maps\.google\.com)\//i.test(map)) { setErr(f, 'mapUrl', 'Gunakan URL embed Google Maps (https://www.google.com/maps/embed?...).'); bad = true; }
  ['facebook', 'instagram', 'youtube'].forEach(k => { if (v(k) && !/^https?:\/\//i.test(v(k))) { setErr(f, k, 'Tautan harus diawali https://'); bad = true; } });
  if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) { setErr(f, 'email', 'Format email tidak valid.'); bad = true; }
  if (bad) { const t = $('[aria-invalid=true]', f); const pn = t.closest('[data-panel]'); if (pn) ACT['pf-tab']({ dataset: { k: pn.dataset.panel } }); t.focus(); return; }
  const rows = k => $$(`[data-rep="${k}"] .r`, f);
  const payload = {};
  ['namaResmi', 'npsn', 'kepsekNama', 'jumlahSiswa', 'tahunBerdiri', 'telepon', 'alamat', 'email', 'mapUrl', 'waPesan', 'facebook', 'instagram', 'youtube', 'heroSubjudul', 'sambutanJudul', 'sambutan', 'sejarah', 'visi'].forEach(k => { payload[k] = v(k); });
  payload.whatsapp = wa || '';
  payload.misi = rows('misi').map(r => $('textarea', r).value.trim()).filter(Boolean);
  ['keunggulan', 'tataNilai'].forEach(k => { payload[k] = rows(k).map(r => ({ icon: $('select', r).value, judul: $('[name=judul]', r).value.trim() })).filter(x => x.judul); });
  payload.fasilitas = rows('fasilitas').map(r => ({ icon: $('select', r).value, angka: $('[name=angka]', r).value.trim(), label: $('[name=label]', r).value.trim() })).filter(x => x.label);
  const old = clone(S.admin.profil);
  optimistic({
    apply() { Object.assign(S.admin.profil, payload); afterDataChange('profil', { noPage: true }); },
    rollback() { S.admin.profil = old; afterDataChange('profil'); },
    request: () => api('saveProfil', S.token, payload), okMessage: 'Profil sekolah disimpan.'
  });
};

// ════════════════════════════════════════════════════════
// BAGIAN 23: PENGATURAN IDENTITAS & TAMPILAN (Admin)
// ════════════════════════════════════════════════════════
const COLOR_LABELS = {
  colorPrimary: 'Warna Utama', colorAccent: 'Warna Aksen', colorPrimaryDark: 'Warna Utama Gelap',
  colorBackground: 'Latar Halaman', colorSurface: 'Latar Seksi', colorText: 'Teks', colorHeader: 'Header / Menu', colorFooter: 'Footer', colorButton: 'Tombol', colorCard: 'Kartu'
};
const pickSettings = s => { const o = { appName: s.appName, tagline: s.tagline }; Object.keys(COLOR_DEFAULTS).forEach(k => { o[k] = isHex(s[k]) ? s[k].toUpperCase() : COLOR_DEFAULTS[k]; }); return o; };
const colorField = (k, val) => `<div class="color-field"><input type="color" value="${val}" data-input="color" data-k="${k}" aria-label="${COLOR_LABELS[k]}"><div class="tx"><label for="hx_${k}">${COLOR_LABELS[k]}</label><input id="hx_${k}" type="text" value="${val}" maxlength="7" spellcheck="false" autocomplete="off" data-input="color-hex" data-k="${k}"></div></div>`;
function contrastRows(d) {
  const rows = [
    ['Teks pada latar halaman', contrast(d.colorText, d.colorBackground), 4.5], ['Teks pada kartu', contrast(d.colorText, d.colorCard), 4.5], ['Teks pada latar seksi', contrast(d.colorText, d.colorSurface), 4.5],
    ['Warna utama sebagai teks/tautan', contrast(d.colorPrimary, d.colorBackground), 4.5], ['Teks tombol', contrast(onColor(d.colorButton), d.colorButton), 4.5], ['Teks pada header', contrast(onColor(d.colorHeader), d.colorHeader), 4.5]
  ];
  return rows;
}
function contrastHtml(d) {
  const rows = contrastRows(d), bad = rows.filter(r => r[1] < r[2]);
  return (bad.length ? `<div class="alert warning" role="alert">${icon('triangle-alert')}<span>Kontras teks dan latar terlalu rendah pada: ${bad.map(b => esc(b[0])).join('; ')}. Teks bisa sulit dibaca.</span></div>` : `<div class="alert success">${icon('circle-check')}<span>Kontras warna memenuhi standar keterbacaan (WCAG AA).</span></div>`) +
    `<div class="contrast">${rows.map(r => `<div class="row ${r[1] >= r[2] ? 'ok' : 'bad'}">${icon(r[1] >= r[2] ? 'circle-check' : 'triangle-alert', 'i-16')}<span>${r[0]}: <b class="tabnum">${r[1].toFixed(1)}:1</b></span></div>`).join('')}</div>`;
}
function livePreview(d) {
  const s = S.admin.settings, lg = s.logo64 || s.logo192 || s.logoUrl;
  return `<div class="live" style="${themeVars(d)}"><div class="lv-top">${icon('map-pin', 'i-14')} Alamat sekolah · (0294) 555-0192</div>
    <div class="lv-head">${lg ? `<img src="${esc(lg)}" alt="">` : `<span class="lg"></span>`}<span class="nm">${esc(d.appName || 'Nama Aplikasi')}</span><span class="lv-btn">Hubungi Kami</span></div>
    <div class="lv-hero"><b>Selamat Datang di <i>${esc(d.appName || 'Nama Aplikasi')}</i></b><span>${esc(d.tagline)}</span><span style="margin-top:6px"><span class="lv-btn" style="display:inline-block">Profil Sekolah</span></span></div>
    <div class="lv-cards"><div class="lv-card"><span class="dot"></span><b>Kartu</b><span class="ac"></span></div><div class="lv-card"><span class="dot"></span><b>Prestasi</b><span class="ac"></span></div></div><div class="lv-foot">© ${new Date().getFullYear()} ${esc(d.appName || '')}</div></div>`;
}
function pageASettings() {
  const d = S.setKeep && S.setDraft ? S.setDraft : (S.setDraft = pickSettings(S.admin.settings)); S.setKeep = false;
  const s = S.admin.settings;
  const logoImg = (u, sz) => u ? `<img src="${esc(u)}" width="${sz}" height="${sz}" alt="" style="border-radius:6px;object-fit:cover">` : `<span style="width:${sz}px;height:${sz}px;border-radius:6px;background:var(--primary-tint);display:flex;align-items:center;justify-content:center;color:var(--text2)">${icon('image', 'i-16')}</span>`;
  return adminHead('Pengaturan', 'Ubah identitas, logo, dan warna tampilan website. Perubahan berlaku di seluruh situs.') +
    `<div class="split settings"><div class="stack">
      <div class="card card-lg card-pad"><h3 style="font-size:18px;margin-bottom:14px">Identitas Aplikasi</h3>${fld({ label: 'Nama Aplikasi', name: 'appName', value: d.appName, req: true, attrs: 'maxlength="60" data-input="set-field" data-k="appName"', hint: 'Tampil di header, judul tab browser, beranda, dan footer.' })}${fld({ label: 'Slogan', name: 'tagline', value: d.tagline, attrs: 'maxlength="100" data-input="set-field" data-k="tagline"' })}</div>
      <div class="card card-lg card-pad"><h3 style="font-size:18px;margin-bottom:4px">Logo</h3><p class="hint" style="margin-bottom:14px">Unggah satu gambar; thumbnail 512, 192, dan 64 piksel dibuat otomatis di browser.</p>
        <div class="thumbs" id="logo-thumbs"><figure>${logoImg(s.logo512, 96)}<figcaption>512 px</figcaption></figure><figure>${logoImg(s.logo192, 64)}<figcaption>192 px</figcaption></figure><figure>${logoImg(s.logo64, 40)}<figcaption>64 px (favicon)</figcaption></figure></div>
        <div class="quick" style="margin-top:16px"><button type="button" class="btn btn-primary btn-sm" data-act="logo-change">${icon('upload', 'i-16')} ${s.logoUrl ? 'Ganti Logo' : 'Unggah Logo'}</button>${s.logoUrl ? `<button type="button" class="btn btn-ghost btn-sm" data-act="logo-del">${icon('trash-2', 'i-16')} Hapus Logo</button>` : ''}</div></div>
      <div class="card card-lg card-pad"><h3 style="font-size:18px;margin-bottom:14px">Foto Beranda</h3>
        <div class="label" style="margin-bottom:8px">Foto sampul beranda</div>${uploaderHtml({ name: 'hero', url: s.heroUrl, wide: true, ph: 'image', label: 'Ganti Foto', max: 1600, immediate: 'heroUrl' })}${s.heroUrl ? `<button type="button" class="btn btn-ghost btn-sm" style="margin-top:8px" data-act="set-img-del" data-k="heroUrl">Hapus foto sampul</button>` : ''}
        <div class="label" style="margin:18px 0 8px">Foto sambutan kepala sekolah / gedung</div>${uploaderHtml({ name: 'welcome', url: s.welcomeUrl, wide: true, ph: 'school', label: 'Ganti Foto', max: 1200, immediate: 'welcomeUrl' })}${s.welcomeUrl ? `<button type="button" class="btn btn-ghost btn-sm" style="margin-top:8px" data-act="set-img-del" data-k="welcomeUrl">Hapus foto sambutan</button>` : ''}</div>
      <div class="card card-lg card-pad"><h3 style="font-size:18px;margin-bottom:14px">Warna Identitas</h3><div class="color-grid">${['colorPrimary', 'colorPrimaryDark', 'colorAccent'].map(k => colorField(k, d[k])).join('')}</div>
        <h3 style="font-size:18px;margin:22px 0 14px">Warna Desain</h3><div class="color-grid">${['colorBackground', 'colorSurface', 'colorText', 'colorHeader', 'colorFooter', 'colorButton', 'colorCard'].map(k => colorField(k, d[k])).join('')}</div></div></div>
      <aside class="sticky-col stack-sm"><div class="card card-lg card-pad"><h3 style="font-size:18px;margin-bottom:12px">Pratinjau Langsung</h3><div id="live">${livePreview(d)}</div><div id="contrast">${contrastHtml(d)}</div></div></aside></div>
    <div class="bar-actions"><button type="button" class="btn btn-ghost" data-act="set-default">${icon('rotate-ccw', 'i-16')} Kembalikan ke Bawaan</button><button type="button" class="btn btn-ghost" data-act="set-cancel">Batalkan</button><button type="button" class="btn btn-primary" data-act="set-save">${icon('save', 'i-16')} Simpan</button></div>`;
}
PAGES['a-pengaturan'] = { mode: 'admin', nav: 'a-pengaturan', aTitle: 'Pengaturan', title: () => 'Pengaturan', role: ['admin'], deps: ['settings'], render: pageASettings };
const updateLive = () => { $('#live').innerHTML = livePreview(S.setDraft); $('#contrast').innerHTML = contrastHtml(S.setDraft); };
INP['set-field'] = el => { S.setDraft[el.dataset.k] = el.value; updateLive(); };
INP.color = el => { const k = el.dataset.k; S.setDraft[k] = el.value.toUpperCase(); $('#hx_' + k).value = S.setDraft[k]; updateLive(); };
INP['color-hex'] = el => {
  let v = el.value.trim(); if (v && v[0] !== '#') v = '#' + v;
  if (isHex(v)) { const k = el.dataset.k; S.setDraft[k] = v.toUpperCase(); const c = $(`input[type=color][data-k="${k}"]`); c && (c.value = v.toLowerCase()); updateLive(); }
};
ACT['set-cancel'] = () => { S.setKeep = false; delete S.rendered['a-pengaturan']; rerender(); toast('Perubahan dibatalkan.', 'info', 1800); };
ACT['set-default'] = () => { S.setDraft = Object.assign({}, S.setDraft, COLOR_DEFAULTS); S.setKeep = true; delete S.rendered['a-pengaturan']; rerender(); toast('Warna dikembalikan ke bawaan. Klik Simpan untuk menerapkan.', 'info', 3500); };
ACT['set-save'] = () => {
  const d = S.setDraft; const f = $('#pg-a-pengaturan');
  if (!String(d.appName || '').trim()) { setErr(f, 'appName', 'Nama aplikasi wajib diisi.'); $('#pg-a-pengaturan [name=appName]').focus(); return; }
  const bad = Object.keys(COLOR_DEFAULTS).filter(k => !isHex(d[k]));
  if (bad.length) { toast('Kode warna tidak valid: ' + bad.map(k => COLOR_LABELS[k]).join(', '), 'error'); return; }
  const payload = {}; Object.keys(d).forEach(k => { payload[k] = k === 'appName' || k === 'tagline' ? String(d[k]).trim() : d[k].toUpperCase(); });
  const old = clone(S.admin.settings);
  optimistic({
    apply() { Object.assign(S.admin.settings, payload); afterDataChange('settings', { noPage: true }); },
    rollback() { S.admin.settings = old; afterDataChange('settings'); },
    request: () => api('saveSettings', S.token, payload), okMessage: 'Pengaturan disimpan dan diterapkan.'
  });
};
function saveSettingImage(key, img) {
  const old = S.admin.settings[key];
  optimistic({
    apply() { S.admin.settings[key] = img ? img.dataUrl : ''; afterDataChange('settings', { noPage: true }); },
    rollback() { S.admin.settings[key] = old; afterDataChange('settings', { noPage: true }); },
    onSuccess(r) { S.admin.settings[key] = r.data.url; afterDataChange('settings', { noPage: true }); },
    request: () => api('saveSettingImage', S.token, key, imgPayload(img)), okMessage: img ? 'Foto disimpan.' : 'Foto dihapus.'
  });
}
ACT['set-img-del'] = async el => {
  if (!await confirmDialog({ title: 'Hapus Foto', message: 'Hapus foto ini dari website?', confirmText: 'Hapus', danger: true })) return;
  saveSettingImage(el.dataset.k, null); S.setKeep = true; delete S.rendered['a-pengaturan']; rerender();
};

// ── Logo dengan konsep thumbnail (crop + 3 ukuran otomatis) ──
ACT['logo-change'] = () => {
  const st = { im: null, file: null, zoom: 1, ox: 0, oy: 0 };
  const m = openModal({
    title: 'Logo Aplikasi', size: 'lg', staticBack: true,
    body: `<div class="cropper"><canvas class="main" width="512" height="512" aria-label="Area potong logo"></canvas><input type="range" min="1" max="3" step="0.01" value="1" aria-label="Perbesar" disabled>
      <button type="button" class="btn btn-ghost btn-sm" data-act="logo-pick">${icon('upload', 'i-16')} Pilih Gambar</button><input type="file" accept="image/jpeg,image/png,image/webp" hidden id="logo-file">
      <span class="hint" style="text-align:center">Geser untuk mengatur posisi, gunakan penggeser untuk memperbesar. Disarankan gambar persegi.</span>
      <div class="thumbs" style="justify-content:center"><figure><canvas width="96" height="96" data-sz="96"></canvas><figcaption>512 px</figcaption></figure><figure><canvas width="64" height="64" data-sz="64"></canvas><figcaption>192 px</figcaption></figure><figure><canvas width="32" height="32" data-sz="32"></canvas><figcaption>64 px (favicon)</figcaption></figure></div></div>`,
    foot: `<button type="button" class="btn btn-ghost" data-modal-close>Batal</button><button type="button" class="btn btn-primary" id="logo-save" disabled>${icon('save', 'i-16')} Simpan Logo</button>`
  });
  const main = $('canvas.main', m.el), cx = main.getContext && main.getContext('2d'), range = $('input[type=range]', m.el);
  if (!cx) { m.close(); toast('Browser ini tidak mendukung pengolahan gambar logo.', 'error'); return; }
  const draw = () => {
    cx.clearRect(0, 0, 512, 512);
    if (st.im) {
      const base = 512 / Math.min(st.im.naturalWidth, st.im.naturalHeight), sc = base * st.zoom, w = st.im.naturalWidth * sc, h = st.im.naturalHeight * sc;
      st.ox = Math.min(0, Math.max(512 - w, st.ox)); st.oy = Math.min(0, Math.max(512 - h, st.oy));
      cx.drawImage(st.im, st.ox, st.oy, w, h);
    }
    $$('canvas[data-sz]', m.el).forEach(c => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(main, 0, 0, 512, 512, 0, 0, c.width, c.height); });
  };
  const center = () => { const base = 512 / Math.min(st.im.naturalWidth, st.im.naturalHeight), sc = base * st.zoom; st.ox = (512 - st.im.naturalWidth * sc) / 2; st.oy = (512 - st.im.naturalHeight * sc) / 2; };
  m.el.addEventListener('click', e => { if (e.target.closest('[data-act="logo-pick"]')) $('#logo-file', m.el).click(); });
  $('#logo-file', m.el).addEventListener('change', e => {
    const file = e.target.files[0]; if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('Format gambar harus JPG, PNG, atau WebP.', 'error'); return; }
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { st.im = im; st.file = file; st.zoom = 1; range.value = 1; range.disabled = false; center(); draw(); $('#logo-save', m.el).disabled = false; URL.revokeObjectURL(url); };
    im.onerror = () => toast('Gambar tidak dapat dibaca.', 'error'); im.src = url;
  });
  range.addEventListener('input', () => {
    if (!st.im) return; const old = st.zoom, z = num(range.value);
    const cxm = 256 - st.ox, cym = 256 - st.oy; st.ox = 256 - cxm * z / old; st.oy = 256 - cym * z / old; st.zoom = z; draw();
  });
  let drag = null;
  main.addEventListener('pointerdown', e => { if (!st.im) return; drag = { x: e.clientX, y: e.clientY, ox: st.ox, oy: st.oy }; main.setPointerCapture(e.pointerId); main.style.cursor = 'grabbing'; });
  main.addEventListener('pointermove', e => { if (!drag) return; const k = 512 / main.getBoundingClientRect().width; st.ox = drag.ox + (e.clientX - drag.x) * k; st.oy = drag.oy + (e.clientY - drag.y) * k; draw(); });
  const end = () => { drag = null; main.style.cursor = 'grab'; };
  main.addEventListener('pointerup', end); main.addEventListener('pointercancel', end);
  draw();
  $('#logo-save', m.el).addEventListener('click', async () => {
    if (!st.im) return;
    const btn = $('#logo-save', m.el); busyBtn(btn, true, 'Memproses…');
    try {
      const png = (sz) => { const c = document.createElement('canvas'); c.width = c.height = sz; c.getContext('2d').drawImage(main, 0, 0, 512, 512, 0, 0, sz, sz); const u = c.toDataURL('image/png'); return { dataUrl: u, data: u.split(',')[1], mime: 'image/png', name: 'logo_' + sz }; };
      const orig = await compressImage(st.file, { max: 1024, keepAlpha: st.file.type !== 'image/jpeg' });
      orig.name = 'logo_asli';
      const t = { t512: png(512), t192: png(192), t64: png(64) };
      const old = { logoUrl: S.admin.settings.logoUrl, logo512: S.admin.settings.logo512, logo192: S.admin.settings.logo192, logo64: S.admin.settings.logo64 };
      m.close();
      optimistic({
        apply() { Object.assign(S.admin.settings, { logoUrl: orig.dataUrl, logo512: t.t512.dataUrl, logo192: t.t192.dataUrl, logo64: t.t64.dataUrl }); afterDataChange('settings', { noPage: true }); refreshLogoThumbs(); },
        rollback() { Object.assign(S.admin.settings, old); afterDataChange('settings', { noPage: true }); refreshLogoThumbs(); },
        onSuccess(r) { Object.assign(S.admin.settings, r.data); afterDataChange('settings', { noPage: true }); refreshLogoThumbs(); },
        request: () => api('saveLogo', S.token, { original: imgPayload(orig), t512: imgPayload(t.t512), t192: imgPayload(t.t192), t64: imgPayload(t.t64) }), okMessage: 'Logo diperbarui.'
      });
    } catch (e) { toast(e.message, 'error'); busyBtn(btn, false, 'Simpan Logo'); }
  });
};
function refreshLogoThumbs() { if (S.route.page === 'a-pengaturan') { S.setKeep = true; delete S.rendered['a-pengaturan']; rerender(); } }
ACT['logo-del'] = async () => {
  if (!await confirmDialog({ title: 'Hapus Logo', message: 'Hapus logo dan kembali ke logo bawaan?', confirmText: 'Hapus', danger: true })) return;
  const old = { logoUrl: S.admin.settings.logoUrl, logo512: S.admin.settings.logo512, logo192: S.admin.settings.logo192, logo64: S.admin.settings.logo64 };
  optimistic({
    apply() { Object.assign(S.admin.settings, { logoUrl: '', logo512: '', logo192: '', logo64: '' }); afterDataChange('settings', { noPage: true }); refreshLogoThumbs(); },
    rollback() { Object.assign(S.admin.settings, old); afterDataChange('settings', { noPage: true }); refreshLogoThumbs(); },
    request: () => api('removeLogo', S.token), okMessage: 'Logo dihapus.'
  });
};

// ════════════════════════════════════════════════════════
// BAGIAN 24: KELOLA PENGGUNA (Admin)
// ════════════════════════════════════════════════════════
function pageAUsers() {
  const l = (S.admin.pengguna || []).slice().sort((a, b) => a.Peran.localeCompare(b.Peran) || a.Nama.localeCompare(b.Nama));
  return adminHead('Pengguna', 'Kelola akun Admin dan Operator yang dapat masuk ke panel.', `<button type="button" class="btn btn-primary" data-act="user-add">${icon('plus', 'i-16')} Tambah Pengguna</button>`) +
    `<div class="table-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Status</th><th>Login Terakhir</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>${l.map(u => `<tr><td><div class="who">${avatar('', 36, u.Nama)}<span>${esc(u.Nama)}${S.user && String(u.ID) === String(S.user.ID) ? ' <span class="pill pill-primary">Anda</span>' : ''}</span></div></td><td>${esc(u.Username)}</td><td><span class="pill ${u.Peran === 'admin' ? 'pill-primary' : ''}">${u.Peran === 'admin' ? 'Admin' : 'Operator'}</span></td><td><span class="pill pill-${esc(u.Aktif)}">${u.Aktif === 'Ya' ? 'Aktif' : 'Nonaktif'}</span></td><td class="tabnum">${esc(u.LoginTerakhir || '—')}</td>
    <td><div class="acts"><button type="button" class="btn-icon sm" data-act="user-edit" data-id="${esc(u.ID)}" aria-label="Ubah ${esc(u.Nama)}">${icon('pencil', 'i-16')}</button></div></td></tr>`).join('') || emptyRow(6, 'Belum ada pengguna.')}</tbody></table></div>`;
}
PAGES['a-pengguna'] = { mode: 'admin', nav: 'a-pengguna', aTitle: 'Pengguna', title: () => 'Kelola Pengguna', role: ['admin'], deps: ['pengguna'], render: pageAUsers };
function openUserForm(id) {
  const old = id ? S.admin.pengguna.find(u => String(u.ID) === String(id)) : null, self = old && S.user && String(old.ID) === String(S.user.ID);
  const u = old || { Nama: '', Username: '', Peran: 'operator', Aktif: 'Ya' };
  const m = openModal({
    title: old ? 'Ubah Pengguna' : 'Tambah Pengguna',
    body: `<form id="user-form" data-form="user" novalidate>${fld({ label: 'Nama Lengkap', name: 'Nama', value: u.Nama, req: true, attrs: 'maxlength="80"' })}${fld({ label: 'Username', name: 'Username', value: u.Username, req: true, attrs: 'maxlength="60" autocapitalize="none" autocomplete="off"', hint: 'Huruf kecil, angka, titik, strip, atau @.' })}
      ${fld({ label: 'Peran', name: 'Peran', value: u.Peran, options: [{ v: 'operator', t: 'Operator (kelola konten)' }, { v: 'admin', t: 'Admin (akses penuh)' }], attrs: self ? 'disabled' : '' })}
      ${fld({ label: old ? 'Sandi Baru (opsional)' : 'Sandi Awal', name: 'Password', type: 'password', req: !old, hint: old ? 'Kosongkan jika tidak ingin mengganti sandi.' : 'Minimal 8 karakter.', attrs: 'autocomplete="new-password"' })}
      ${self ? '<p class="hint">Anda tidak dapat menonaktifkan atau menurunkan peran akun sendiri.</p>' : switchHtml('Aktif', 'Akun aktif', u.Aktif !== 'Tidak')}</form>`,
    foot: modalFoot('user-form')
  });
  FORMS.user = f => {
    clearErrs(f); let bad = false; const un = f.Username.value.trim().toLowerCase(), pw = f.Password.value;
    if (!f.Nama.value.trim()) { setErr(f, 'Nama', 'Nama wajib diisi.'); bad = true; }
    if (!/^[a-z0-9._@-]{3,60}$/.test(un)) { setErr(f, 'Username', 'Username 3–60 karakter: huruf kecil, angka, titik, strip, atau @.'); bad = true; }
    if ((S.admin.pengguna || []).some(x => x.Username.toLowerCase() === un && (!old || String(x.ID) !== String(old.ID)))) { setErr(f, 'Username', 'Username sudah dipakai.'); bad = true; }
    if ((!old || pw) && pw.length < 8) { setErr(f, 'Password', 'Sandi minimal 8 karakter.'); bad = true; }
    if (bad) { $('[aria-invalid=true]', f).focus(); return; }
    const rec = { ID: old ? old.ID : uuid(), Nama: f.Nama.value.trim(), Username: un, Peran: self ? u.Peran : f.Peran.value, Aktif: self ? 'Ya' : (f.Aktif.checked ? 'Ya' : 'Tidak'), Password: pw };
    const snap = old ? clone(old) : null, local = { ID: rec.ID, Nama: rec.Nama, Username: rec.Username, Peran: rec.Peran, Aktif: rec.Aktif, LoginTerakhir: old ? old.LoginTerakhir : '' };
    m.close();
    optimistic({
      apply() { upsertLocal('pengguna', local); bump('pengguna'); rerender(); },
      rollback() { snap ? upsertLocal('pengguna', snap) : removeLocal('pengguna', rec.ID); bump('pengguna'); rerender(); },
      onSuccess(r) { upsertLocal('pengguna', r.data); bump('pengguna'); rerender(); },
      request: () => api('saveUser', S.token, rec), okMessage: 'Pengguna disimpan.'
    });
  };
}
ACT['user-add'] = () => openUserForm();
ACT['user-edit'] = el => openUserForm(el.dataset.id);

// ════════════════════════════════════════════════════════
// BAGIAN 25: SINKRONISASI BERKALA ADMIN
// ════════════════════════════════════════════════════════
function adminResync() {
  if (document.hidden || !S.token || !S.admin || S.pending > 0) return;
  api('adminSync', S.token).then(r => {
    if (!r.success) { if (r.code === 'SESSION_EXPIRED') sessionExpired(); return; }
    if (S.pending > 0 || modalStack.length) return;
    const editing = S.route.page === 'a-berita-edit' || S.route.page === 'a-pengaturan';
    S.user = r.data.user; S.admin = r.data.admin; derivePub(); bump('guru', 'prestasi', 'berita', 'profil', 'pengguna');
    if (!editing) rerender();
  }).catch(() => { });
}

setInterval(adminResync, 5 * 60 * 1000);
