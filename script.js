// ===== DATA PENGETAHUAN =====
// Dibangun dari "database" JavaScript di database.js (tabel penyakit, gejala, aturan, penanganan).
const KNOWLEDGE = bangunPengetahuan(DATABASE);
const DISEASE_COLORS = { P01: 'bg-blue-600', P02: 'bg-indigo-600', P03: 'bg-teal-600' };
const DEFAULT_COLOR = 'bg-slate-600';
// Riwayat disimpan per akun di browser (localStorage)
const historyKey = () => 'pakar_riwayat_' + ((Auth.sesi() || {}).username || 'tamu');

let DISEASES = {};
let SYMPTOMS = [];
let TREATMENTS = [];

function loadKnowledge() {
  DISEASES = Object.fromEntries(KNOWLEDGE.penyakit.map(p => [p.kode, {
    code: p.kode,
    name: p.nama,
    desc: p.deskripsi,
    color: DISEASE_COLORS[p.kode] || DEFAULT_COLOR
  }]));
  SYMPTOMS = KNOWLEDGE.gejala.map(g => ({
    code: g.kode,
    name: g.nama,
    weight: g.bobot,
    diseases: g.penyakit
  }));
  TREATMENTS = KNOWLEDGE.penanganan;
}

// ===== RENDER TAMPILAN =====
const badge = code =>
  `<span class="inline-block bg-slate-100 text-slate-700 text-xs font-bold px-2 py-0.5 rounded mr-1">${code}</span>`;

function renderDiseaseCards() {
  document.getElementById('disease-cards').innerHTML = Object.values(DISEASES).map(d => `
    <div class="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 card-hover">
      <span class="inline-block text-xs font-bold text-white px-2.5 py-1 rounded-md ${d.color} mb-3">${d.code}</span>
      <h3 class="text-lg font-bold text-slate-900 mb-2">${d.name}</h3>
      <p class="text-sm text-slate-600 leading-relaxed">${d.desc}</p>
    </div>
  `).join('');
}

function renderReferenceTable() {
  document.getElementById('ref-symptom-tbody').innerHTML = SYMPTOMS.map(s => `
    <tr class="hover:bg-slate-50">
      <td class="py-2.5 px-4 font-bold text-blue-700">${s.code}</td>
      <td class="py-2.5 px-4 text-slate-800">${s.name}</td>
      <td class="py-2.5 px-4 text-center font-semibold">${s.weight.toFixed(2)}</td>
      <td class="py-2.5 px-4">${s.diseases.map(badge).join('')}</td>
    </tr>
  `).join('');
}

function renderConsultTable() {
  document.getElementById('consult-tbody').innerHTML = SYMPTOMS.map((s, idx) => `
    <tr class="hover:bg-blue-50/50 transition cursor-pointer" onclick="toggleCheckbox('${s.code}')">
      <td class="py-3 px-4 text-center text-slate-500 font-medium">${idx + 1}</td>
      <td class="py-3 px-4 text-center font-bold text-blue-700">${s.code}</td>
      <td class="py-3 px-4 font-medium text-slate-800">${s.name}?</td>
      <td class="py-3 px-4 text-center text-slate-600 font-semibold">${s.weight.toFixed(2)}</td>
      <td class="py-3 px-4 text-center" onclick="event.stopPropagation()">
        <input type="checkbox" id="chk-${s.code}" value="${s.code}" aria-label="${s.code}: ${s.name}"
          onchange="updateCounter()"
          class="symptom-chk w-5 h-5 text-blue-700 rounded border-slate-300 focus:ring-blue-500 cursor-pointer" />
      </td>
    </tr>
  `).join('');
}

async function initApp() {
  const pengguna = Auth.sesi();
  document.getElementById('user-name').textContent = pengguna ? pengguna.nama : '';
  document.getElementById('welcome-name').textContent = pengguna ? pengguna.nama : '';
  document.getElementById('consult-date').value = new Date().toLocaleDateString('en-CA');
  try {
    loadKnowledge();
  } catch (err) {
    showAppError('Tidak dapat memuat data pengetahuan: ' + err.message);
    return;
  }
  document.getElementById('stat-penyakit').textContent = Object.keys(DISEASES).length;
  document.getElementById('stat-gejala').textContent = SYMPTOMS.length;
  renderDiseaseCards();
  renderReferenceTable();
  renderConsultTable();
  updateCounter();
  renderHistory();
}

