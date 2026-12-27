// ════════════════════════════════════════════════════════
// BAGIAN 8: EVENT TAMBAHAN (change / input) & DATA TURUNAN
// ════════════════════════════════════════════════════════
/** Alamat situs (untuk teks bagikan berita) — tanpa #hash dan ?query. */
const siteUrl = () => location.href.split('#')[0].split('?')[0];
const CHG = {}, INP = {};
document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && CHG[el.dataset.change]) CHG[el.dataset.change](el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-input]'); if (el && INP[el.dataset.input]) INP[el.dataset.input](el, e); });

const byDateDesc = (a, b) => String(b.Tanggal).localeCompare(String(a.Tanggal));
function derivePub() {
  const a = S.admin;
  S.pub = Object.assign({}, S.pub, {
    settings: a.settings, profil: a.profil,
    guru: a.guru.filter(g => g.Aktif === 'Ya').sort((x, y) => num(x.Urutan || 99) - num(y.Urutan || 99)),
    prestasi: a.prestasi.slice().sort((x, y) => num(y.Tahun) - num(x.Tahun)),
    berita: a.berita.filter(n => n.Status === 'Terbit').sort(byDateDesc)
  });
}
function derivePublicFromServer() { bump('guru', 'prestasi', 'berita', 'profil', 'settings'); }

/** Dipanggil setiap data berubah: tema, chrome, dan halaman aktif ikut diperbarui. */
function afterDataChange(...args) {
  let opts = {}; if (args.length && typeof args[args.length - 1] === 'object') opts = args.pop();
  const kinds = args;
  if (S.admin) derivePub();
  bump(...kinds);
  if (kinds.indexOf('settings') >= 0) applyTheme(S.pub.settings);
  if (kinds.indexOf('settings') >= 0 || kinds.indexOf('profil') >= 0) { renderPublicChrome(); renderAdminChrome(); }
  if (!opts.noPage && PAGES[S.route.page]) rerender();
}

