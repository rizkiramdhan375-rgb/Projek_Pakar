// =====================================================================
// "DATABASE" SISTEM PAKAR ENSEFALITIS (JavaScript)
// Struktur tabel mengikuti db_sistem_pakar_ensefalitis.sql.
// File ini dibaca langsung oleh browser, jadi tidak perlu PHP maupun MySQL.
//
// Menambah akun login: buka login.html, tekan F12 > Console, lalu ketik
//   Auth.buatAkun('Nama Lengkap', 'username', 'password')
// dan tempel hasilnya ke dalam daftar users di bawah ini.
// =====================================================================
const DATABASE = {
  // Akun login. Kata sandi disimpan sebagai hash SHA-256 (salt + ':' + kata sandi).
  users: [
    { id_user: 1, nama: 'Administrator', username: 'admin', salt: 'cfcd758f932f2dfd', password_hash: '8ead86c883b99d6f99296ec92074cf395996d01412581d84e518f5241a2018b9' }
  ],

  penyakit: [
    { kode_penyakit: "P01", nama_penyakit: "Ensefalitis herpes simpleks", deskripsi: "Peradangan otak yang disebabkan oleh infeksi virus herpes simpleks (HSV), virus yang juga dapat menyebabkan luka herpes di mulut maupun area genital." },
    { kode_penyakit: "P02", nama_penyakit: "Ensefalitis Varicella zoster", deskripsi: "Peradangan otak yang disebabkan oleh virus Varicella zoster, yaitu virus penyebab cacar air dan herpes zoster (cacar ular)." },
    { kode_penyakit: "P03", nama_penyakit: "Ensefalitis Epstein-Barr", deskripsi: "Peradangan otak yang berkaitan dengan infeksi virus Epstein-Barr (EBV) yang dapat menyerang sistem saraf pusat." }
  ],

  // bobot = nilai densitas (mass function), 0.00 - 1.00
  gejala: [
    { kode_gejala: "G01", nama_gejala: "Demam hingga lebih dari 39°C", bobot: 0.6 },
    { kode_gejala: "G02", nama_gejala: "Halusinasi", bobot: 0.8 },
    { kode_gejala: "G03", nama_gejala: "Emosi tidak stabil", bobot: 0.4 },
    { kode_gejala: "G04", nama_gejala: "Gangguan bicara, pendengaran, atau penglihatan", bobot: 0.4 },
    { kode_gejala: "G05", nama_gejala: "Kelemahan otot", bobot: 0.6 },
    { kode_gejala: "G06", nama_gejala: "Kelumpuhan pada wajah atau bagian tubuh tertentu", bobot: 0.6 },
    { kode_gejala: "G07", nama_gejala: "Kejang", bobot: 0.2 },
    { kode_gejala: "G08", nama_gejala: "Penurunan kesadaran", bobot: 0.4 },
    { kode_gejala: "G09", nama_gejala: "Mual dan muntah", bobot: 0.2 },
    { kode_gejala: "G10", nama_gejala: "Nafsu makan menurun", bobot: 0.3 },
    { kode_gejala: "G11", nama_gejala: "Tubuh terlihat kaku", bobot: 0.2 },
    { kode_gejala: "G12", nama_gejala: "Muncul tonjolan pada bagian ubun-ubun kepala", bobot: 0.4 },
    { kode_gejala: "G13", nama_gejala: "Sakit kepala yang parah", bobot: 0.4 },
    { kode_gejala: "G14", nama_gejala: "Nyeri otot dan sendi", bobot: 0.4 },
    { kode_gejala: "G15", nama_gejala: "Flu", bobot: 0.2 }
  ],

  // Relasi gejala <-> penyakit (many-to-many)
  aturan: [
    { kode_gejala: "G01", kode_penyakit: "P01" },
    { kode_gejala: "G02", kode_penyakit: "P01" },
    { kode_gejala: "G02", kode_penyakit: "P02" },
    { kode_gejala: "G03", kode_penyakit: "P01" },
    { kode_gejala: "G04", kode_penyakit: "P02" },
    { kode_gejala: "G04", kode_penyakit: "P03" },
    { kode_gejala: "G05", kode_penyakit: "P01" },
    { kode_gejala: "G05", kode_penyakit: "P02" },
    { kode_gejala: "G06", kode_penyakit: "P01" },
    { kode_gejala: "G07", kode_penyakit: "P02" },
    { kode_gejala: "G07", kode_penyakit: "P03" },
    { kode_gejala: "G08", kode_penyakit: "P01" },
    { kode_gejala: "G08", kode_penyakit: "P02" },
    { kode_gejala: "G09", kode_penyakit: "P02" },
    { kode_gejala: "G09", kode_penyakit: "P03" },
    { kode_gejala: "G10", kode_penyakit: "P01" },
    { kode_gejala: "G10", kode_penyakit: "P03" },
    { kode_gejala: "G11", kode_penyakit: "P01" },
    { kode_gejala: "G11", kode_penyakit: "P03" },
    { kode_gejala: "G12", kode_penyakit: "P02" },
    { kode_gejala: "G13", kode_penyakit: "P02" },
    { kode_gejala: "G13", kode_penyakit: "P03" },
    { kode_gejala: "G14", kode_penyakit: "P02" },
    { kode_gejala: "G14", kode_penyakit: "P03" },
    { kode_gejala: "G15", kode_penyakit: "P03" }
  ],

  penanganan: [
    { urutan: 1, deskripsi: "Obat-obatan antivirus (dapat diberikan melalui suntikan apabila virus penyebab termasuk virus yang rentan) untuk membantu mengurangi pembengkakan pada otak." },
    { urutan: 2, deskripsi: "Obat-obatan untuk meredakan rasa sakit sesuai anjuran dokter." },
    { urutan: 3, deskripsi: "Obat-obatan untuk mencegah mual dan muntah." },
    { urutan: 4, deskripsi: "Obat-obatan antikonvulsan (anticonvulsant) untuk mencegah terjadinya kejang." }
  ]
};

// Menyusun data pengetahuan dari tabel-tabel di atas (join gejala + aturan)
function bangunPengetahuan(db) {
  const peta = {};
  db.aturan.forEach(a => { (peta[a.kode_gejala] = peta[a.kode_gejala] || []).push(a.kode_penyakit); });
  return {
    penyakit: db.penyakit.map(p => ({ kode: p.kode_penyakit, nama: p.nama_penyakit, deskripsi: p.deskripsi })),
    gejala: db.gejala.map(g => ({ kode: g.kode_gejala, nama: g.nama_gejala, bobot: g.bobot, penyakit: (peta[g.kode_gejala] || []).sort() })),
    penanganan: db.penanganan.slice().sort((a, b) => a.urutan - b.urutan).map(t => t.deskripsi)
  };
}