function showAppError(msg) {
  const el = document.getElementById('app-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

// ===== RIWAYAT KONSULTASI (disimpan di browser) =====
function setSaveStatus(text, colorClass) {
  const el = document.getElementById('save-status');
  el.textContent = text;
  el.className = 'no-print text-xs font-semibold mt-4 ' + colorClass;
}

function readHistory() {
  try {
    return JSON.parse(localStorage.getItem(historyKey())) || [];
  } catch (e) {
    return [];
  }
}

function writeHistory(list) {
  try {
    localStorage.setItem(historyKey(), JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

function saveConsultation(payload) {
  const list = readHistory();
  const id = list.length ? Math.max(...list.map(x => x.id)) + 1 : 1;
  list.unshift({ id, ...payload, waktu: new Date().toISOString() });
  if (writeHistory(list.slice(0, 50))) {
    setSaveStatus('Hasil tersimpan di riwayat akun ini di browser (konsultasi #' + id + ').', 'text-emerald-700');
  } else {
    setSaveStatus('Hasil belum tersimpan: penyimpanan browser tidak tersedia.', 'text-rose-600');
  }
  renderHistory();
}

const escapeHtml = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderHistory() {
  const list = readHistory();
  const el = document.getElementById('history-list');
  document.getElementById('history-clear').classList.toggle('hidden', list.length === 0);
  if (!list.length) {
    el.innerHTML = '<p class="text-sm text-slate-500">Belum ada riwayat konsultasi.</p>';
    return;
  }
  el.innerHTML = list.map(h => `
    <div class="flex flex-wrap items-center justify-between gap-2 py-3 border-b border-slate-100 last:border-0">
      <div>
        <div class="text-sm font-bold text-slate-900">#${h.id} — ${escapeHtml(h.nama_pasien)}</div>
        <div class="text-xs text-slate-500">${formatDate(h.tanggal)} · ${h.gejala.length} gejala</div>
      </div>
      <div class="text-right">
        <div class="text-sm font-semibold text-blue-800">${DISEASES[h.kode_penyakit] ? escapeHtml(DISEASES[h.kode_penyakit].name) : escapeHtml(h.kode_penyakit)}</div>
        <div class="text-xs font-bold text-slate-600">${(h.nilai_kepercayaan * 100).toFixed(1)}%</div>
      </div>
    </div>
  `).join('');
}

function clearHistory() {
  if (!confirm('Hapus seluruh riwayat konsultasi di browser ini?')) return;
  writeHistory([]);
  renderHistory();
}

// ===== INTERAKSI FORM =====
function showError(msg) {
  const el = document.getElementById('form-error');
  el.textContent = msg;
  el.classList.toggle('hidden', !msg);
}

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function toggleCheckbox(code) {
  const el = document.getElementById('chk-' + code);
  el.checked = !el.checked;
  updateCounter();
}

function updateCounter() {
  const checked = document.querySelectorAll('.symptom-chk:checked').length;
  document.getElementById('selected-counter').innerHTML =
    `Gejala dipilih: <span class="text-blue-700 font-bold">${checked}</span> dari ${SYMPTOMS.length} gejala`;
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-page').forEach(el => el.classList.add('hidden'));
  document.getElementById('page-' + tabName).classList.remove('hidden');

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('tab-active');
    btn.classList.add('bg-white/10', 'hover:bg-white/20', 'text-white');
    btn.setAttribute('aria-selected', 'false');
  });
  const activeBtn = document.getElementById('tab-' + tabName);
  activeBtn.classList.add('tab-active');
  activeBtn.classList.remove('bg-white/10', 'hover:bg-white/20');
  activeBtn.setAttribute('aria-selected', 'true');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function loadJournalExample() {
  resetForm();
  document.getElementById('patient-name').value = 'Ibal (Contoh Kasus P01)';
  const journalCodes = ['G01', 'G02', 'G03', 'G05', 'G06', 'G11'];
  journalCodes.forEach(c => {
    const el = document.getElementById('chk-' + c);
    if (el) el.checked = true;
  });
  updateCounter();
}

function resetForm() {
  document.getElementById('patient-name').value = '';
  document.querySelectorAll('.symptom-chk').forEach(chk => chk.checked = false);
  showError('');
  updateCounter();
}

// ===== PERHITUNGAN DEMPSTER-SHAFER =====
// Aturan kombinasi Dempster
function combineMass(m1, m2) {
  const result = {};
  let conflict = 0;

  for (const [k1, v1] of Object.entries(m1)) {
    for (const [k2, v2] of Object.entries(m2)) {
      const prod = v1 * v2;
      let intersection;
      if (k1 === 'THETA') {
        intersection = k2;
      } else if (k2 === 'THETA') {
        intersection = k1;
      } else {
        const s1 = k1.split(',');
        const s2 = k2.split(',');
        const inter = s1.filter(x => s2.includes(x)).sort();
        intersection = inter.length > 0 ? inter.join(',') : 'EMPTY';
      }

      if (intersection === 'EMPTY') {
        conflict += prod;
      } else {
        result[intersection] = (result[intersection] || 0) + prod;
      }
    }
  }

  const norm = 1 - conflict;
  const normalized = {};
  if (norm > 0) {
    for (const [k, v] of Object.entries(result)) {
      normalized[k] = v / norm;
    }
  }
  return { normalized, conflict };
}

function runDiagnosis() {
  const selected = SYMPTOMS.filter(s => document.getElementById('chk-' + s.code).checked);
  if (selected.length === 0) {
    showError('Silakan pilih minimal 1 gejala terlebih dahulu.');
    return;
  }
  showError('');

  const patientName = document.getElementById('patient-name').value.trim() || 'Pasien Umum';
  const consultDate = document.getElementById('consult-date').value;

  // Hitung kombinasi Dempster-Shafer berurutan
  let currentMass = null;
  const steps = [];

  selected.forEach((sym, index) => {
    const key = sym.diseases.slice().sort().join(',');
    const newMass = { [key]: sym.weight, THETA: +(1 - sym.weight).toFixed(6) };

    if (index === 0) {
      currentMass = { ...newMass };
      steps.push({
        step: index + 1,
        symptom: sym,
        massAfter: { ...currentMass },
        conflict: 0
      });
    } else {
      const { normalized, conflict } = combineMass(currentMass, newMass);
      currentMass = normalized;
      steps.push({
        step: index + 1,
        symptom: sym,
        massAfter: { ...currentMass },
        conflict
      });
    }
  });

  // Hitung skor untuk masing-masing penyakit P01, P02, P03 (belief + plausibility share)
  const scores = Object.keys(DISEASES).map(code => {
    let belief = 0;
    let plaus = 0;
    for (const [k, v] of Object.entries(currentMass)) {
      if (k === code) belief += v;
      if (k === 'THETA' || k.split(',').includes(code)) plaus += v;
    }
    // Gunakan belief jika ada himpunan tunggal, atau fallback ke plausibility proporsional jika hanya irisan
    const finalVal = belief > 0 ? belief : plaus * 0.5;
    return {
      code,
      name: DISEASES[code].name,
      color: DISEASES[code].color,
      belief,
      plaus,
      score: Math.min(finalVal, 1)
    };
  }).sort((a, b) => b.score - a.score);

  const top = scores[0];

  // Render Result UI
  document.getElementById('empty-result').classList.add('hidden');
  document.getElementById('result-content').classList.remove('hidden');

  document.getElementById('res-patient-name').textContent = patientName;
  document.getElementById('res-date').textContent = formatDate(consultDate);
  document.getElementById('res-top-disease').textContent = `${top.name} (${top.code})`;
  document.getElementById('res-top-percent').textContent = `${(top.score * 100).toFixed(1)}%`;
  document.getElementById('res-top-desc').textContent = DISEASES[top.code].desc;

  // Bars
  const barContainer = document.getElementById('probability-bars');
  barContainer.innerHTML = scores.map(item => `
    <div>
      <div class="flex justify-between text-sm font-semibold mb-1">
        <span class="text-slate-800">${item.code} — ${item.name}</span>
        <span class="text-slate-900">${(item.score * 100).toFixed(2)}%</span>
      </div>
      <div class="w-full bg-slate-100 rounded-full h-3.5 overflow-hidden">
        <div class="${item.color} h-3.5 rounded-full transition-all duration-500" style="width: ${(item.score * 100).toFixed(1)}%"></div>
      </div>
    </div>
  `).join('');

  // Selected Symptoms List
  document.getElementById('res-selected-symptoms').innerHTML =
    selected.map(s => `<li><strong>${s.code}</strong>: ${s.name} (Bobot: ${s.weight.toFixed(2)})</li>`).join('');

  // Treatments
  document.getElementById('res-treatments').innerHTML =
    TREATMENTS.map(t => `<li>${t}</li>`).join('');

  // Steps detail
  const stepsDiv = document.getElementById('ds-steps-container');
  stepsDiv.innerHTML = steps.map(st => `
    <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
      <div class="font-bold text-slate-800 mb-2">
        Iterasi ${st.step}: Memasukkan ${st.symptom.code} (${st.symptom.name}) — Bobot ${st.symptom.weight.toFixed(2)}
        ${st.conflict > 0 ? `<span class="text-rose-600 ml-2">(Konflik K = ${st.conflict.toFixed(4)})</span>` : ''}
      </div>
      <div class="flex flex-wrap gap-2">
        ${Object.entries(st.massAfter).map(([k, v]) => `
          <span class="bg-white border border-slate-300 px-2.5 py-1 rounded-md font-mono text-slate-700">
            m{${k === 'THETA' ? 'θ' : k}} = <strong>${v.toFixed(4)}</strong>
          </span>
        `).join('')}
      </div>
    </div>
  `).join('');

  saveConsultation({
    nama_pasien: patientName,
    tanggal: consultDate,
    kode_penyakit: top.code,
    nilai_kepercayaan: +top.score.toFixed(4),
    gejala: selected.map(sym => sym.code)
  });

  switchTab('hasil');
}

// ===== RINCIAN PERHITUNGAN =====
function toggleSteps() {
  const el = document.getElementById('ds-steps-container');
  const lbl = document.getElementById('toggle-steps-label');
  if (el.classList.contains('hidden')) {
    el.classList.remove('hidden');
    lbl.textContent = 'Sembunyikan Rincian Langkah Perhitungan Dempster-Shafer';
  } else {
    el.classList.add('hidden');
    lbl.textContent = 'Tampilkan Rincian Langkah Perhitungan Dempster-Shafer';
  }
}

// ===== INISIALISASI =====
initApp();
