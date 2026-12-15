/**
 * LUCKY SEAT: server undian (Google Apps Script)
 * Sheet tetap PRIVAT. Script ini satu-satunya pintu keluar data, dan hanya mengirim:
 *   - pengaturan tampilan (judul, subjudul, jam, hari kerja)
 *   - NAMA DEPAN + inisial kata kedua anggota + nomor kursi, hanya untuk hari yang SUDAH dibuka
 * Tidak pernah dikirim: nama lengkap, kolom lain, kunci acak, hasil hari yang belum dibuka.
 *
 * EN: Draw server for Lucky Seat. The sheet stays PRIVATE; this script only returns display
 * settings plus FIRST NAMES (with the initial of the second word) and seat numbers for days that are already open.
 * Tabs: Anggota/Members (a "nama"/"name" column), Pengaturan/Settings (A = setting, B = value),
 * Riwayat (created & hidden automatically; results archive, do not edit).
 * Messages follow ?lang=id|en from the website, otherwise the "Bahasa/Language" setting.
 *
 * Tab yang dipakai:
 *   Anggota    : kolom berjudul "nama" (kolom lain boleh ada, TIDAK pernah dikirim)
 *   Pengaturan : kolom A nama pengaturan, kolom B nilai
 *   Riwayat    : dibuat & disembunyikan otomatis. Arsip hasil (jangan diedit).
 */

