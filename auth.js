// ===== OTENTIKASI (login) =====
// Login dicek di browser terhadap DATABASE.users. Sesi disimpan di sessionStorage
// sehingga berakhir saat tab ditutup atau setelah 8 jam.
const Auth = (() => {
  const KEY_SESI = 'pakar_sesi';
  const KEY_KUNCI = 'pakar_kunci';
  const BATAS_JAM = 8;
  const MAKS_GAGAL = 5;
  const KUNCI_DETIK = 30;

  // SHA-256 murni JavaScript (tidak bergantung pada HTTPS / crypto.subtle)
  function sha256Hex(teks) {
    const msg = new TextEncoder().encode(teks);
    const prima = [];
    for (let n = 2; prima.length < 64; n++) if (prima.every(p => n % p)) prima.push(n);
    const frac = x => Math.floor((x - Math.floor(x)) * 4294967296);
    const K = prima.map(p => frac(Math.cbrt(p)));
    const H = prima.slice(0, 8).map(p => frac(Math.sqrt(p)));
    const len = msg.length;
    const blok = (len + 9 + 63) >> 6;
    const buf = new Uint8Array(blok * 64);
    buf.set(msg);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(buf.length - 8, Math.floor(len * 8 / 4294967296));
    dv.setUint32(buf.length - 4, (len * 8) >>> 0);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    const w = new Uint32Array(64);
    for (let b = 0; b < blok; b++) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(b * 64 + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, bb, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
      }
      [a, bb, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
    }
    return H.map(v => v.toString(16).padStart(8, '0')).join('');
  }

  const hash = (salt, sandi) => sha256Hex(salt + ':' + sandi);

  function sesi() {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY_SESI));
      if (s && Date.now() - s.masuk < BATAS_JAM * 3600000) return s;
    } catch (e) { /* abaikan */ }
    return null;
  }

  // Dipanggil di halaman sistem: tanpa login langsung dialihkan ke login.html
  function wajibLogin() {
    if (!sesi()) {
      try { sessionStorage.removeItem(KEY_SESI); } catch (e) { /* abaikan */ }
      location.replace('login.html');
    }
  }

  function alihkanJikaSudahLogin() {
    if (sesi()) location.replace('index.html');
  }

  function bacaKunci() {
    try { return JSON.parse(localStorage.getItem(KEY_KUNCI)) || { gagal: 0, sampai: 0 }; }
    catch (e) { return { gagal: 0, sampai: 0 }; }
  }

  function masuk(username, sandi) {
    const k = bacaKunci();
    if (k.sampai > Date.now()) {
      return { ok: false, pesan: 'Terlalu banyak percobaan. Coba lagi dalam ' + Math.ceil((k.sampai - Date.now()) / 1000) + ' detik.' };
    }
    const user = DATABASE.users.find(u => u.username === String(username).trim());
    if (user && hash(user.salt, sandi) === user.password_hash) {
      localStorage.removeItem(KEY_KUNCI);
      sessionStorage.setItem(KEY_SESI, JSON.stringify({ id: user.id_user, nama: user.nama, username: user.username, masuk: Date.now() }));
      return { ok: true };
    }
    k.gagal += 1;
    if (k.gagal >= MAKS_GAGAL) {
      k.gagal = 0;
      k.sampai = Date.now() + KUNCI_DETIK * 1000;
    }
    localStorage.setItem(KEY_KUNCI, JSON.stringify(k));
    return { ok: false, pesan: 'Username atau password salah.' };
  }

  function keluar() {
    sessionStorage.removeItem(KEY_SESI);
    location.replace('login.html');
  }

  // Bantuan untuk menambah akun baru ke DATABASE.users (jalankan di Console)
  function buatAkun(nama, username, sandi) {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('');
    const baris = `{ id_user: ${DATABASE.users.length + 1}, nama: ${JSON.stringify(nama)}, username: ${JSON.stringify(username)}, salt: '${salt}', password_hash: '${hash(salt, sandi)}' }`;
    console.log('Tempel baris ini ke daftar users di database.js (pisahkan dengan koma):\n' + baris);
    return baris;
  }

  return { sha256Hex, hash, sesi, wajibLogin, alihkanJikaSudahLogin, masuk, keluar, buatAkun };
})();
