/**
 * KLIEN API — semua komunikasi ke backend Google Apps Script (REST JSON).
 * Aturan krusial CORS GAS: POST wajib 'Content-Type: text/plain;charset=utf-8'
 * (application/json memicu preflight OPTIONS yang ditolak GAS).
 * Tahan jaringan seluler: timeout, ulang otomatis, deteksi offline,
 * dan reqId agar aksi tulis yang diulang tidak terduplikasi di server.
 */
'use strict';
const gasUrl = () => String((window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || '');
const gasConfigured = () => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(gasUrl());

/** Telemetri ringan: lihat di Console dengan Perf.report() */
const Perf = {
  log: [],
  add(e) { this.log.push(e); if (this.log.length > 30) this.log.shift(); },
  report() { console.table(this.log.map(l => ({ aksi: l.fn, total_ms: l.total, server_ms: l.server, jaringan_ms: l.total - (l.server || 0), ulang: l.tries }))); }
};

const READ_ACTIONS = { getPublicUpdate: 1, adminSync: 1 };
const REQ = {   // pemetaan nama fungsi lama → isi permintaan JSON
  login: (username, password) => ({ action: 'login', username, password }),
  logout: token => ({ action: 'logout', token }),
  adminSync: token => ({ action: 'adminSync', token }),
  saveRecord: (token, table, rec, img) => ({ action: 'saveRecord', token, table, rec, img }),
  deleteRecord: (token, table, id) => ({ action: 'deleteRecord', token, table, id }),
  saveProfil: (token, profil) => ({ action: 'saveProfil', token, profil }),
  saveSettings: (token, settings) => ({ action: 'saveSettings', token, settings }),
  saveLogo: (token, files) => ({ action: 'saveLogo', token, files }),
  removeLogo: token => ({ action: 'removeLogo', token }),
  saveSettingImage: (token, key, img) => ({ action: 'saveSettingImage', token, key, img }),
  saveUser: (token, rec) => ({ action: 'saveUser', token, rec }),
  changeOwnPassword: (token, oldPw, newPw) => ({ action: 'changeOwnPassword', token, oldPw, newPw })
};

const sleepMs = ms => new Promise(r => setTimeout(r, ms));
function netError(msg) { const e = new Error(msg); e.retryable = true; return e; }

async function httpJson(url, init, timeout, retries, fn) {
  let lastErr, tries = 0;
  const t0 = performance.now();
  for (let attempt = 0; attempt <= retries; attempt++) {
    tries++;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeout);
    try {
      if (navigator.onLine === false) throw netError('Tidak ada koneksi internet.');
      const res = await fetch(url, Object.assign({ redirect: 'follow', signal: ctl.signal }, init));
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch (e) {
        const er = new Error(res.ok ? 'Respons server tidak valid. Periksa GAS_URL di js/config.js dan pastikan deployment diatur "Anyone".' : 'Server menolak permintaan (' + res.status + ').');
        er.retryable = res.status >= 500 || res.status === 429; throw er;
      }
      Perf.add({ fn, total: Math.round(performance.now() - t0), server: json && json.ms, tries });
      return json;
    } catch (e) {
      if (e.name === 'AbortError') lastErr = netError('Koneksi terlalu lama (timeout). Coba lagi.');
      else if (e instanceof TypeError) lastErr = netError('Koneksi ke server gagal. Periksa internet Anda.');
      else lastErr = e;
      if (attempt < retries && lastErr.retryable) { await sleepMs(500 * Math.pow(2, attempt)); continue; }
      break;
    } finally { clearTimeout(timer); }
  }
  throw lastErr;
}

/** api('namaFungsi', ...argumen) → Promise<{success,data,message,code}> (menolak hanya bila jaringan/respons rusak). */
function api(fn, ...args) {
  if (!gasConfigured()) return Promise.reject(new Error('GAS_URL belum diisi di js/config.js.'));
  if (fn === 'getPublicUpdate') {
    return httpJson(gasUrl() + '?action=public&v=' + encodeURIComponent(args[0] || 0), {}, 25000, 2, fn);
  }
  const build = REQ[fn];
  if (!build) return Promise.reject(new Error('Aksi API tidak dikenal: ' + fn));
  const payload = build(...args);
  payload.reqId = uuid();   // sama untuk setiap ulangan → server tidak memproses ganda
  const init = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) };
  const isRead = !!READ_ACTIONS[fn];
  const retries = fn === 'login' ? 0 : (isRead ? 2 : 1);
  return httpJson(gasUrl(), init, isRead ? 25000 : 90000, retries, fn);
}