// Versi API skrip ini (bilangan bulat). Naikkan HANYA bila isi Code.gs berubah dan admin perlu deploy ulang.
// Website meminta minimal CODE_GS_API (version.js); bila lebih kecil, admin melihat peringatan deploy ulang.
const API_VERSION = 17;
const TAB_ANGGOTA = 'Anggota';
const TAB_PENGATURAN = 'Pengaturan';
const TAB_RIWAYAT = 'Riwayat';
const TAB_DENAH = 'Denah';
const IZIN = '\u0000izin'; // kunci rentang kursi kelompok di objek grup
// Kursi Berbagi: pasangan dari sekian hari kerja sebelumnya dihindari (4 → tidak berulang dalam 5 hari kerja).
const JEDA_PASANGAN = 4;
// Zona waktu resmi tim: diisi dari baris "Zona Waktu" di Pengaturan (default WIB).
let ZONA = 'Asia/Jakarta';
const ZONA_ID = { 'Asia/Jakarta': 'WIB', 'Asia/Pontianak': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' };
const HARI = { minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6,
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
const ALIAS = { title: 'judul', subtitle: 'subjudul', team: 'subjudul', drawtime: 'jamundian', time: 'jamundian',
  timezone: 'zonawaktu', drawmode: 'caraambil', mode: 'caraambil', fixedseats: 'kursitetap', startdate: 'tanggalmulai',
  start: 'tanggalmulai', workdays: 'harikerja', seats: 'jumlahkursi', numberofseats: 'jumlahkursi', key: 'kunci', language: 'bahasa', listopens: 'daftardibuka',
  skippedseats: 'kursidilewati', skipseats: 'kursidilewati', limitedseats: 'kursiterbatas', seatstogether: 'kursiberdekatan', sharedseats: 'kursiberbagi', limitsstart: 'batasanmulai' };
// Bahasa pesan: ?lang= dari website, lalu baris "Bahasa" di Pengaturan, default English.
let LANG = '';
const PESAN = {
  "id": {
    "fileBlocked": "Halaman dibuka langsung dari file, jadi browser memblokir {src}. Buka lewat GitHub Pages atau server lokal (npx serve).",
    "sheetNoNet": "Tidak bisa membaca Google Sheet. Cek internet dan pastikan sheet dibagikan \"Siapa saja yang memiliki link\".",
    "sheetNotShared": "Google Sheet belum bisa dibaca. Bagikan sheet: \"Siapa saja yang memiliki link\" sebagai Pelihat, dan pastikan ada tab \"Anggota\".",
    "membersEmpty": "Tab \"Anggota\" kosong atau tidak punya kolom \"nama\".",
    "dupNames": "Ada {n} nama ganda di tab Anggota. Setiap nama harus unik.",
    "tooFewSeats": "Anggota {a} orang, kursi hanya {n}. Perbesar \"Jumlah Kursi\".",
    "startEmpty": "Isi \"Tanggal Mulai\" di tab Pengaturan (mis. 2026-11-09).",
    "zoneUnknown": "\"Zona Waktu\" tidak dikenal: \"{x}\". Contoh: Asia/Jakarta, Asia/Makassar, atau +7.",
    "fixedUnreadable": "\"Kursi Tetap\" tidak terbaca: \"{x}\". Contoh: Vina: 3",
    "fixedUnknown": "Kursi Tetap: nama \"{nama}\" tidak ada di tab Anggota.",
    "fixedConflict": "Kursi tetap {nama} berbeda di tab Anggota ({a}) dan Pengaturan ({b}).",
    "fixedTooHigh": "Kursi tetap {no} ({nama}) melebihi jumlah kursi {n}.",
    "fixedDup": "Kursi tetap {no} dipakai dua orang ({a} & {b}).",
    "fixedSkipped": "Kursi tetap {no} ({nama}) ada di \"Kursi Dilewati\".",
    "limitUnreadable": "\"Kursi Terbatas\" tidak terbaca: \"{x}\". Contoh: Adi {8, 18, 23-24}",
    "limitUnknown": "Kursi Terbatas: nama \"{nama}\" tidak ada di tab Anggota.",
    "limitFixed": "{nama} punya kursi tetap dan kursi terbatas. Pilih salah satu.",
    "limitTooHigh": "Kursi terbatas {no} ({nama}) melebihi jumlah kursi {n}.",
    "limitEmpty": "Semua kursi terbatas {nama} sudah tetap atau dilewati. Tambah nomor lain.",
    "limitImpossible": "Kursi terbatas {nama} selalu habis dipakai anggota terbatas lain. Tambah nomor kursi.",
    "groupUnreadable": "\"Kursi Berdekatan\" tidak terbaca: \"{x}\". Contoh: {Adi, Budi, Citra} {Dewi, Eko}",
    "groupUnknown": "Kursi Berdekatan: nama \"{nama}\" tidak ada di tab Anggota.",
    "groupDup": "Kursi Berdekatan: {nama} ada di dua kelompok.",
    "groupFixed": "{nama} punya kursi tetap dan kursi berdekatan. Pilih salah satu.",
    "groupLimit": "{nama} punya kursi terbatas dan kursi berdekatan. Pilih salah satu.",
    "groupTooBig": "Kelompok \"{g}\" berisi {a} orang, tapi kursi berurutan paling panjang hanya {n}. Kecilkan kelompok atau kurangi kursi tetap/dilewati.",
    "shareUnknown": "Kursi Berbagi: nama \"{nama}\" tidak ada di tab Anggota.",
    "shareDup": "Kursi Berbagi: {nama} tertulis dua kali.",
    "shareFew": "Kursi Berbagi butuh minimal 2 nama.",
    "shareConflict": "{nama} ada di Kursi Berbagi dan juga punya kursi tetap, terbatas, atau berdekatan. Pilih salah satu.",
    "layoutTooHigh": "Denah: kursi {no} melebihi jumlah kursi {n}.",
    "layoutDup": "Denah: nomor {no} tertulis di dua sel. Tulis tiap nomor sekali saja.",
    "groupRangeTooHigh": "Kelompok \"{g}\": kursi {no} melebihi jumlah kursi {n}.",
    "groupRangeSmall": "Kelompok \"{g}\" berisi {a} orang, tapi kursi {r} tidak punya {a} kursi kosong berurutan. Tulis tepat {a} nomor kursi, atau perluas rentangnya.",
    "skipUnreadable": "\"Kursi Dilewati\" tidak terbaca: \"{x}\". Contoh: 5, 9, 12-14",
    "skipTooHigh": "Kursi dilewati {no} melebihi jumlah kursi {n}.",
    "tooFewFree": "Anggota {a} orang, kursi yang diundi hanya {n} ({x} dilewati). Perbesar \"Jumlah Kursi\" atau kurangi \"Kursi Dilewati\".",
    "scriptNoNet": "Tidak bisa terhubung. Cek internet, atau pastikan Web App di-deploy dengan akses \"Siapa saja\".",
    "scriptNoData": "Server tidak memberi data. Pastikan link Web App benar & akses \"Siapa saja\".",
    "serverError": "Terjadi kesalahan di server."
  },
  "en": {
    "fileBlocked": "The page was opened directly from a file, so the browser blocks {src}. Open it via GitHub Pages or a local server (npx serve).",
    "sheetNoNet": "Can't read the Google Sheet. Check your internet and make sure the sheet is shared with \"Anyone with the link\".",
    "sheetNotShared": "The Google Sheet can't be read yet. Share it with \"Anyone with the link\" as Viewer, and make sure it has a \"Members\" (or \"Anggota\") tab.",
    "membersEmpty": "The \"Members\" tab is empty or has no \"name\" column.",
    "dupNames": "There are {n} duplicate names in the Members tab. Every name must be unique.",
    "tooFewSeats": "{a} members but only {n} seats. Increase \"Seats\".",
    "startEmpty": "Fill in \"Start Date\" in the Settings tab (e.g. 2026-11-09).",
    "zoneUnknown": "Unknown \"Time Zone\": \"{x}\". Examples: Asia/Jakarta, Asia/Makassar, or +7.",
    "fixedUnreadable": "Can't read \"Fixed Seats\": \"{x}\". Example: Vina: 3",
    "fixedUnknown": "Fixed Seats: name \"{nama}\" is not in the Members tab.",
    "fixedConflict": "Fixed seat for {nama} differs between the Members tab ({a}) and Settings ({b}).",
    "fixedTooHigh": "Fixed seat {no} ({nama}) is higher than the number of seats {n}.",
    "fixedDup": "Fixed seat {no} is used by two people ({a} & {b}).",
    "fixedSkipped": "Fixed seat {no} ({nama}) is in \"Skipped Seats\".",
    "limitUnreadable": "Can't read \"Limited Seats\": \"{x}\". Example: Adi {8, 18, 23-24}",
    "limitUnknown": "Limited Seats: name \"{nama}\" is not in the Members tab.",
    "limitFixed": "{nama} has both a fixed seat and limited seats. Keep one.",
    "limitTooHigh": "Limited seat {no} ({nama}) is higher than the number of seats {n}.",
    "limitEmpty": "All limited seats of {nama} are fixed or skipped. Add other numbers.",
    "limitImpossible": "Limited seats of {nama} are always taken by other limited members. Add more seat numbers.",
    "groupUnreadable": "Can't read \"Seats Together\": \"{x}\". Example: {Adi, Budi, Citra} {Dewi, Eko}",
    "groupUnknown": "Seats Together: name \"{nama}\" is not in the Members tab.",
    "groupDup": "Seats Together: {nama} is in two groups.",
    "groupFixed": "{nama} has both a fixed seat and seats together. Keep one.",
    "groupLimit": "{nama} has both limited seats and seats together. Keep one.",
    "groupTooBig": "Group \"{g}\" has {a} people, but the longest row of free seats is {n}. Make the group smaller or use fewer fixed/skipped seats.",
    "shareUnknown": "Shared Seats: name \"{nama}\" is not in the Members tab.",
    "shareDup": "Shared Seats: {nama} is listed twice.",
    "shareFew": "Shared Seats needs at least 2 names.",
    "shareConflict": "{nama} is in Shared Seats and also has a fixed, limited or together seat. Keep one.",
    "layoutTooHigh": "Layout: seat {no} is higher than the number of seats {n}.",
    "layoutDup": "Layout: seat {no} is in two cells. Write each number once.",
    "groupRangeTooHigh": "Group \"{g}\": seat {no} is higher than the number of seats {n}.",
    "groupRangeSmall": "Group \"{g}\" has {a} people, but seats {r} have no {a} free seats in a row. Write exactly {a} seat numbers, or widen the range.",
    "skipUnreadable": "Can't read \"Skipped Seats\": \"{x}\". Example: 5, 9, 12-14",
    "skipTooHigh": "Skipped seat {no} is higher than the number of seats {n}.",
    "tooFewFree": "{a} members but only {n} seats to draw ({x} skipped). Increase \"Seats\" or remove some \"Skipped Seats\".",
    "scriptNoNet": "Can't connect. Check your internet, or make sure the Web App is deployed with access \"Anyone\".",
    "scriptNoData": "The server returned no data. Make sure the Web App link is right and access is \"Anyone\".",
    "serverError": "Something went wrong on the server."
  }
};
function E(k, v) {
  v = v || {};
  const p = PESAN[LANG] || PESAN.en;
  return new Error(p[k].replace(/\{(\w+)\}/g, (_, x) => (v[x] == null ? '' : v[x])));
}
const GELAR = /^(ir|dr|drs|dra|h|hj|prof|st|s\.?t|mr|mrs|ms|bpk|bapak|ibu|bu|pak)\.?$/i;

function doGet(e) {
  let out;
  const p = (e && e.parameter) || {};
  LANG = p.lang === 'en' || p.lang === 'id' ? p.lang : '';
  try { out = handle(p); }
  catch (err) { out = { ok: false, error: String((err && err.message) || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Jalankan sekali dari editor (tombol Run) untuk memberi izin & mengecek isi sheet.
function cekPengaturan() {
  const r = handle({});
  Logger.log(JSON.stringify(r, null, 2));
}

function handle(p) {
  const S = pengaturan();
  const ikut = bacaAnggota().filter((a) => !a.abai);
  const anggota = ikut.map((a) => a.nama);
  if (!anggota.length) throw E('membersEmpty');
  const ganda = anggota.filter((n, i) => anggota.indexOf(n) !== i);
  if (ganda.length) throw E('dupNames', { n: ganda.length });
  // Kursi Berbagi: anggota ini berdua per kursi → yang diundi adalah "unit" kursi bersama.
  const bagi = aturBerbagi(ikut, S.kursiBagi), jml = anggota.length - bagi.length + Math.ceil(bagi.length / 2);
  const lewat = S.kursiLewat, N = aturKursi(S.jumlahKursi, jml, lewat);
  if (jml > N) throw E('tooFewSeats', { a: jml, n: N });
  const tetap = aturTetap(ikut, N, S.kursiTetap);
  Object.keys(tetap).forEach((a) => { if (lewat.indexOf(tetap[a]) >= 0) throw E('fixedSkipped', { no: tetap[a], nama: a }); });
  const batas = aturBatas(ikut, N, S.kursiBatas, tetap, lewat);
  const grup = aturKelompok(ikut, N, S.kursiDekat, tetap, batas, lewat);
  const denah = bacaDenah(barisDenah(), N);
  const depan0 = namaDepan(anggota, petaPanggilan(ikut));
  bagi.forEach((a) => { if (tetap[a] || batas[a] || grup[a]) throw E('shareConflict', { nama: depan0[a] }); });

  const now = new Date();
  const hariIni = fmt(now, 'yyyy-MM-dd');
  const menitSkrg = +fmt(now, 'H') * 60 + +fmt(now, 'm');
  const sudahBuka = menitSkrg >= S.jamUndian * 60 + S.menitUndian;
  const isKerja = (t) => S.hariKerja.indexOf(hariDari(t)) >= 0;
  const kerjaDekat = (t, arah) => { for (let i = 0; i < 14; i++) { t = geser(t, arah); if (isKerja(t)) return t; } return t; };

  let aktif = sudahBuka ? hariIni : geser(hariIni, -1);
  if (!isKerja(aktif)) aktif = kerjaDekat(aktif, -1);
  const berikut = kerjaDekat(aktif, 1);
  const bukaBerikutMs = msZona(berikut, S.jamUndian, S.menitUndian);

  // Tanggal yang diminta (default: hari aktif). Tidak bisa melewati hari aktif.
  let tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tgl || '') ? p.tgl : aktif;
  if (tgl < S.tanggalMulai) tgl = S.tanggalMulai;
  if (!isKerja(tgl)) tgl = kerjaDekat(tgl, -1);
  if (tgl > berikut) tgl = aktif;
  if (tgl < S.tanggalMulai) tgl = kerjaDekat(S.tanggalMulai, 1);

  const buka = tgl <= aktif && tgl >= S.tanggalMulai;
  let kursi = null;
  if (buka) {
    const peta = hasilHari(tgl, S, anggota, tetap, batas, grup, N, isKerja, kerjaDekat, bagi); // {namaLengkap: no}
    const nama = Object.keys(peta);
    const depan = namaDepan(nama.concat(anggota), petaPanggilan(ikut));
    const jumlah = Math.max(N, ...nama.map((n) => peta[n]));
    kursi = [];
    for (let i = 1; i <= jumlah; i++) kursi.push(lewat.indexOf(i) >= 0 ? { no: i, nama: null, lewat: true } : { no: i, nama: null });
    // Arsip lama boleh berisi nama di kursi yang kini dilewati: nama menang.
    // Kursi berbagi: nama digabung "Kiki & Lina", isi = nama per orang (untuk mencari kursi sendiri).
    nama.forEach((n) => {
      const k = kursi[peta[n] - 1];
      if (k.nama) { k.isi = (k.isi || [k.nama]).concat(depan[n]); k.nama = k.isi.join(' & '); } else k.nama = depan[n];
      delete k.lewat; if (tetap[n] === peta[n]) k.tetap = true;
    });
  }

  let nomor = 0;
  for (let t = S.tanggalMulai; t <= tgl; t = geser(t, 1)) if (isKerja(t)) nomor++;
  const prev = kerjaDekat(tgl, -1);

  return {
    ok: true,
    info: {
      judul: S.judul, subjudul: S.subjudul, jamUndian: S.jamUndian, menitUndian: S.menitUndian, caraAmbil: S.caraAmbil, bahasa: S.bahasa,
      api: API_VERSION, hariIni: hariIni, aktif: aktif, bukaBerikutMs: bukaBerikutMs, serverMs: now.getTime(),
      zonaLabel: labelZona(new Date(bukaBerikutMs)), zonaOffset: offsetMenit(new Date(bukaBerikutMs)),
      anggota: Object.values(namaDepan(anggota, petaPanggilan(ikut))).sort(), jumlahKursi: N, denah: denah,
    },
    hari: { tgl: tgl, nomor: nomor, buka: buka, prev: prev >= S.tanggalMulai ? prev : null, next: tgl < aktif ? kerjaDekat(tgl, 1) : (tgl === aktif ? berikut : null), kursi: kursi,
      // Daftar Dibuka (mode Manual): saat daftar lengkap terbuka untuk semua orang. null = tidak diatur.
      daftarBukaMs: S.jamDaftar == null ? null : msZona(tgl, S.jamDaftar, S.menitDaftar) },
  };
}

// ---------- Hasil per hari (diarsipkan permanen di tab Riwayat) ----------
function hasilHari(tgl, S, anggota, tetap, batas, grup, N, isKerja, kerjaDekat, bagi) {
  const sh = tabRiwayat();
  const arsip = {};
  const vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues() : [];
  vals.forEach((r) => { const t = r[0] instanceof Date ? fmt(r[0], 'yyyy-MM-dd') : String(r[0]); if (t) arsip[t] = JSON.parse(r[1]); });
  if (arsip[tgl]) return arsip[tgl];

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // hitung semua hari kerja yang belum diarsip, berurutan, sampai tgl
    const baru = [];
    let prev = null, riwayat = [];
    for (let t = S.tanggalMulai; t <= tgl; t = geser(t, 1)) {
      if (!isKerja(t)) continue;
      if (!arsip[t]) {
        // Kursi Terbatas & Kelompok hanya berlaku sejak "Batasan Mulai" (hari yang sudah diarsip tidak pernah berubah).
        const mulai = t >= S.batasMulai;
        arsip[t] = undi(t, S.kunci, anggota, tetap, N, prev, S.kursiLewat, mulai ? batas : {}, mulai ? grup : {}, bagi, riwayat);
        baru.push(["'" + t, JSON.stringify(arsip[t])]);
      }
      prev = arsip[t];
      riwayat = [prev].concat(riwayat).slice(0, JEDA_PASANGAN);
    }
    if (baru.length) sh.getRange(sh.getLastRow() + 1, 1, baru.length, 2).setValues(baru);
  } finally { lock.releaseLock(); }
  return arsip[tgl];
}

function undi(tgl, kunci, anggota, tetap, N, prev, lewat, batas, grup, bagi, riwayat) {
  bagi = bagi || [];
  const terpakai = Object.keys(tetap).map((a) => tetap[a]).concat(lewat || []);
  const pool = []; for (let i = 1; i <= N; i++) if (terpakai.indexOf(i) < 0) pool.push(i);
  // Unit kursi berbagi ("\u0000B0", ...) diundi seperti anggota biasa, di akhir daftar → tanpa berbagi hasil tidak berubah.
  const unit = []; for (let i = 0; i < Math.ceil(bagi.length / 2); i++) unit.push('\u0000B' + i);
  const acak = anggota.filter((a) => !tetap[a] && bagi.indexOf(a) < 0).concat(unit);
  // Pasangan berbagi ditentukan dulu. Rekan sekursi hari-hari sebelumnya dibaca dari arsip:
  // sesama anggota berbagi di nomor kursi yang sama.
  const rekan = (h) => { const m = {}; bagi.forEach((a) => bagi.forEach((b) => { if (a !== b && h[a] && h[a] === h[b]) m[a] = b; })); return m; };
  const pasangan = bagi.length ? pasangkan(bagi, kunci, tgl, (riwayat || []).map(rekan)) : [];
  // Ulangan kursi kemarin: anggota biasa per nama; unit berbagi per orang di dalam pasangannya.
  const ulang = (a, i, k) => (a[0] === '\u0000' ? pasangan[+a.slice(2)].filter((x) => prev[x] === k[i]).length : +(prev[a] === k[i]));
  let best = null, skorBest = Infinity;
  for (let n = 0; n < 60 && skorBest > 0; n++) {
    const s = shuffle(pool, kunci + '|' + tgl + '|' + n);
    const k = rapat(s, pasang(s, acak, batas || {}), acak, grup || {}, batas || {});
    const skor = prev ? acak.reduce((j, a, i) => j + ulang(a, i, k), 0) : 0;
    if (skor < skorBest) { best = k; skorBest = skor; }
  }
  const peta = {};
  acak.forEach((a, i) => (a[0] === '\u0000' ? pasangan[+a.slice(2)] : [a]).forEach((n) => (peta[n] = best[i])));
  Object.keys(tetap).forEach((a) => (peta[a] = tetap[a]));
  return peta;
}

// "{Kiki, Lina, Maya, Nanda}" atau "Kiki, Lina, Maya, Nanda" → daftar nama. Berdua per kursi, dipasangkan ulang tiap hari.
function bacaBerbagi(s) {
  return s.replace(/[{}]/g, ',').split(/\s*[,;&\n]\s*/).map((n) => n.trim()).filter(Boolean);
}

// Nama di "Kursi Berbagi" → nama lengkap anggota (divalidasi). Kosong → [] (undian lama tidak berubah).
function aturBerbagi(list, dari) {
  const tunggal = (x) => (x.length === 1 ? x[0] : null);
  const depan = namaDepan(list.map((a) => a.nama), petaPanggilan(list));
  const out = [];
  (dari || []).forEach((n) => {
    const cari = n.toLowerCase();
    const a = list.find((x) => x.nama.toLowerCase() === cari) || list.find((x) => depan[x.nama].toLowerCase() === cari)
      || tunggal(list.filter((x) => depan[x.nama].split(' ')[0].toLowerCase() === cari));
    if (!a) throw E('shareUnknown', { nama: n });
    if (out.indexOf(a.nama) >= 0) throw E('shareDup', { nama: n });
    out.push(a.nama);
  });
  if (out.length === 1) throw E('shareFew');
  return out;
}

// Pasangan hari t: acak daftar berbagi lalu potong berdua (ganjil: satu orang sendirian).
// riwayat = [{ nama: rekan sekursi }, ...] dari hari kerja sebelumnya, terbaru dulu (maks. JEDA_PASANGAN hari).
// Pasangan dari hari-hari itu dihindari, yang paling baru paling dihindari → tidak berulang dalam seminggu (5 hari kerja).
// Percobaan maks. 1000: mengacak beberapa nama murah, dan pasangan bebas ulangan bisa jarang.
function pasangkan(bagi, kunci, t, riwayat) {
  let best = null, skorBest = Infinity;
  for (let n = 0; n < 1000 && skorBest > 0; n++) {
    const x = shuffle(bagi, kunci + '|' + t + '|berbagi|' + n), p = [];
    for (let i = 0; i < x.length; i += 2) p.push(x.slice(i, i + 2));
    let skor = 0;
    p.forEach((q) => { if (q.length > 1) riwayat.forEach((r, d) => { if (r[q[0]] === q[1]) skor += JEDA_PASANGAN - d; }); });
    if (skor < skorBest) { best = p; skorBest = skor; }
  }
  return best;
}

// Tab Denah: nomor kursi ditulis di sel sesuai letaknya di ruangan. Sel kosong = lorong; teks lain diabaikan.
// Baris/kolom tanpa angka sama sekali dibuang: gviz (Opsi 1) selalu membuang baris kosong, jadi Code.gs ikut.
// Angka 0 = ruang kosong yang dipertahankan (mis. lorong antar-blok meja).
// → { baris, kolom, sel: [[r, c, no], ...] } (r, c mulai 1, tepi kosong dibuang), atau null bila tanpa nomor.
// Hanya untuk tampilan peta; undian tidak membacanya.
function bacaDenah(rows, N) {
  const sel = [], ada = {}, br = [], kl = [];
  rows.forEach((r, i) => r.forEach((v, j) => { if (/^\d+$/.test(String(v).trim())) { br[i] = true; kl[j] = true; } }));
  const urut = (x) => { const m = []; let n = 0; x.forEach((y, i) => (m[i] = n++)); return m; };
  const ub = urut(br), uk = urut(kl);
  rows.forEach((r, i) => r.forEach((v, j) => {
    const m = String(v).trim().match(/^0*(\d+)$/);
    if (!m || +m[1] < 1) return;
    const no = +m[1];
    if (no > N) throw E('layoutTooHigh', { no: no, n: N });
    if (ada[no]) throw E('layoutDup', { no: no });
    ada[no] = true; sel.push([ub[i], uk[j], no]);
  }));
  if (!sel.length) return null;
  const r0 = Math.min(...sel.map((s) => s[0])), c0 = Math.min(...sel.map((s) => s[1]));
  sel.forEach((s) => { s[0] -= r0 - 1; s[1] -= c0 - 1; });
  return { baris: Math.max(...sel.map((s) => s[0])), kolom: Math.max(...sel.map((s) => s[1])), sel: sel };
}

// ---------- Data sheet ----------
// Isi tab Denah (atau Layout) apa adanya, mulai A1. Tanpa tab: [].
function barisDenah() {
  const sh = SpreadsheetApp.getActive().getSheetByName(TAB_DENAH) || SpreadsheetApp.getActive().getSheetByName('Layout');
  return sh && sh.getLastRow() ? sh.getDataRange().getDisplayValues() : [];
}
function bacaAnggota() {
  const sh = SpreadsheetApp.getActive().getSheetByName(TAB_ANGGOTA) || SpreadsheetApp.getActive().getSheetByName('Members');
  if (!sh || sh.getLastRow() < 1) return [];
  const v = sh.getDataRange().getDisplayValues();
  let col = v[0].findIndex((h) => /^(nama|name)$/i.test(String(h).trim()));
  const rows = col >= 0 ? v.slice(1) : v;
  if (col < 0) col = 0;
  // Kolom opsional "abaikan": kosong = ikut diacak, angka = kursi tetap, isi lain (Ya) = tidak ikut.
  const ab = v[0].findIndex((h) => /^(abaikan|ignore)$/i.test(String(h).trim()));
  // Kolom opsional "panggilan": bila diisi, nama ini yang tampil (nama asli tidak keluar sama sekali).
  const pg = v[0].findIndex((h) => /^(panggilan|nama panggilan|nickname|nick)$/i.test(String(h).trim()));
  return rows.map((r) => {
    const nama = String(r[col]).trim().replace(/\s+/g, ' ');
    const x = ab >= 0 && rows !== v ? String(r[ab]).trim() : '';
    const panggilan = pg >= 0 && rows !== v ? String(r[pg]).trim().replace(/\s+/g, ' ') : '';
    return { nama: nama, panggilan: panggilan, tetap: /^\d+$/.test(x) && +x > 0 ? +x : 0, abai: !!x && !/^(\d+|tidak|no|n|-)$/i.test(x) };
  }).filter((a) => a.nama);
}

// "Vina: 3, Budi 12" → [{nama:'Vina', no:3}, ...]. Pemisah nama–nomor: : = - atau spasi.
function bacaTetap(s) {
  return s.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = x.match(/^(.+?)[\s:=-]+0*(\d+)$/);
    if (!m) throw E('fixedUnreadable', { x: x });
    return { nama: m[1].trim(), no: +m[2] };
  });
}

// "5, 9, 12-14" → [5, 9, 12, 13, 14]: nomor kursi yang tidak ikut diundi (selalu kosong).
function bacaLewat(s) {
  const out = [];
  s.replace(/\s*[-–]\s*/g, '-').split(/[,;\s]+/).filter(Boolean).forEach((x) => {
    const m = x.match(/^0*(\d+)(?:-0*(\d+))?$/);
    if (!m) throw E('skipUnreadable', { x: x });
    const a = Math.min(+m[1], +(m[2] || m[1])), b = Math.min(Math.max(+m[1], +(m[2] || m[1])), a + 999);
    for (let i = a; i <= b; i++) if (i > 0 && out.indexOf(i) < 0) out.push(i);
  });
  return out.sort((a, b) => a - b);
}

// Jumlah kursi + validasi Kursi Dilewati. Tanpa "Jumlah Kursi": kursi secukupnya untuk semua anggota.
function aturKursi(jumlah, a, lewat) {
  let N = jumlah || a;
  if (!jumlah) while (N - lewat.filter((no) => no <= N).length < a) N++;
  lewat.forEach((no) => { if (no > N) throw E('skipTooHigh', { no: no, n: N }); });
  if (lewat.length && a > N - lewat.length) throw E('tooFewFree', { a: a, n: N - lewat.length, x: lewat.length });
  return N;
}

function aturTetap(list, N, dariPengaturan) {
  const tunggal = (x) => (x.length === 1 ? x[0] : null);
  const tetap = {}, dipakai = {};
  const depan = namaDepan(list.map((a) => a.nama), petaPanggilan(list));
  (dariPengaturan || []).forEach((t) => {
    const cari = t.nama.toLowerCase();
    const a = list.find((x) => x.nama.toLowerCase() === cari) || list.find((x) => depan[x.nama].toLowerCase() === cari)
      || tunggal(list.filter((x) => depan[x.nama].split(" ")[0].toLowerCase() === cari)); // "Vina: 3" tetap cocok dengan "Vina M."
    if (!a) throw E('fixedUnknown', { nama: t.nama });
    if (a.tetap && a.tetap !== t.no) throw E('fixedConflict', { nama: a.nama, a: a.tetap, b: t.no });
    a.tetap = t.no;
  });
  list.forEach((a) => {
    if (!a.tetap) return;
    if (a.tetap > N) throw E('fixedTooHigh', { no: a.tetap, nama: a.nama, n: N });
    if (dipakai[a.tetap]) throw E('fixedDup', { no: a.tetap, a: dipakai[a.tetap], b: a.nama });
    dipakai[a.tetap] = a.nama; tetap[a.nama] = a.tetap;
  });
  return tetap;
}

// 'Adi {8, 18, 23-24}; Budi {1-5}' → [{nama:'Adi', no:[8,18,23,24]}, ...]
function bacaBatas(s) {
  const out = [];
  const sisa = s.replace(/([^{};\n]*?)\s*[:=]?\s*\{([^}]*)\}/g, (x, nama, isi) => {
    nama = nama.replace(/^[\s,;]+/, '').trim();
    let no = [];
    try { no = bacaLewat(isi); } catch (e) { no = []; }
    if (!nama || !no.length) throw E('limitUnreadable', { x: x.replace(/^[\s,;]+/, '') });
    out.push({ nama: nama, no: no });
    return '';
  });
  if (sisa.replace(/[\s,;]/g, '')) throw E('limitUnreadable', { x: sisa.replace(/^[\s,;]+|[\s,;]+$/g, '') });
  return out;
}

// Nama → daftar kursi yang boleh (divalidasi). Kursi tetap orang lain & kursi dilewati dibuang.
function aturBatas(list, N, dari, tetap, lewat) {
  const tunggal = (x) => (x.length === 1 ? x[0] : null);
  const depan = namaDepan(list.map((a) => a.nama), petaPanggilan(list));
  const kursiTetap = Object.keys(tetap).map((a) => tetap[a]);
  const batas = {};
  (dari || []).forEach((t) => {
    const cari = t.nama.toLowerCase();
    const a = list.find((x) => x.nama.toLowerCase() === cari) || list.find((x) => depan[x.nama].toLowerCase() === cari)
      || tunggal(list.filter((x) => depan[x.nama].split(' ')[0].toLowerCase() === cari));
    if (!a) throw E('limitUnknown', { nama: t.nama });
    if (tetap[a.nama]) throw E('limitFixed', { nama: t.nama });
    t.no.forEach((no) => { if (no > N) throw E('limitTooHigh', { no: no, nama: t.nama, n: N }); });
    const boleh = t.no.filter((no) => kursiTetap.indexOf(no) < 0 && (lewat || []).indexOf(no) < 0);
    if (!boleh.length) throw E('limitEmpty', { nama: t.nama });
    batas[a.nama] = boleh;
  });
  // Cek semua anggota terbatas bisa dapat kursi sekaligus (pencocokan dua sisi).
  const pemilik = {};
  const coba = (a, lihat) => batas[a].some((no) => {
    if (lihat[no]) return false;
    lihat[no] = true;
    if (!pemilik[no] || coba(pemilik[no], lihat)) { pemilik[no] = a; return true; }
    return false;
  });
  Object.keys(batas).forEach((a) => { if (!coba(a, {})) throw E('limitImpossible', { nama: depan[a] }); });
  return batas;
}

// Hasil acak k (urutan kursi) → kursi per anggota acak. Tanpa batasan: k apa adanya (hasil lama tidak berubah).
// Dengan batasan: anggota terbatas dapat kursi lebih dulu, diutamakan sesuai urutan k; sisanya urut k.
function pasang(k, acak, batas) {
  const terbatas = acak.filter((a) => batas[a]);
  if (!terbatas.length) return k;
  terbatas.sort((a, b) => batas[a].length - batas[b].length || acak.indexOf(a) - acak.indexOf(b));
  const rank = {};
  k.forEach((no, i) => (rank[no] = i));
  const pemilik = {};
  const coba = (a, lihat) => batas[a].slice().sort((x, y) => rank[x] - rank[y]).some((no) => {
    if (lihat[no]) return false;
    lihat[no] = true;
    if (!pemilik[no] || coba(pemilik[no], lihat)) { pemilik[no] = a; return true; }
    return false;
  });
  terbatas.forEach((a) => coba(a, {}));
  const dapat = {};
  Object.keys(pemilik).forEach((no) => (dapat[pemilik[no]] = +no));
  const sisa = k.filter((no) => !pemilik[no]);
  let j = 0;
  return acak.map((a) => dapat[a] || sisa[j++]);
}

// '{Adi, Budi, Citra} {Dewi, Eko}' → [['Adi','Budi','Citra'], ['Dewi','Eko']]. Satu {} = satu kelompok.
function bacaDekat(s) {
  const out = [];
  const sisa = s.replace(/\{([^{}]*)\}([\s\d,;–-]*\d)?/g, (x, isi, no) => {
    const nama = isi.split(/\s*[,;&]\s*/).map((n) => n.trim()).filter(Boolean);
    if (nama.length < 2) throw E('groupUnreadable', { x: x });
    // Nomor setelah } = kursi yang boleh dipakai kelompok ini, format seperti Kursi Dilewati: {Adi, Budi} 5-14
    if (no) {
      try { nama.kursi = bacaLewat(no); } catch (e) { throw E('groupUnreadable', { x: x.trim() }); }
      nama.teks = no.trim();
    }
    out.push(nama);
    return '';
  });
  if (sisa.replace(/[\s,;]/g, '')) throw E('groupUnreadable', { x: sisa.replace(/^[\s,;]+|[\s,;]+$/g, '') });
  return out;
}

// Nama → nomor kelompok (divalidasi). Sumber: baris "Kursi Berdekatan" di Pengaturan.
function aturKelompok(list, N, dari, tetap, batas, lewat) {
  const tunggal = (x) => (x.length === 1 ? x[0] : null);
  const depan = namaDepan(list.map((a) => a.nama), petaPanggilan(list));
  const isi = {}, label = {}, grup = {}, izin = {};
  (dari || []).forEach((daftar, i) => {
    const g = 'k' + i; // kunci teks: grup[a] selalu truthy
    isi[g] = []; label[g] = daftar.join(', ');
    if (daftar.kursi) {
      daftar.kursi.forEach((no) => { if (no > N) throw E('groupRangeTooHigh', { g: label[g], no: no, n: N }); });
      izin[g] = daftar.kursi;
    }
    daftar.forEach((n) => {
      const cari = n.toLowerCase();
      const a = list.find((x) => x.nama.toLowerCase() === cari) || list.find((x) => depan[x.nama].toLowerCase() === cari)
        || tunggal(list.filter((x) => depan[x.nama].split(' ')[0].toLowerCase() === cari));
      if (!a) throw E('groupUnknown', { nama: n });
      if (grup[a.nama] != null) throw E('groupDup', { nama: n });
      grup[a.nama] = g; isi[g].push(a.nama);
    });
  });
  // Deret kursi berurutan terpanjang di luar kursi tetap & dilewati.
  const terpakai = Object.keys(tetap).map((a) => tetap[a]).concat(lewat || []);
  let panjang = 0, deret = 0;
  for (let i = 1; i <= N; i++) { deret = terpakai.indexOf(i) < 0 ? deret + 1 : 0; if (deret > panjang) panjang = deret; }
  Object.keys(isi).forEach((g) => {
    isi[g].forEach((a) => {
      if (tetap[a]) throw E('groupFixed', { nama: depan[a] });
      if (batas[a]) throw E('groupLimit', { nama: depan[a] });
    });
    if (!izin[g] && isi[g].length > panjang) throw E('groupTooBig', { g: label[g], a: isi[g].length, n: panjang });
    // Rentang kursi: jumlah kursi kosong (di luar kursi tetap & dilewati) = jumlah anggota → tepat kursi itu,
    // boleh tidak berurutan (mis. blok 2×2 di denah: 15;16;23;24). Selain itu harus ada deret kosong sepanjang kelompok.
    if (izin[g] && izin[g].filter((no) => terpakai.indexOf(no) < 0).length !== isi[g].length) {
      let p = 0, d = 0;
      for (let i = 1; i <= N; i++) { d = izin[g].indexOf(i) >= 0 && terpakai.indexOf(i) < 0 ? d + 1 : 0; if (d > p) p = d; }
      if (isi[g].length > p) throw E('groupRangeSmall', { g: label[g], a: isi[g].length, r: (dari[+g.slice(1)] || {}).teks });
    }
  });
  // Rentang kursi per kelompok ikut di grup dengan kunci yang tidak mungkin jadi nama anggota.
  if (Object.keys(izin).length) grup[IZIN] = izin;
  return grup;
}

// Satukan anggota sekelompok di nomor kursi berurutan. Tanpa kelompok: k apa adanya (hasil lama tidak berubah).
// s = urutan acak pool, k = hasil pasang(). Kursi anggota terbatas tidak dipindah.
// Urutan unit (kelompok, anggota lain, kursi kosong) = urutan nomor kursi hasil undian k, bukan urutan s:
// s[i] adalah kursi acak[i], jadi urutan s sama dengan urutan baris di tab Anggota. Unit diletakkan berurutan
// dari kursi terkecil, dan kelompok yang tidak muat di sisa deret menunggu deret berikutnya.
function rapat(s, k, acak, grup, batas) {
  if (!acak.some((a) => grup[a])) return k;
  const kunci = {}, milik = {};
  acak.forEach((a, i) => { if (batas[a]) kunci[k[i]] = true; else milik[k[i]] = a; });
  let bebas = s.filter((no) => !kunci[no]).sort((x, y) => x - y);
  const unit = [], peta = {};
  s.slice().sort((x, y) => x - y).forEach((no) => {
    if (kunci[no]) return;
    const a = milik[no];
    if (!a) unit.push([null]);
    else if (!grup[a]) unit.push([a]);
    else if (peta[grup[a]]) peta[grup[a]].push(a);
    else unit.push((peta[grup[a]] = [a]));
  });
  const dapat = {}, izin = grup[IZIN];
  // Kelompok dengan rentang kursi dipasang lebih dulu, di deret kosong yang seluruhnya di dalam rentangnya.
  // Pilihan deret ditentukan kursi undian anggota pertamanya (k) → tetap acak & sama di semua HP.
  if (izin) unit.slice().forEach((u) => {
    const boleh = u[0] && izin[grup[u[0]]];
    if (!boleh) return;
    // Nomor yang ditulis pas untuk seluruh kelompok → kelompok bertukar tempat di kursi itu saja.
    const pas = bebas.filter((no) => boleh.indexOf(no) >= 0);
    if (pas.length === u.length) {
      u.forEach((a, y) => (dapat[a] = pas[y]));
      unit.splice(unit.indexOf(u), 1);
      bebas = bebas.filter((no) => pas.indexOf(no) < 0);
      return;
    }
    const calon = bebas.filter((no, x) => u.every((_, y) => bebas[x + y] === no + y && boleh.indexOf(no + y) >= 0));
    if (!calon.length) return;
    const mulai = calon[k[acak.indexOf(u[0])] % calon.length];
    u.forEach((a, y) => (dapat[a] = mulai + y));
    unit.splice(unit.indexOf(u), 1);
    bebas = bebas.filter((no) => no < mulai || no >= mulai + u.length);
  });
  let i = 0;
  while (unit.length) {
    let sisa = 1;
    while (i + sisa < bebas.length && bebas[i + sisa] === bebas[i] + sisa) sisa++;
    let j = unit.findIndex((u) => u.length <= sisa);
    if (j < 0) j = 0;
    unit.splice(j, 1)[0].forEach((a) => { if (a) dapat[a] = bebas[i]; i++; });
  }
  return acak.map((a, x) => (batas[a] ? k[x] : dapat[a]));
}

// Tanggal dari sel (Date atau teks "2026-11-24" / "24/11/2026") → "2026-11-24"; lainnya "".
function bacaTgl(v, s) {
  if (v instanceof Date) return fmtSel(v, 'yyyy-MM-dd');
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
  return '';
}

function pengaturan() {
  const S = { judul: 'Lucky Seat', subjudul: '', jamUndian: 7, menitUndian: 0, tanggalMulai: '', hariKerja: [1, 2, 3, 4, 5], jumlahKursi: 0, caraAmbil: 'manual', kursiTetap: [], kursiLewat: [], kursiBatas: [], kursiDekat: [], kursiBagi: [], batasMulai: '', bahasa: '', jamDaftar: null, menitDaftar: 0 };
  const sh = SpreadsheetApp.getActive().getSheetByName(TAB_PENGATURAN) || SpreadsheetApp.getActive().getSheetByName('Settings');
  if (sh && sh.getLastRow() >= 1) {
    const vals = sh.getRange(1, 1, sh.getLastRow(), 2).getValues();
    vals.forEach((r) => {
      const k0 = String(r[0]).toLowerCase().replace(/[^a-z]/g, ''), k = ALIAS[k0] || k0, v = r[1];
      if (v === '' || v == null) return;
      const s = String(v).trim().replace(/^'/, '');
      if (k === 'judul') S.judul = s;
      else if (k === 'subjudul' || k === 'tim') S.subjudul = s;
      else if (k === 'jamundian' || k === 'jam') {
        if (v instanceof Date) { S.jamUndian = +fmtSel(v, 'H'); S.menitUndian = +fmtSel(v, 'm'); }
        else { const j = s.split(/[.:]/); S.jamUndian = +j[0] || 0; S.menitUndian = +j[1] || 0; }
      } else if (k === 'tanggalmulai' || k === 'mulai') S.tanggalMulai = bacaTgl(v, s) || S.tanggalMulai;
      else if (k === 'batasanmulai') S.batasMulai = bacaTgl(v, s);
      else if (k === 'harikerja') {
        const h = s.toLowerCase().replace(/'/g, '').split(/[,;\s]+/).filter(Boolean)
          .map((x) => (/^\d$/.test(x) ? +x : HARI[x])).filter((x) => x >= 0);
        if (h.length) S.hariKerja = h;
      } else if (k === 'jumlahkursi' || k === 'kursi') S.jumlahKursi = parseInt(s, 10) || 0;
      else if (k === 'caraambil' || k === 'ambil') S.caraAmbil = /oto|auto/i.test(s) ? 'otomatis' : 'manual';
      else if (k === 'kursitetap' || k === 'tetap') S.kursiTetap = bacaTetap(s);
      else if (k === 'kursidilewati' || k === 'dilewati') S.kursiLewat = bacaLewat(s);
      else if (k === 'kursiterbatas') S.kursiBatas = bacaBatas(s);
      else if (k === 'kursiberdekatan') S.kursiDekat = bacaDekat(s);
      else if (k === 'kursiberbagi') S.kursiBagi = bacaBerbagi(s);
      else if (k === 'daftardibuka') {
        if (v instanceof Date) { S.jamDaftar = +fmtSel(v, 'H'); S.menitDaftar = +fmtSel(v, 'm'); }
        else { const j = s.split(/[.:]/); S.jamDaftar = +j[0] || 0; S.menitDaftar = +j[1] || 0; }
      }
      else if (k === 'zonawaktu' || k === 'zona') S.zona = s;
      else if (k === 'bahasa') S.bahasa = /^(id|ind|indonesia|bahasa)/i.test(s) ? 'id' : 'en';
    });
  }
  if (!LANG && S.bahasa) LANG = S.bahasa;
  if (!S.tanggalMulai) throw E('startEmpty');
  ZONA = bacaZona(S.zona || 'Asia/Jakarta');
  // Kunci acak dibuat otomatis & disimpan di server (Script Properties), tidak ada di sheet.
  const props = PropertiesService.getScriptProperties();
  S.kunci = props.getProperty('KUNCI');
  if (!S.kunci) { S.kunci = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('KUNCI', S.kunci); }
  return S;
}

function tabRiwayat() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(TAB_RIWAYAT);
  if (!sh) {
    sh = ss.insertSheet(TAB_RIWAYAT);
    sh.getRange(1, 1, 1, 2).setValues([['tanggal / date', 'hasil / result (JANGAN DIEDIT / DO NOT EDIT)']]);
    sh.hideSheet();
  }
  return sh;
}

// ---------- Nama depan (unik) ----------
// { namaLengkap: panggilan } untuk anggota yang kolom panggilannya diisi.
function petaPanggilan(list) { const p = {}; list.forEach((a) => { if (a.panggilan) p[a.nama] = a.panggilan; }); return p; }

function namaDepan(list, pgl) {
  pgl = pgl || {};
  const uniq = list.filter((n, i) => list.indexOf(n) === i);
  // Gelar dibuang; inisial di depan ("R. Andi", "M Rizky") dilewati selama masih ada kata lain.
  const kata = (n) => { const k = n.split(' ').filter((w) => !GELAR.test(w)); while (k.length > 1 && /^[a-z]\.?$/i.test(k[0])) k.shift(); return k; };
  const out = {};
  // Nama depan + inisial tiap kata berikutnya: "Ahmad Rofiq" → "Ahmad R.", "Ahmad Rofiq Hidayat" → "Ahmad R. H.".
  // len = panjang singkatan kata kedua (diperpanjang bila bentrok: "Budi Sa." / "Budi Se.").
  const susun = (k, len) => [k[0]].concat(k.slice(1).map((w, i) => w[0].toUpperCase() + (i ? '' : w.slice(1, len).toLowerCase()) + '.')).join(' ');
  uniq.forEach((n) => { const k = kata(n); out[n] = pgl[n] || (k.length ? susun(k, 1) : n); });
  const hitung = (o) => { const c = {}; Object.values(o).forEach((v) => (c[v] = (c[v] || 0) + 1)); return c; };
  for (let len = 1; len <= 3; len++) {
    const c = hitung(out);
    uniq.forEach((n) => {
      const k = kata(n);
      if (c[out[n]] > 1 && k[1] && !pgl[n]) out[n] = susun(k, len);
    });
  }
  const c = hitung(out);
  const urut = {};
  uniq.forEach((n) => { if (c[out[n]] > 1) { urut[out[n]] = (urut[out[n]] || 0) + 1; out[n] = out[n] + ' ' + urut[out[n]]; } });
  return out;
}

// ---------- Util ----------
function fmt(d, f) { return Utilities.formatDate(d, ZONA, f); }
function fmtSel(d, f) { return Utilities.formatDate(d, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), f); }
// "Asia/Jakarta" (IANA) atau offset "+7" / "UTC+8" / "GMT-5:30" → zona untuk Utilities.formatDate.
function bacaZona(s) {
  const m = String(s).replace(/\s/g, '').match(/^(?:utc|gmt)?([+-])(\d{1,2})(?::?(\d{2}))?$/i);
  if (m && +m[2] <= 14) return 'GMT' + m[1] + pad(m[2]) + ':' + pad(m[3] || 0);
  try { new Intl.DateTimeFormat('en', { timeZone: s }); return s; } catch (e) {}
  throw E('zoneUnknown', { x: s });
}
function offsetMenit(d) { const z = Utilities.formatDate(d, ZONA, 'Z'); return (z[0] === '-' ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.slice(3, 5)); }
// Tanggal + jam dinding di zona tim → milidetik UTC (dua putaran agar tepat di sekitar DST).
function msZona(tgl, jam, menit) {
  const dinding = parseTgl(tgl).getTime() + (jam * 60 + menit) * 60000;
  const ms = dinding - offsetMenit(new Date(dinding)) * 60000;
  return dinding - offsetMenit(new Date(ms)) * 60000;
}
function labelZona(d) {
  if (ZONA_ID[ZONA]) return ZONA_ID[ZONA];
  const o = offsetMenit(d), a = Math.abs(o);
  return /^GMT/.test(ZONA) ? 'UTC' + (o < 0 ? '-' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + pad(a % 60) : '') : Utilities.formatDate(d, ZONA, 'z');
}
function pad(x) { return String(x).padStart(2, '0'); }
function parseTgl(s) { return new Date(s + 'T00:00:00Z'); }
function geser(s, n) { return new Date(parseTgl(s).getTime() + n * 86400000).toISOString().slice(0, 10); }
function hariDari(s) { return parseTgl(s).getUTCDay(); }

function hash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0) * 4294967296 + (h1 >>> 0);
}
function shuffle(arr, seed) {
  let a = hash(seed) >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const x = arr.slice();
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = x[i]; x[i] = x[j]; x[j] = t; }
  return x;
}