// ════════════════════════════════════════════════════════
// BAGIAN 9: KERANGKA PUBLIK (top bar, header, drawer, footer)
// ════════════════════════════════════════════════════════
const NAV = [['home', 'Beranda'], ['profil', 'Profil'], ['visi', 'Visi & Misi'], ['guru', 'Guru & Tendik'], ['prestasi', 'Prestasi'], ['berita', 'Berita']];
const socialLinks = p => [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube']].filter(x => p[x[0]]).map(x => ({ k: x[0], label: x[1], url: p[x[0]] }));
const socHtml = (p, cls = '') => socialLinks(p).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" aria-label="${x.label} sekolah">${icon(x.k, cls || 'i-16')}</a>`).join('');

/** Nomor WhatsApp → format internasional (62…). Mengembalikan '' bila kosong, null bila tidak valid. */
function normWa(v) {
  const raw = String(v || '').trim(); if (!raw) return '';
  let d = raw.replace(/\D/g, ''); if (!d) return null;
  if (d[0] === '0') d = '62' + d.slice(1); else if (d[0] === '8') d = '62' + d;
  return /^\d{9,15}$/.test(d) ? d : null;
}
/** Tombol "Hubungi Kami": langsung membuka chat WhatsApp bila nomor sudah diatur, jika belum menuju bagian kontak. */
function contactBtn(cls, label = 'Hubungi Kami') {
  const p = S.pub.profil, wa = normWa(p.whatsapp);
  if (wa) {
    const msg = p.waPesan || ('Halo, saya ingin bertanya tentang ' + S.pub.settings.appName + '.');
    return `<a href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener noreferrer" class="btn ${cls}" aria-label="${esc(label)} lewat WhatsApp">${icon('message-circle', 'i-16')}<span>${esc(label)}</span></a>`;
  }
  return `<a href="#" class="btn ${cls}" data-go="profil" data-anchor="kontak">${esc(label)}</a>`;
}

function logoHtml(s, size = 44) {
  const url = s.logo192 || s.logoUrl;
  return url ? `<img class="logo" src="${esc(url)}" alt="Logo ${esc(s.appName)}" width="${size}" height="${size}">`
    : `<span class="logo" style="display:flex;align-items:center;justify-content:center;background:var(--primary);color:var(--on-primary);width:${size}px;height:${size}px">${icon('graduation-cap', 'i-24')}</span>`;
}
function brandHtml(s) {
  return `<a href="#" class="brand" data-go="home" aria-label="Beranda ${esc(s.appName)}">${logoHtml(s)}<span class="txt"><span class="t1">${esc(s.appName)}</span><span class="t2">${esc(s.tagline)}</span></span></a>`;
}

function renderPublicChrome() {
  const { settings: s, profil: p } = S.pub;
  $('#pub-topbar').innerHTML = `<div class="container"><div class="group">
      <span class="it">${icon('map-pin')}<span>${esc(p.alamat)}</span></span>
      <span class="it hide-sm tabnum">${icon('phone')}<span>${esc(p.telepon)}</span></span>
      <span class="it hide-md">${icon('mail')}<span>${esc(p.email)}</span></span></div>
    <div class="group" style="gap:4px">${socHtml(p, 'i-16')}</div></div>`;

  $('#pub-header').innerHTML = `<div class="container">${brandHtml(s)}
    <nav class="nav" aria-label="Navigasi utama">${NAV.map(n => `<a href="#" data-go="${n[0]}">${n[1]}</a>`).join('')}</nav>
    <div class="header-actions">${themeBtn()}
      ${S.token ? `<button type="button" class="btn-icon" data-act="open-admin" aria-label="Buka panel admin">${icon('layout-dashboard')}</button>` : ''}
      ${contactBtn('btn-primary btn-cta')}
      <button type="button" class="btn-icon menu-btn" data-act="open-drawer" aria-label="Buka menu" aria-expanded="false">${icon('menu', 'i-24')}</button></div></div>`;

  $('#pub-drawer').innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="Menu navigasi">
      <div class="panel-head">${brandHtml(s)}<button type="button" class="btn-icon" data-act="close-drawer" aria-label="Tutup menu">${icon('x', 'i-24')}</button></div>
      ${NAV.map(n => `<a href="#" class="item" data-go="${n[0]}">${n[1]}</a>`).join('')}<div class="grow"></div>
      ${contactBtn('btn-primary btn-block')}</div>`;
  $('#pub-drawer').onclick = e => { if (e.target.id === 'pub-drawer') closeDrawer(); };

  const map = p.mapUrl ? `<iframe src="${esc(p.mapUrl)}" title="Peta lokasi ${esc(s.appName)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`
    : `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.alamat)}" target="_blank" rel="noopener noreferrer">${icon('map-pin', 'i-24')}<br>Buka lokasi di Google Maps</a>`;
  $('#pub-footer').innerHTML = `<div class="container"><div class="cols">
      <div>${brandHtml(s)}<p style="margin-top:14px">${esc(p.heroSubjudul)}</p><div class="soc">${socHtml(p, 'i-16')}</div></div>
      <div><h4>Tautan Cepat</h4><ul>${NAV.map(n => `<li><a href="#" data-go="${n[0]}">${n[1]}</a></li>`).join('')}</ul></div>
      <div><h4>Kontak</h4><ul class="ct"><li>${icon('map-pin')}<span>${esc(p.alamat)}</span></li><li>${icon('phone')}<span class="tabnum">${esc(p.telepon)}</span></li><li>${icon('mail')}<span>${esc(p.email)}</span></li></ul></div>
      <div><h4>Peta Lokasi</h4><div class="mapmini">${map}</div></div></div></div>
    <div class="copy"><span>© ${new Date().getFullYear()} ${esc(s.appName)}. Seluruh Hak Cipta Dilindungi.</span> <span>·</span> <a href="#" data-act="open-admin" style="min-height:0;display:inline"><span>Login Admin</span></a></div>`;
  updatePublicNav(PAGES[S.route.page] && PAGES[S.route.page].nav);
}

function updatePublicNav(key) {
  $$('#pub-header .nav a, #pub-drawer a.item').forEach(a => {
    const on = a.dataset.go === key;
    a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
}
function openDrawer() { const d = $('#pub-drawer'); d.hidden = false; document.body.style.overflow = 'hidden'; $('.menu-btn') && $('.menu-btn').setAttribute('aria-expanded', 'true'); const f = $('.item', d); f && f.focus(); }
function closeDrawer() { const d = $('#pub-drawer'); if (d && !d.hidden) { d.hidden = true; if (!modalStack.length) document.body.style.overflow = ''; const b = $('.menu-btn'); b && b.setAttribute('aria-expanded', 'false'); } }
ACT['open-drawer'] = openDrawer; ACT['close-drawer'] = closeDrawer;
window.addEventListener('scroll', () => { const h = $('#pub-header'); h && h.classList.toggle('scrolled', window.scrollY > 8); }, { passive: true });

// ════════════════════════════════════════════════════════
// BAGIAN 10: KOMPONEN BERSAMA HALAMAN PUBLIK
// ════════════════════════════════════════════════════════
function banner(label, title, sub = '') {
  return `<section class="page-banner"><div class="container"><nav class="crumb" aria-label="Jejak halaman"><a href="#" data-go="home">Beranda</a><span aria-hidden="true">/</span><b>${esc(label)}</b></nav><h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div></section>`;
}
function dateBadge(iso) { const p = String(iso).split('-'); return `<div class="date"><small>${MON3[+p[1] - 1] || ''}</small><span>${+p[2] || ''}</span></div>`; }
function newsCard(n) {
  return `<a href="#" class="card news-card lift" data-go="berita-detail" data-id="${esc(n.Slug)}">
    <div class="media" style="height:180px">${n.CoverUrl ? `<img src="${esc(sized(n.CoverUrl, 640))}" alt="" loading="lazy" decoding="async">` : `<div class="ph">${icon('newspaper')}</div>`}${dateBadge(n.Tanggal)}</div>
    <div class="body"><span class="pill pill-${esc(n.Kategori)}" style="align-self:flex-start">${esc(n.Kategori)}</span><h3>${esc(n.Judul)}</h3><p class="ex">${esc(n.Ringkasan)}</p><span class="more">Baca Selengkapnya →</span></div></a>`;
}
function achCard(a) {
  return `<button type="button" class="card ach-card lift" data-act="ach-detail" data-id="${esc(a.ID)}">
    ${media(a.FotoUrl, { ph: 'trophy', alt: a.Judul, w: 640, style: 'height:180px' })}
    <div class="body"><div class="meta"><span class="pill pill-${esc(a.Tingkat)}">${esc(a.Tingkat)}</span><span class="tabnum">${a.Tahun}</span><span>${esc(a.Bidang)}</span></div>
    <h3>${esc(a.Judul)}</h3>${a.Peraih ? `<p class="who">Peraih: ${esc(a.Peraih)}</p>` : ''}${a.Keterangan ? `<p class="note">${esc(a.Keterangan.length > 110 ? a.Keterangan.slice(0, 110) + '…' : a.Keterangan)}</p>` : ''}</div></button>`;
}
function emptyState(ic, title, msg, btn = '') {
  return `<div class="empty"><div class="ill">${icon(ic)}</div><strong>${esc(title)}</strong><span>${esc(msg)}</span>${btn}</div>`;
}
function pagerHtml(total, page, per, act) {
  const pages = Math.ceil(total / per); if (pages <= 1) return '';
  let h = `<button type="button" data-act="${act}" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Halaman sebelumnya">Prev</button>`;
  for (let i = 1; i <= pages; i++) h += `<button type="button" class="${i === page ? 'on' : ''}" data-act="${act}" data-page="${i}" ${i === page ? 'aria-current="page"' : ''}>${i}</button>`;
  return `<nav class="pager" aria-label="Halaman">${h}<button type="button" data-act="${act}" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="Halaman berikutnya">Next</button></nav>`;
}
function copyText(text) {
  const done = () => toast('Tautan disalin.', 'success', 2200);
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, fallback); } else fallback();
  function fallback() { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Gagal menyalin tautan.', 'error'); } t.remove(); }
}

// ════════════════════════════════════════════════════════
// BAGIAN 11: HALAMAN BERANDA
// ════════════════════════════════════════════════════════
function pageHome() {
  const { settings: s, profil: p, guru, prestasi, berita } = S.pub;
  const name = s.appName, kep = guru.find(g => g.Kelompok === 'kepala_sekolah');
  const hero = (s.heroUrl
    ? `<section class="hero" aria-label="Sambutan"><img class="hero-img" src="${esc(sized(s.heroUrl, 1600))}" alt="Gedung ${esc(name)}" fetchpriority="high" decoding="async"><div class="hero-shade"></div>`
    : `<section class="hero noimg" aria-label="Sambutan"><div class="hero-art">${icon('graduation-cap')}</div>`) +
    `<div class="inner container"><div class="copy"><h1>Selamat Datang di <span>${esc(name)}</span></h1><p class="lead">${esc(p.heroSubjudul)}</p>
      <div class="actions"><a href="#" class="btn btn-primary" data-go="profil">Profil Sekolah</a><a href="#" class="btn btn-outline" data-go="berita">Berita Terbaru</a></div></div></div></section>`;

  const feats = (p.keunggulan || []).slice(0, 5);
  const features = feats.length ? `<section class="features container" aria-label="Keunggulan sekolah"><div class="card card-lg">${feats.map(f => `<div class="feature"><span class="ico">${icon(f.icon)}</span><span>${esc(f.judul)}</span></div>`).join('')}</div></section>` : '';

  const stats = [['users', p.jumlahSiswa, 'Jumlah Siswa'], ['user-check', guru.length, 'Guru & Tendik'], ['award', prestasi.length, 'Prestasi'], ['landmark', p.tahunBerdiri, 'Tahun Berdiri']];
  const welcome = `<section class="section alt" style="margin-top:-40px;padding-top:88px"><div class="container welcome">
    <div class="photo">${media(s.welcomeUrl || '', { ph: 'school', alt: 'Halaman depan ' + name, w: 800, cls: '' })}</div>
    <div class="copy"><span class="eyebrow">Sambutan Kepala Sekolah</span><h2>${esc(p.sambutanJudul)}</h2><p style="color:var(--text2)">${esc(p.sambutan)}</p>
      <p class="who">${esc(p.kepsekNama)} — Kepala Sekolah</p><a href="#" class="btn btn-outline btn-sm" data-go="profil">Selengkapnya</a></div>
    <div class="card card-lg stat-card">${stats.map(x => `<div class="stat">${icon(x[0])}<span class="num tabnum" data-count="${num(x[1])}">${esc(x[1])}</span><span class="lbl">${x[2]}</span></div>`).join('')}</div></div></section>`;

  const firstImg = list => { const f = list.find(x => x.FotoUrl || x.CoverUrl); return f ? (f.FotoUrl || f.CoverUrl) : ''; };
  const shorts = [
    ['profil', 'school', 'Profil Sekolah', 'Identitas resmi, sejarah singkat, dan lokasi sekolah.', s.welcomeUrl || s.heroUrl],
    ['guru', 'users', 'Guru & Tendik', 'Bagan organisasi kepala sekolah, guru, dan staf.', kep ? kep.FotoUrl : ''],
    ['prestasi', 'trophy', 'Prestasi', 'Capaian siswa dan grafik perkembangan per tahun.', firstImg(prestasi)],
    ['berita', 'newspaper', 'Berita', 'Kabar terbaru, kegiatan, dan pengumuman sekolah.', firstImg(berita)]];
  const shortcuts = `<section class="section"><div class="container"><div class="section-head"><h2>Jelajahi Informasi Sekolah</h2><p>Akses cepat menuju profil resmi, struktur pendidik, capaian prestasi, dan kabar terbaru sekolah.</p></div>
    <div class="grid c4">${shorts.map(x => `<a href="#" class="card short-card lift" data-go="${x[0]}"><div class="media" style="height:140px">${x[4] ? `<img src="${esc(sized(x[4], 560))}" alt="" loading="lazy" decoding="async">` : `<div class="ph">${icon(x[1])}</div>`}<span class="badge">${icon(x[1])}</span></div>
      <div class="body"><div><h3>${x[2]}</h3><p>${x[3]}</p></div><span class="go">Lihat ${icon('arrow-right', 'i-16')}</span></div></a>`).join('')}</div></div></section>`;

  const fas = (p.fasilitas || []).slice(0, 4);
  const band = fas.length ? `<section class="band" aria-label="Fasilitas sekolah"><div class="container"><div class="row">${fas.map(f => `<div class="it">${icon(f.icon)}<span class="num tabnum" data-count="${num(f.angka)}">${esc(f.angka)}</span><span class="lbl">${esc(f.label)}</span></div>`).join('')}</div></div></section>` : '';

  const keg = berita.filter(n => n.Kategori === 'Kegiatan').slice(0, 6);
  const tiles = keg.length >= 2 ? `<section class="section"><div class="container"><div class="section-head"><h2>Kegiatan Sekolah</h2><p>Potret keseharian belajar, berkarya, dan bergotong royong.</p></div>
    <div class="tiles">${keg.map(n => `<a href="#" class="tile lift" data-go="berita-detail" data-id="${esc(n.Slug)}">${media(n.CoverUrl, { ph: 'image', alt: n.Judul, w: 420 })}<span class="dot">${icon('star')}</span><span class="cap">${esc(n.Judul)}</span></a>`).join('')}</div></div></section>` : '';

  const ach = prestasi.slice(0, 3);
  const achSec = ach.length ? `<section class="section alt"><div class="container"><div class="section-head row"><div><h2>Prestasi Terbaru</h2><p style="color:var(--text2);margin-top:6px">Kebanggaan bersama atas capaian siswa-siswi kami.</p></div><a href="#" class="link-more" data-go="prestasi">Lihat Semua Prestasi ${icon('arrow-right', 'i-16')}</a></div><div class="grid c3">${ach.map(achCard).join('')}</div></div></section>` : '';

  const nw = berita.slice(0, 3);
  const newsSec = `<section class="section"><div class="container"><div class="section-head row"><div><h2>Berita Terbaru</h2><p style="color:var(--text2);margin-top:6px">Informasi resmi dan kegiatan terkini SD kami.</p></div><a href="#" class="link-more" data-go="berita">Semua Berita ${icon('arrow-right', 'i-16')}</a></div>
    ${nw.length ? `<div class="grid c3">${nw.map(newsCard).join('')}</div>` : emptyState('newspaper', 'Belum ada berita yang diterbitkan.', 'Berita sekolah akan tampil di sini setelah diterbitkan.')}</div></section>`;

  const cta = `<section class="cta">${icon('school')}<div class="container inner"><h2>Kunjungi Sekolah Kami</h2><p>${esc(p.alamat)}</p><div class="actions"><a href="#" class="btn btn-gold" data-go="profil" data-anchor="kontak">Lihat Lokasi</a>${contactBtn('btn-light')}</div></div></section>`;
  return hero + features + welcome + shortcuts + band + tiles + achSec + newsSec + cta;
}
PAGES.home = { mode: 'public', nav: 'home', deps: ['guru', 'prestasi', 'berita', 'profil', 'settings'], render: pageHome };

// ════════════════════════════════════════════════════════
// BAGIAN 12: PROFIL SEKOLAH, VISI & MISI
// ════════════════════════════════════════════════════════
function pageProfil() {
  const { settings: s, profil: p, guru } = S.pub;
  const kep = guru.find(g => g.Kelompok === 'kepala_sekolah');
  const rows = [['Nama Sekolah', p.namaResmi], ['NPSN', p.npsn], ['Alamat', p.alamat], ['Telepon', p.telepon], ['Email', p.email], ['Tahun Berdiri', p.tahunBerdiri], ['Kepala Sekolah', p.kepsekNama]].filter(r => r[1]);
  const sej = String(p.sejarah || '').split(/\n{2,}/).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('');
  const map = p.mapUrl ? `<iframe src="${esc(p.mapUrl)}" title="Peta lokasi sekolah" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`
    : `<div class="empty" style="height:100%;justify-content:center">${icon('map-pin', 'i-32')}<strong>Peta belum diatur</strong><a class="btn btn-outline btn-sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.alamat)}" target="_blank" rel="noopener noreferrer">Buka di Google Maps</a></div>`;
  return banner('Profil Sekolah', 'Profil Sekolah', 'Identitas resmi, sejarah, dan lokasi ' + s.appName) +
    `<section class="section"><div class="container stack" style="gap:32px"><div class="two-col">
      <div class="stack"><div class="card card-lg" style="overflow:hidden"><h2 style="font-size:22px;padding:20px 20px 12px">Identitas Sekolah</h2><table class="kv"><tbody>${rows.map(r => `<tr><th scope="row">${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table></div>
        <div class="card card-lg card-pad"><h2 style="font-size:22px;margin-bottom:16px">Sejarah Singkat</h2><div class="prose">${sej}</div></div></div>
      <aside class="stack"><div class="card card-lg" style="overflow:hidden">${media(s.welcomeUrl || s.heroUrl, { ph: 'school', alt: 'Gedung ' + s.appName, w: 700, style: 'height:200px' })}
        <div class="card-pad" id="kontak" style="scroll-margin-top:96px"><h3 style="font-size:20px;margin-bottom:14px">Kontak</h3><ul class="contact-list"><li>${icon('map-pin')}<span>${esc(p.alamat)}</span></li><li>${icon('phone')}<span class="tabnum">${esc(p.telepon)}</span></li><li>${icon('mail')}<span>${esc(p.email)}</span></li></ul>${normWa(p.whatsapp) ? `<div style="margin-top:16px">${contactBtn('btn-primary btn-sm btn-block', 'Chat via WhatsApp')}</div>` : ''}${socialLinks(p).length ? `<div class="soc-row">${socHtml(p, 'i-20')}</div>` : ''}</div></div>
        ${kep ? `<div class="card card-lg card-pad" style="display:flex;gap:14px;align-items:center">${avatar(kep.FotoUrl, 64, kep.Nama)}<div><small style="color:var(--text2)">Kepala Sekolah</small><div style="font-weight:700">${esc(kep.Nama)}</div></div></div>` : ''}</aside></div>
      <div><div class="section-head left" style="margin-bottom:16px"><h2>Peta Lokasi Sekolah</h2></div><div class="map-frame">${map}</div></div></div></section>`;
}
PAGES.profil = { mode: 'public', nav: 'profil', title: () => 'Profil Sekolah', deps: ['guru', 'profil', 'settings'], render: pageProfil };

function pageVisi() {
  const { profil: p } = S.pub;
  const misi = (p.misi || []).map((m, i) => `<li class="card"><span class="no tabnum">${i + 1}</span><p>${esc(m)}</p></li>`).join('');
  const val = (p.tataNilai || []);
  return banner('Visi & Misi', 'Visi & Misi Sekolah', 'Arah dan komitmen kami dalam mendidik generasi penerus.') +
    `<section class="section"><div class="container narrow stack" style="gap:40px">
      <div class="visi-card">${icon('quote', 'q')}<span class="lbl">Visi ${esc(S.pub.settings.appName)}</span><p>“${esc(p.visi)}”</p></div>
      <div><h2 style="font-size:28px;padding-bottom:10px;border-bottom:3px solid var(--accent);display:inline-block;margin-bottom:20px">Misi Sekolah</h2>${misi ? `<ol class="misi">${misi}</ol>` : emptyState('book-open', 'Misi belum diisi', 'Misi sekolah akan tampil di sini.')}</div>
      ${val.length ? `<div class="values"><h2 style="font-size:22px;text-align:center">Tata Nilai Sekolah</h2><div class="row">${val.map(v => `<div class="v">${icon(v.icon)}<span>${esc(v.judul)}</span></div>`).join('')}</div></div>` : ''}</div></section>`;
}
PAGES.visi = { mode: 'public', nav: 'visi', title: () => 'Visi & Misi', deps: ['profil', 'settings'], render: pageVisi };

// ════════════════════════════════════════════════════════
// BAGIAN 13: GURU & TENDIK (bagan organisasi)
// ════════════════════════════════════════════════════════
function orgLevels(list) {
  const by = k => list.filter(x => x.Kelompok === k);
  return [
    { key: 'kepala_sekolah', label: 'Tingkat 1: Kepala Sekolah', stem: 'Kepala Sekolah', list: by('kepala_sekolah'), big: true },
    { key: 'guru_kelas', label: 'Tingkat 2: Guru Kelas', stem: 'Guru Kelas', list: by('guru_kelas').sort((a, b) => num(a.Kelas) - num(b.Kelas) || num(a.Urutan) - num(b.Urutan)) },
    { key: 'guru_mapel', label: 'Tingkat 3: Guru Mata Pelajaran', stem: 'Guru Mata Pelajaran', list: by('guru_mapel') },
    { key: 'tendik', label: 'Tingkat 4: Tenaga Kependidikan', stem: 'Tenaga Kependidikan', list: by('tendik') }
  ].filter(l => l.list.length);
}
const rolePill = g => `<span class="pill ${g.Kelompok === 'guru_mapel' ? 'pill-gold' : (g.Kelompok === 'tendik' ? '' : 'pill-primary')}">${esc(g.Jabatan)}</span>`;
function personCard(g, big) {
  return `<button type="button" class="person ${big ? 'big' : ''}" data-act="person" data-id="${esc(g.ID)}" data-name="${esc((g.Nama + ' ' + g.Jabatan).toLowerCase())}" aria-label="Lihat profil ${esc(g.Nama)}, ${esc(g.Jabatan)}">${avatar(g.FotoUrl, big ? 120 : 80, g.Nama)}<span class="nm">${esc(g.Nama)}</span>${rolePill(g)}</button>`;
}
function orgChartHtml(list, cardFn = personCard) {
  const lv = orgLevels(list);
  return lv.map((l, i) => (i === 0 ? '' : `<div class="org-stem"><span>${l.stem}</span></div>`) + `<div class="org-row ${i === 0 ? 'top' : ''}">${l.list.map(g => `<div class="org-node">${cardFn(g, l.big)}</div>`).join('')}</div>`).join('');
}
function pageGuru() {
  const list = S.pub.guru, lv = orgLevels(list);
  const mobile = lv.map(l => `<div class="grp"><span class="glabel">${l.label}</span>${l.list.map(g => `<button type="button" class="person" data-act="person" data-id="${esc(g.ID)}" data-name="${esc((g.Nama + ' ' + g.Jabatan).toLowerCase())}" aria-label="Lihat profil ${esc(g.Nama)}">${avatar(g.FotoUrl, 56, g.Nama)}<span><span class="nm">${esc(g.Nama)}</span><span class="rl">${esc(g.Jabatan)}</span></span></button>`).join('')}</div>`).join('');
  return `<section class="page-banner"><div class="container"><nav class="crumb" aria-label="Jejak halaman"><a href="#" data-go="home">Beranda</a><span aria-hidden="true">/</span><b>Guru & Tendik</b></nav>
    <div style="display:flex;justify-content:space-between;gap:16px;align-items:flex-end;flex-wrap:wrap"><div><h1>Struktur Guru & Tenaga Kependidikan</h1><p class="sub" style="margin-top:12px">Klik kartu untuk melihat detail profil.</p></div>
    <div class="search" style="width:min(100%,320px)"><label class="sr-only" for="org-q">Cari nama guru atau tendik</label>${icon('search')}<input id="org-q" class="input" type="search" placeholder="Cari nama guru atau tendik…" data-input="orgq" autocomplete="off"></div></div></div></section>
    <section class="section"><div class="container">${list.length ? `<div class="org-wrap"><div class="org" id="org">${orgChartHtml(list)}</div></div><div class="org-mobile" id="org-mobile">${mobile}</div>
      <div id="org-empty" hidden>${emptyState('search', 'Nama tidak ditemukan', 'Coba kata kunci lain.', '<button type="button" class="btn btn-ghost btn-sm" data-act="org-clear">Hapus pencarian</button>')}</div>`
      : emptyState('users', 'Data guru belum tersedia', 'Struktur guru dan tendik akan tampil di sini.')}</div></section>`;
}
PAGES.guru = { mode: 'public', nav: 'guru', title: () => 'Guru & Tendik', deps: ['guru', 'settings'], render: pageGuru };
INP.orgq = debounce(el => {
  const q = el.value.trim().toLowerCase(); let hits = 0;
  $$('#pg-guru .person').forEach(p => { const on = !!q && p.dataset.name.indexOf(q) >= 0; p.classList.toggle('hit', on); if (on) hits++; });
  const org = $('#org'); org && org.classList.toggle('searching', !!q);
  const m = $('#org-mobile'); m && (m.style.display = '');
  $('#org-empty').hidden = !(q && hits === 0);
}, 120);
ACT['org-clear'] = () => { const i = $('#org-q'); i.value = ''; INP.orgq(i); i.focus(); };
ACT.person = el => {
  const g = (S.pub.guru || []).find(x => String(x.ID) === el.dataset.id); if (!g) return;
  openModal({ title: 'Profil', size: 'sm', body: `<div class="person-modal">${avatar(g.FotoUrl, 160, g.Nama)}<h3>${esc(g.Nama)}</h3>${rolePill(g)}${g.Info ? `<p style="color:var(--text2)">${esc(g.Info)}</p>` : ''}</div>` });
};

// ════════════════════════════════════════════════════════
// BAGIAN 14: PRESTASI & GRAFIK
// ════════════════════════════════════════════════════════
const PER_ACH = 9;
function achFiltered() {
  const f = S.f.prestasi;
  return S.pub.prestasi.filter(a => (!f.tahun || String(a.Tahun) === f.tahun) && (!f.tingkat || a.Tingkat === f.tingkat) && (!f.bidang || a.Bidang === f.bidang));
}
function achListHtml() {
  const list = achFiltered(), f = S.f.prestasi, pages = Math.max(1, Math.ceil(list.length / PER_ACH));
  if (f.page > pages) f.page = pages;
  const slice = list.slice((f.page - 1) * PER_ACH, f.page * PER_ACH);
  return slice.length ? `<div class="grid c3">${slice.map(achCard).join('')}</div>${pagerHtml(list.length, f.page, PER_ACH, 'ach-page')}`
    : emptyState('trophy', 'Belum ada prestasi untuk filter ini', 'Ubah atau reset filter untuk melihat prestasi lainnya.', '<button type="button" class="btn btn-outline btn-sm" data-act="ach-reset">Reset Filter</button>');
}
function pagePrestasi() {
  const pr = S.pub.prestasi, cd = chartData(pr), yr = new Date().getFullYear(), f = S.f.prestasi;
  const years = Array.from(new Set(pr.map(p => p.Tahun))).sort((a, b) => b - a);
  const kpi = [['trophy', pr.length, 'Total Prestasi'], ['calendar', pr.filter(p => p.Tahun === yr).length, 'Prestasi Tahun Ini'], ['award', pr.filter(p => p.Tingkat === 'Provinsi').length, 'Juara Tingkat Provinsi'], ['star', pr.filter(p => p.Tingkat === 'Nasional').length, 'Juara Tingkat Nasional']];
  const opt = (arr, cur) => arr.map(v => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(v)}</option>`).join('');
  return banner('Prestasi', 'Prestasi & Grafik Capaian', 'Capaian siswa-siswi di bidang akademik, olahraga, dan seni.') +
    `<section class="section"><div class="container stack" style="gap:32px">
      <div class="stats-4">${kpi.map(k => `<div class="card kpi"><span class="ico">${icon(k[0])}</span><span class="num tabnum" data-count="${k[1]}">${k[1]}</span><span class="lbl">${k[2]}</span></div>`).join('')}</div>
      <div class="charts-3"><div class="card card-lg chart-card"><h3>Prestasi per Tahun</h3>${cd.perTahun.length ? barChart(cd.perTahun) : emptyState('trending-up', 'Belum ada data', '')}</div>
        <div class="card card-lg chart-card"><h3>Prestasi per Tingkat</h3>${donutChart(cd.perTingkat, { label: 'Prestasi' })}</div>
        <div class="card card-lg chart-card"><h3>Prestasi per Bidang</h3>${donutChart(cd.perBidang, { label: 'Prestasi' })}</div></div>
      <div><div class="filters" role="group" aria-label="Filter prestasi"><label class="sr-only" for="f-th">Tahun</label><select id="f-th" class="select" data-change="ach-f" data-k="tahun"><option value="">Semua Tahun</option>${opt(years, f.tahun)}</select>
        <label class="sr-only" for="f-tg">Tingkat</label><select id="f-tg" class="select" data-change="ach-f" data-k="tingkat"><option value="">Semua Tingkat</option>${opt(TINGKAT, f.tingkat)}</select>
        <label class="sr-only" for="f-bd">Bidang</label><select id="f-bd" class="select" data-change="ach-f" data-k="bidang"><option value="">Semua Bidang</option>${opt(BIDANG, f.bidang)}</select>
        <button type="button" class="btn btn-ghost btn-sm" data-act="ach-reset">Reset</button></div><div id="ach-list">${achListHtml()}</div></div></div></section>`;
}
PAGES.prestasi = { mode: 'public', nav: 'prestasi', title: () => 'Prestasi', deps: ['prestasi', 'settings'], render: pagePrestasi };
const refreshAch = () => { const h = $('#ach-list'); if (h) h.innerHTML = achListHtml(); };
CHG['ach-f'] = el => { S.f.prestasi[el.dataset.k] = el.value; S.f.prestasi.page = 1; refreshAch(); };
ACT['ach-reset'] = () => { S.f.prestasi = { tahun: '', tingkat: '', bidang: '', page: 1 }; delete S.rendered.prestasi; rerender(); };
ACT['ach-page'] = el => { S.f.prestasi.page = Math.max(1, num(el.dataset.page)); refreshAch(); const t = $('#ach-list'); t && t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
ACT['ach-detail'] = el => {
  const a = S.pub.prestasi.find(x => String(x.ID) === el.dataset.id); if (!a) return;
  openModal({
    title: 'Detail Prestasi', size: 'lg', body: `${a.FotoUrl ? `<div class="media" style="aspect-ratio:16/9;border-radius:var(--r-md);margin-bottom:16px"><img src="${esc(sized(a.FotoUrl, 1000))}" alt="${esc(a.Judul)}"></div>` : ''}
    <div class="meta-line" style="margin-bottom:10px"><span class="pill pill-${esc(a.Tingkat)}">${esc(a.Tingkat)}</span><span class="pill">${esc(a.Bidang)}</span><span class="tabnum">${a.Tahun}</span></div>
    <h3 style="font-size:24px;margin-bottom:8px">${esc(a.Judul)}</h3>${a.Peraih ? `<p><b>Peraih:</b> ${esc(a.Peraih)}</p>` : ''}${a.Keterangan ? `<p style="color:var(--text2);margin-top:8px">${esc(a.Keterangan)}</p>` : ''}`
  });
};

// ════════════════════════════════════════════════════════
// BAGIAN 15: BERITA (daftar + detail)
// ════════════════════════════════════════════════════════
const PER_NEWS = 6, KATEGORI = ['Kegiatan', 'Pengumuman', 'Prestasi', 'Umum'];
function newsFiltered() {
  const f = S.f.berita, q = f.q.trim().toLowerCase();
  return S.pub.berita.filter(n => (!f.kat || n.Kategori === f.kat) && (!q || (n.Judul + ' ' + n.Ringkasan).toLowerCase().indexOf(q) >= 0));
}
function newsRow(n) {
  return `<a href="#" class="card news-row lift" data-go="berita-detail" data-id="${esc(n.Slug)}"><div class="media">${n.CoverUrl ? `<img src="${esc(sized(n.CoverUrl, 520))}" alt="" loading="lazy" decoding="async">` : `<div class="ph">${icon('newspaper')}</div>`}</div>
    <div class="body"><div class="meta-line"><span class="pill pill-${esc(n.Kategori)}">${esc(n.Kategori)}</span><span class="it">${icon('calendar', 'i-14')}${fmtDate(n.Tanggal)}</span></div><h3>${esc(n.Judul)}</h3><p class="ex">${esc(n.Ringkasan)}</p><span style="font-weight:600;font-size:14px;color:var(--primary-text)">Baca Selengkapnya →</span></div></a>`;
}
function newsListHtml() {
  const list = newsFiltered(), f = S.f.berita, pages = Math.max(1, Math.ceil(list.length / PER_NEWS));
  if (f.page > pages) f.page = pages;
  const slice = list.slice((f.page - 1) * PER_NEWS, f.page * PER_NEWS);
  return slice.length ? `<div class="stack">${slice.map(newsRow).join('')}</div>${pagerHtml(list.length, f.page, PER_NEWS, 'news-page')}`
    : emptyState('newspaper', S.pub.berita.length ? 'Berita tidak ditemukan' : 'Belum ada berita yang diterbitkan.', S.pub.berita.length ? 'Coba kata kunci atau kategori lain.' : 'Berita sekolah akan tampil di sini.', S.pub.berita.length ? '<button type="button" class="btn btn-outline btn-sm" data-act="news-reset">Lihat semua berita</button>' : '');
}
function newsCats() {
  const all = S.pub.berita, f = S.f.berita;
  const it = (k, label, n) => `<li><button type="button" class="${f.kat === k ? 'on' : ''}" data-act="news-cat" data-k="${k}">${label}<span class="ct tabnum">${n}</span></button></li>`;
  return `<ul class="cat-list">${it('', 'Semua', all.length)}${KATEGORI.map(k => it(k, k, all.filter(n => n.Kategori === k).length)).join('')}</ul>`;
}
function miniNews(n) {
  return `<a href="#" class="mini-news" data-go="berita-detail" data-id="${esc(n.Slug)}">${media(n.CoverUrl, { ph: 'newspaper', w: 160 })}<span><span class="tt">${esc(n.Judul)}</span><small>${fmtDate(n.Tanggal)}</small></span></a>`;
}
function newsSidebar(includeSearch) {
  return `${includeSearch ? `<div class="card side-card"><h4>Cari Berita</h4><div class="search"><label class="sr-only" for="news-q">Cari berita</label>${icon('search')}<input id="news-q" class="input" type="search" placeholder="Cari berita…" value="${esc(S.f.berita.q)}" data-input="newsq" autocomplete="off"></div></div>` : ''}
    <div class="card side-card"><h4>Kategori</h4><div id="news-cats">${newsCats()}</div></div>
    <div class="card side-card"><h4>Berita Terbaru</h4>${S.pub.berita.slice(0, 5).map(miniNews).join('') || '<span class="hint">Belum ada berita.</span>'}</div>`;
}
function pageBerita() {
  return banner('Berita', 'Berita & Pengumuman Sekolah', 'Kabar resmi, kegiatan, dan informasi terbaru dari sekolah.') +
    `<section class="section"><div class="container"><div class="two-col rev"><div id="news-list">${newsListHtml()}</div><aside>${newsSidebar(true)}</aside></div></div></section>`;
}
PAGES.berita = { mode: 'public', nav: 'berita', title: () => 'Berita', deps: ['berita', 'settings'], render: pageBerita };
const refreshNews = () => { const l = $('#news-list'); if (l) l.innerHTML = newsListHtml(); const c = $('#news-cats'); if (c) c.innerHTML = newsCats(); };
INP.newsq = debounce(el => { S.f.berita.q = el.value; S.f.berita.page = 1; refreshNews(); }, 150);
ACT['news-cat'] = el => { S.f.berita.kat = el.dataset.k; S.f.berita.page = 1; if (S.route.page !== 'berita') { go('berita'); } else refreshNews(); };
ACT['news-page'] = el => { S.f.berita.page = Math.max(1, num(el.dataset.page)); refreshNews(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
ACT['news-reset'] = () => { S.f.berita = { q: '', kat: '', page: 1 }; delete S.rendered.berita; rerender(); };

function pageBeritaDetail(params) {
  const n = S.pub.berita.find(x => x.Slug === params.id) || (S.admin && params.preview ? S.admin.berita.find(x => x.Slug === params.id) : null);
  if (!n) return banner('Berita', 'Berita tidak ditemukan') + `<section class="section"><div class="container">${emptyState('newspaper', 'Berita tidak ditemukan', 'Berita mungkin sudah dihapus atau belum diterbitkan.', '<button type="button" class="btn btn-primary" data-go="berita">Kembali ke Berita</button>')}</div></section>`;
  const related = S.pub.berita.filter(x => x.ID !== n.ID).sort((a, b) => (b.Kategori === n.Kategori) - (a.Kategori === n.Kategori)).slice(0, 3);
  const shareText = encodeURIComponent(n.Judul + ' — ' + siteUrl());
  return `<section class="page-banner"><div class="container"><nav class="crumb" aria-label="Jejak halaman"><a href="#" data-go="home">Beranda</a><span aria-hidden="true">/</span><a href="#" data-go="berita">Berita</a><span aria-hidden="true">/</span><b>${esc(n.Kategori)}</b></nav></div></section>
    <section class="section"><div class="container"><div class="two-col rev"><article class="article">
      <button type="button" class="btn btn-ghost btn-sm" data-go="berita" style="margin-bottom:12px">${icon('arrow-left', 'i-16')} Kembali ke daftar</button>
      <span class="pill pill-${esc(n.Kategori)}">${esc(n.Kategori)}</span><h1>${esc(n.Judul)}</h1>
      <div class="meta-line"><span class="it">${icon('calendar', 'i-14')}${fmtDate(n.Tanggal)}</span><span class="it">${icon('user', 'i-14')}${esc(n.Penulis)}</span><span class="it">${icon('clock', 'i-14')}${Math.max(1, Math.round(textOf(n.Isi).split(' ').length / 200))} menit baca</span></div>
      ${n.CoverUrl ? `<div class="media cover"><img src="${esc(sized(n.CoverUrl, 1200))}" alt="${esc(n.Judul)}" decoding="async"></div>` : '<div style="height:20px"></div>'}
      <div class="prose">${cleanHtml(n.Isi)}</div>
      <div class="share"><span>Bagikan:</span><a class="btn-icon" href="https://wa.me/?text=${shareText}" target="_blank" rel="noopener noreferrer" aria-label="Bagikan ke WhatsApp">${icon('message-circle')}</a><button type="button" class="btn-icon" data-act="copy-link" data-text="${esc(n.Judul + ' — ' + siteUrl())}" aria-label="Salin tautan">${icon('link')}</button></div>
      ${related.length ? `<div style="margin-top:48px"><h2 style="font-size:24px;margin-bottom:16px">Berita Terkait</h2><div class="grid c2">${related.map(newsCard).join('')}</div></div>` : ''}</article><aside>${newsSidebar(false)}</aside></div></div></section>`;
}
PAGES['berita-detail'] = { mode: 'public', nav: 'berita', param: true, title: p => { const n = S.pub.berita.find(x => x.Slug === p.id); return n ? n.Judul : 'Berita'; }, deps: ['berita', 'settings'], render: pageBeritaDetail };
ACT['copy-link'] = el => copyText(el.dataset.text);
