// OPSI 1: baca Google Sheet langsung (sheet dibagikan "Siapa saja yang memiliki link = Pelihat").
// Pengundian dihitung di browser, hasilnya berbentuk sama persis dengan Apps Script (opsi 2).
// Hanya nama depan + inisial kata kedua yang ditampilkan ("Ahmad R.").
(function () {
  const HARI = { minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6,
    sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
  const ALIAS = { title: "judul", subtitle: "subjudul", team: "subjudul", drawtime: "jamundian", time: "jamundian",
    timezone: "zonawaktu", drawmode: "caraambil", mode: "caraambil", fixedseats: "kursitetap", startdate: "tanggalmulai",
    start: "tanggalmulai", workdays: "harikerja", seats: "jumlahkursi", numberofseats: "jumlahkursi", key: "kunci", language: "bahasa", listopens: "daftardibuka",
    skippedseats: "kursidilewati", skipseats: "kursidilewati", limitedseats: "kursiterbatas", seatstogether: "kursiberdekatan", sharedseats: "kursiberbagi", limitsstart: "batasanmulai" };
  const GELAR = /^(ir|dr|drs|dra|h|hj|prof|st|mr|mrs|ms|bpk|bapak|ibu|bu|pak)\.?$/i;
  const DAY = 86400000;
  const IZIN = "\u0000izin"; // kunci rentang kursi kelompok di objek grup
  // Kursi Berbagi: pasangan dari sekian hari kerja sebelumnya dihindari (4 → tidak berulang dalam 5 hari kerja).
  const JEDA_PASANGAN = 4;
  // Pesan error ID/EN (isi sama dengan apps-script/Code.gs). Bahasa mengikuti pilihan di halaman.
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
  const E = (k, v = {}) => {
    const l = (window.I18N && window.I18N.lang) || "en";
    return new Error((PESAN[l] || PESAN.en)[k].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? ""));
  };
  const pad = (x) => String(x).padStart(2, "0");
  const parseTgl = (s) => new Date(s + "T00:00:00Z");
  const geser = (s, n) => new Date(parseTgl(s).getTime() + n * DAY).toISOString().slice(0, 10);
  const hariDari = (s) => parseTgl(s).getUTCDay();

  // ---------- Zona waktu resmi tim ----------
  // Nilai "Zona Waktu": nama IANA (Asia/Jakarta, Europe/London, …) atau offset (+7, UTC+8, GMT-5:30).
  // Dihitung dengan Intl → ikut aturan musim panas (DST) bila ada.
  const ZONA_ID = { "Asia/Jakarta": "WIB", "Asia/Pontianak": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" };
  function bacaZona(s) {
    const m = s.replace(/\s/g, "").match(/^(?:utc|gmt)?([+-])(\d{1,2})(?::?(\d{2}))?$/i);
    if (m) {
      const off = (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + (+m[3] || 0));
      if (Math.abs(off) <= 14 * 60) return { off };
    } else {
      try { new Intl.DateTimeFormat("en", { timeZone: s }); return { tz: s }; } catch {}
    }
    throw E("zoneUnknown", { x: s });
  }
  // Selisih zona terhadap UTC (menit) pada saat ms.
  function offsetMenit(Z, ms) {
    if (Z.tz == null) return Z.off;
    const p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: Z.tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(ms).forEach((x) => (p[x.type] = +x.value));
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(ms / 60000) * 60000) / 60000);
  }
  // Tanggal + jam dinding di zona resmi → milidetik UTC (dua putaran agar tepat di sekitar DST).
  function msZona(Z, tgl, jam, menit) {
    const dinding = parseTgl(tgl).getTime() + (jam * 60 + menit) * 60000;
    let ms = dinding - offsetMenit(Z, dinding) * 60000;
    return dinding - offsetMenit(Z, ms) * 60000;
  }
  function labelZona(Z, ms) {
    if (Z.tz && ZONA_ID[Z.tz]) return ZONA_ID[Z.tz];
    if (Z.tz) {
      const p = new Intl.DateTimeFormat("en-US", { timeZone: Z.tz, timeZoneName: "short" }).formatToParts(ms).find((x) => x.type === "timeZoneName");
      return p ? p.value : Z.tz;
    }
    const a = Math.abs(Z.off);
    return `UTC${Z.off < 0 ? "-" : "+"}${Math.floor(a / 60)}${a % 60 ? ":" + pad(a % 60) : ""}`;
  }

  function sheetId(u) {
    u = (u || "").trim();
    const m = u.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]{20,})/);
    if (m) return m[1] === "e" ? "" : m[1];
    return /^[\w-]{25,}$/.test(u) && !/^AKfy/.test(u) ? u : "";
  }
  const urlTab = (id, tab) => `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;

  // utuh = true: baris kosong ikut dipertahankan (posisi baris di tab Denah penting).
  function parseRows(text, utuh) {
    const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => utuh || l.trim());
    if (!lines.length) return [];
    const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
    return lines.map((l) => {
      const out = []; let cur = "", q = false;
      for (let i = 0; i < l.length; i++) {
        const c = l[i];
        if (c === '"') { if (q && l[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
        else if (c === sep && !q) { out.push(cur); cur = ""; }
        else cur += c;
      }
      out.push(cur);
      return out.map((s) => s.trim());
    });
  }

  async function ambil(url, wajib) {
    let r;
    if (location.protocol === "file:") throw E("fileBlocked", { src: "Google Sheet" });
    try { r = await fetch(url, { cache: "no-store" }); }
    catch { throw E("sheetNoNet"); }
    const t = await r.text();
    if (!r.ok || /^\s*<(!doctype|html)/i.test(t)) {
      if (!wajib) return "";
      throw E("sheetNotShared");
    }
    return t;
  }

  // Kolom opsional "abaikan": kosong = ikut diacak, angka = kursi tetap, isi lain (Ya) = tidak ikut.
  function bacaAnggota(rows) {
    if (!rows.length) return [];
    let col = rows[0].findIndex((h) => /^(nama|name)$/i.test(h));
    const ab = col >= 0 ? rows[0].findIndex((h) => /^(abaikan|ignore)$/i.test(h)) : -1;
    // Kolom opsional "panggilan": bila diisi, nama ini yang tampil (nama asli tidak keluar sama sekali).
    const pg = col >= 0 ? rows[0].findIndex((h) => /^(panggilan|nama panggilan|nickname|nick)$/i.test(h.trim())) : -1;
    const body = col >= 0 ? rows.slice(1) : rows;
    if (col < 0) col = 0;
    return body.map((r) => {
      const nama = String(r[col] || "").trim().replace(/\s+/g, " ");
      const v = ab >= 0 ? String(r[ab] || "").trim() : "";
      const panggilan = pg >= 0 ? String(r[pg] || "").trim().replace(/\s+/g, " ") : "";
      return { nama, panggilan, tetap: /^\d+$/.test(v) && +v > 0 ? +v : 0, abai: !!v && !/^(\d+|tidak|no|n|-)$/i.test(v) };
    }).filter((a) => a.nama);
  }
  // "Vina: 3, Budi 12" → [{nama:"Vina", no:3}, ...]. Pemisah nama–nomor: : = - atau spasi.
  function bacaTetap(s) {
    return s.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => {
      const m = x.match(/^(.+?)[\s:=-]+0*(\d+)$/);
      if (!m) throw E("fixedUnreadable", { x });
      return { nama: m[1].trim(), no: +m[2] };
    });
  }
  // "5, 9, 12-14" → [5, 9, 12, 13, 14]: nomor kursi yang tidak ikut diundi (selalu kosong).
  function bacaLewat(s) {
    const out = [];
    s.replace(/\s*[-–]\s*/g, "-").split(/[,;\s]+/).filter(Boolean).forEach((x) => {
      const m = x.match(/^0*(\d+)(?:-0*(\d+))?$/);
      if (!m) throw E("skipUnreadable", { x });
      const a = Math.min(+m[1], +(m[2] || m[1])), b = Math.min(Math.max(+m[1], +(m[2] || m[1])), a + 999);
      for (let i = a; i <= b; i++) if (i > 0 && out.indexOf(i) < 0) out.push(i);
    });
    return out.sort((a, b) => a - b);
  }
  // Jumlah kursi + validasi Kursi Dilewati. Tanpa "Jumlah Kursi": kursi secukupnya untuk semua anggota.
  function aturKursi(jumlah, a, lewat) {
    let N = jumlah || a;
    if (!jumlah) while (N - lewat.filter((no) => no <= N).length < a) N++;
    lewat.forEach((no) => { if (no > N) throw E("skipTooHigh", { no, n: N }); });
    if (lewat.length && a > N - lewat.length) throw E("tooFewFree", { a, n: N - lewat.length, x: lewat.length });
    return N;
  }
  // Nama → nomor kursi tetap (divalidasi). Sumber: kolom "abaikan" (angka) + baris "Kursi Tetap" di Pengaturan.
  function aturTetap(list, N, dariPengaturan = []) {
    const tunggal = (x) => (x.length === 1 ? x[0] : null);
    const tetap = {}, dipakai = {};
    const depan = namaDepan(list.map((a) => a.nama), petaPanggilan(list));
    dariPengaturan.forEach((t) => {
      const cari = t.nama.toLowerCase();
      const a = list.find((x) => x.nama.toLowerCase() === cari) || list.find((x) => depan[x.nama].toLowerCase() === cari)
        || tunggal(list.filter((x) => depan[x.nama].split(" ")[0].toLowerCase() === cari)); // "Vina: 3" tetap cocok dengan "Vina M."
      if (!a) throw E("fixedUnknown", { nama: t.nama });
      if (a.tetap && a.tetap !== t.no) throw E("fixedConflict", { nama: a.nama, a: a.tetap, b: t.no });
      a.tetap = t.no;
    });
    list.forEach((a) => {
      if (!a.tetap) return;
      if (a.tetap > N) throw E("fixedTooHigh", { no: a.tetap, nama: a.nama, n: N });
      if (dipakai[a.tetap]) throw E("fixedDup", { no: a.tetap, a: dipakai[a.tetap], b: a.nama });
      dipakai[a.tetap] = a.nama; tetap[a.nama] = a.tetap;
    });
    return tetap;
  }

  // "Adi {8, 18, 23-24}; Budi {1-5}" → [{nama:"Adi", no:[8,18,23,24]}, ...]
  function bacaBatas(s) {
    const out = [];
    const sisa = s.replace(/([^{};\n]*?)\s*[:=]?\s*\{([^}]*)\}/g, (x, nama, isi) => {
      nama = nama.replace(/^[\s,;]+/, "").trim();
      let no = [];
      try { no = bacaLewat(isi); } catch (e) { no = []; }
      if (!nama || !no.length) throw E("limitUnreadable", { x: x.replace(/^[\s,;]+/, "") });
      out.push({ nama: nama, no: no });
      return "";
    });
    if (sisa.replace(/[\s,;]/g, "")) throw E("limitUnreadable", { x: sisa.replace(/^[\s,;]+|[\s,;]+$/g, "") });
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
        || tunggal(list.filter((x) => depan[x.nama].split(" ")[0].toLowerCase() === cari));
      if (!a) throw E("limitUnknown", { nama: t.nama });
      if (tetap[a.nama]) throw E("limitFixed", { nama: t.nama });
      t.no.forEach((no) => { if (no > N) throw E("limitTooHigh", { no: no, nama: t.nama, n: N }); });
      const boleh = t.no.filter((no) => kursiTetap.indexOf(no) < 0 && (lewat || []).indexOf(no) < 0);
      if (!boleh.length) throw E("limitEmpty", { nama: t.nama });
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
    Object.keys(batas).forEach((a) => { if (!coba(a, {})) throw E("limitImpossible", { nama: depan[a] }); });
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

  // "{Adi, Budi, Citra} {Dewi, Eko}" → [["Adi","Budi","Citra"], ["Dewi","Eko"]]. Satu {} = satu kelompok.
  function bacaDekat(s) {
    const out = [];
    const sisa = s.replace(/\{([^{}]*)\}([\s\d,;–-]*\d)?/g, (x, isi, no) => {
      const nama = isi.split(/\s*[,;&]\s*/).map((n) => n.trim()).filter(Boolean);
      if (nama.length < 2) throw E("groupUnreadable", { x });
      // Nomor setelah } = kursi yang boleh dipakai kelompok ini, format seperti Kursi Dilewati: {Adi, Budi} 5-14
      if (no) {
        try { nama.kursi = bacaLewat(no); } catch (e) { throw E("groupUnreadable", { x: x.trim() }); }
        nama.teks = no.trim();
      }
      out.push(nama);
      return "";
    });
    if (sisa.replace(/[\s,;]/g, "")) throw E("groupUnreadable", { x: sisa.replace(/^[\s,;]+|[\s,;]+$/g, "") });
    return out;
  }

  // Nama → nomor kelompok (divalidasi). Sumber: baris "Kursi Berdekatan" di Pengaturan.
  function aturKelompok(list, N, dari, tetap, batas, lewat) {
    const tunggal = (x) => (x.length === 1 ? x[0] : null);
    const depan = namaDepan(list.map((a) => a.nama), petaPanggilan(list));
    const isi = {}, label = {}, grup = {}, izin = {};
    (dari || []).forEach((daftar, i) => {
      const g = "k" + i; // kunci teks: grup[a] selalu truthy
      isi[g] = []; label[g] = daftar.join(", ");
      if (daftar.kursi) {
        daftar.kursi.forEach((no) => { if (no > N) throw E("groupRangeTooHigh", { g: label[g], no: no, n: N }); });
        izin[g] = daftar.kursi;
      }
      daftar.forEach((n) => {
        const cari = n.toLowerCase();
        const a = list.find((x) => x.nama.toLowerCase() === cari) || list.find((x) => depan[x.nama].toLowerCase() === cari)
          || tunggal(list.filter((x) => depan[x.nama].split(" ")[0].toLowerCase() === cari));
        if (!a) throw E("groupUnknown", { nama: n });
        if (grup[a.nama] != null) throw E("groupDup", { nama: n });
        grup[a.nama] = g; isi[g].push(a.nama);
      });
    });
    // Deret kursi berurutan terpanjang di luar kursi tetap & dilewati.
    const terpakai = Object.keys(tetap).map((a) => tetap[a]).concat(lewat || []);
    let panjang = 0, deret = 0;
    for (let i = 1; i <= N; i++) { deret = terpakai.indexOf(i) < 0 ? deret + 1 : 0; if (deret > panjang) panjang = deret; }
    Object.keys(isi).forEach((g) => {
      isi[g].forEach((a) => {
        if (tetap[a]) throw E("groupFixed", { nama: depan[a] });
        if (batas[a]) throw E("groupLimit", { nama: depan[a] });
      });
      if (!izin[g] && isi[g].length > panjang) throw E("groupTooBig", { g: label[g], a: isi[g].length, n: panjang });
      // Rentang kursi: jumlah kursi kosong (di luar kursi tetap & dilewati) = jumlah anggota → tepat kursi itu,
      // boleh tidak berurutan (mis. blok 2×2 di denah: 15;16;23;24). Selain itu harus ada deret kosong sepanjang kelompok.
      if (izin[g] && izin[g].filter((no) => terpakai.indexOf(no) < 0).length !== isi[g].length) {
        let p = 0, d = 0;
        for (let i = 1; i <= N; i++) { d = izin[g].indexOf(i) >= 0 && terpakai.indexOf(i) < 0 ? d + 1 : 0; if (d > p) p = d; }
        if (isi[g].length > p) throw E("groupRangeSmall", { g: label[g], a: isi[g].length, r: (dari[+g.slice(1)] || {}).teks });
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

  // "{Kiki, Lina, Maya, Nanda}" atau "Kiki, Lina, Maya, Nanda" → daftar nama. Berdua per kursi, dipasangkan ulang tiap hari.
  function bacaBerbagi(s) {
    return s.replace(/[{}]/g, ",").split(/\s*[,;&\n]\s*/).map((n) => n.trim()).filter(Boolean);
  }

  // Nama di "Kursi Berbagi" → nama lengkap anggota (divalidasi). Kosong → [] (undian lama tidak berubah).
  function aturBerbagi(list, dari) {
    const tunggal = (x) => (x.length === 1 ? x[0] : null);
    const depan = namaDepan(list.map((a) => a.nama), petaPanggilan(list));
    const out = [];
    (dari || []).forEach((n) => {
      const cari = n.toLowerCase();
      const a = list.find((x) => x.nama.toLowerCase() === cari) || list.find((x) => depan[x.nama].toLowerCase() === cari)
        || tunggal(list.filter((x) => depan[x.nama].split(" ")[0].toLowerCase() === cari));
      if (!a) throw E("shareUnknown", { nama: n });
      if (out.indexOf(a.nama) >= 0) throw E("shareDup", { nama: n });
      out.push(a.nama);
    });
    if (out.length === 1) throw E("shareFew");
    return out;
  }

  // Pasangan hari t: acak daftar berbagi lalu potong berdua (ganjil: satu orang sendirian).
  // riwayat = [{ nama: rekan sekursi }, ...] dari hari kerja sebelumnya, terbaru dulu (maks. JEDA_PASANGAN hari).
  // Pasangan dari hari-hari itu dihindari, yang paling baru paling dihindari → tidak berulang dalam seminggu (5 hari kerja).
  // Percobaan maks. 1000: mengacak beberapa nama murah, dan pasangan bebas ulangan bisa jarang.
  function pasangkan(bagi, kunci, t, riwayat) {
    let best = null, skorBest = Infinity;
    for (let n = 0; n < 1000 && skorBest > 0; n++) {
      const x = shuffle(bagi, kunci + "|" + t + "|berbagi|" + n), p = [];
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
      if (no > N) throw E("layoutTooHigh", { no: no, n: N });
      if (ada[no]) throw E("layoutDup", { no: no });
      ada[no] = true; sel.push([ub[i], uk[j], no]);
    }));
    if (!sel.length) return null;
    const r0 = Math.min(...sel.map((s) => s[0])), c0 = Math.min(...sel.map((s) => s[1]));
    sel.forEach((s) => { s[0] -= r0 - 1; s[1] -= c0 - 1; });
    return { baris: Math.max(...sel.map((s) => s[0])), kolom: Math.max(...sel.map((s) => s[1])), sel: sel };
  }

  // "2026-11-24" atau "24/11/2026" → "2026-11-24"; lainnya "".
  function bacaTgl(s) {
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
    return "";
  }

  function pengaturan(rows, id) {
    const S = { judul: "Lucky Seat", subjudul: "", jamUndian: 7, menitUndian: 0, tanggalMulai: "", hariKerja: [1, 2, 3, 4, 5], jumlahKursi: 0, kunci: "", caraAmbil: "manual", kursiTetap: [], kursiLewat: [], kursiBatas: [], kursiDekat: [], kursiBagi: [], batasMulai: "", zona: "Asia/Jakarta", bahasa: "", jamDaftar: null, menitDaftar: 0 };
    rows.forEach(([k = "", v = ""]) => {
      k = k.toLowerCase().replace(/[^a-z]/g, ""); k = ALIAS[k] || k; const s = v.trim().replace(/^'/, "");
      if (!s) return;
      if (k === "judul") S.judul = s;
      else if (k === "subjudul" || k === "tim") S.subjudul = s;
      else if (k === "jamundian" || k === "jam") { const j = s.split(/[.:]/); S.jamUndian = +j[0] || 0; S.menitUndian = +j[1] || 0; }
      else if (k === "tanggalmulai" || k === "mulai") S.tanggalMulai = bacaTgl(s) || S.tanggalMulai;
      else if (k === "batasanmulai") S.batasMulai = bacaTgl(s);
      else if (k === "harikerja") {
        const h = s.toLowerCase().replace(/'/g, "").split(/[,;\s]+/).filter(Boolean)
          .map((x) => (/^\d$/.test(x) ? +x : HARI[x])).filter((x) => x >= 0);
        if (h.length) S.hariKerja = h;
      } else if (k === "jumlahkursi" || k === "kursi") S.jumlahKursi = parseInt(s, 10) || 0;
      else if (k === "kunci") S.kunci = s;
      else if (k === "caraambil" || k === "ambil") S.caraAmbil = /oto|auto/i.test(s) ? "otomatis" : "manual";
      else if (k === "kursitetap" || k === "tetap") S.kursiTetap = bacaTetap(s);
      else if (k === "kursidilewati" || k === "dilewati") S.kursiLewat = bacaLewat(s);
      else if (k === "kursiterbatas") S.kursiBatas = bacaBatas(s);
      else if (k === "kursiberdekatan") S.kursiDekat = bacaDekat(s);
      else if (k === "kursiberbagi") S.kursiBagi = bacaBerbagi(s);
      else if (k === "daftardibuka") { const j = s.split(/[.:]/); S.jamDaftar = +j[0] || 0; S.menitDaftar = +j[1] || 0; }
      else if (k === "zonawaktu" || k === "zona") S.zona = s;
      else if (k === "bahasa") S.bahasa = /^(id|ind|indonesia|bahasa)/i.test(s) ? "id" : "en";
    });
    if (!S.tanggalMulai) throw E("startEmpty");
    if (!S.kunci) S.kunci = id;
    S.Z = bacaZona(S.zona);
    return S;
  }

  // { namaLengkap: panggilan } untuk anggota yang kolom panggilannya diisi.
  function petaPanggilan(list) { const p = {}; list.forEach((a) => { if (a.panggilan) p[a.nama] = a.panggilan; }); return p; }
  function namaDepan(list, pgl = {}) {
    const uniq = list.filter((n, i) => list.indexOf(n) === i);
    // Gelar dibuang; inisial di depan ("R. Andi", "M Rizky") dilewati selama masih ada kata lain.
    const kata = (n) => { const k = n.split(" ").filter((w) => !GELAR.test(w)); while (k.length > 1 && /^[a-z]\.?$/i.test(k[0])) k.shift(); return k; };
    const out = {};
    // Nama depan + inisial tiap kata berikutnya: "Ahmad Rofiq" → "Ahmad R.", "Ahmad Rofiq Hidayat" → "Ahmad R. H.".
    // len = panjang singkatan kata kedua (diperpanjang bila bentrok: "Budi Sa." / "Budi Se.").
    const susun = (k, len) => [k[0], ...k.slice(1).map((w, i) => w[0].toUpperCase() + (i ? "" : w.slice(1, len).toLowerCase()) + ".")].join(" ");
    uniq.forEach((n) => { const k = kata(n); out[n] = pgl[n] || (k.length ? susun(k, 1) : n); });
    const hitung = () => { const c = {}; Object.values(out).forEach((v) => (c[v] = (c[v] || 0) + 1)); return c; };
    for (let len = 1; len <= 3; len++) {
      const c = hitung();
      uniq.forEach((n) => { const k = kata(n); if (c[out[n]] > 1 && k[1] && !pgl[n]) out[n] = susun(k, len); });
    }
    const c = hitung(), urut = {};
    uniq.forEach((n) => { if (c[out[n]] > 1) { urut[out[n]] = (urut[out[n]] || 0) + 1; out[n] += " " + urut[out[n]]; } });
    return out;
  }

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
    for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
    return x;
  }

  async function ambilTab(id, nama, wajib) {
    for (const n of nama) { const t = await ambil(urlTab(id, n), false); if (t) return t; }
    return wajib ? ambil(urlTab(id, nama[0]), true) : "";
  }
  const muat = {}; // cache per sheet
  async function data(id) {
    // Tab yang tidak ada dikembalikan gviz sebagai tab pertama → Denah yang isinya sama dengan Anggota/Pengaturan = tidak ada.
    if (!muat[id]) muat[id] = Promise.all([ambilTab(id, ["Anggota", "Members"], true), ambilTab(id, ["Pengaturan", "Settings"], false), ambilTab(id, ["Denah", "Layout"], false)])
      .then(([a, s, d]) => ({ anggota: bacaAnggota(parseRows(a)), S: pengaturan(parseRows(s), id), denah: d && d !== a && d !== s ? parseRows(d, true) : [] }))
      .catch((e) => { delete muat[id]; throw e; });
    return muat[id];
  }

  // Bentuk hasil sama dengan Apps Script: { ok, info, hari }
  async function panggilSheet(id, tglMinta) {
    const { anggota: daftar, S, denah: barisDenah } = await data(id);
    const ikut = daftar.filter((a) => !a.abai), anggota = ikut.map((a) => a.nama);
    if (!anggota.length) throw E("membersEmpty");
    const ganda = anggota.filter((n, i) => anggota.indexOf(n) !== i);
    if (ganda.length) throw E("dupNames", { n: ganda.length });
    // Kursi Berbagi: anggota ini berdua per kursi → yang diundi adalah "unit" kursi bersama (B0, B1, ...).
    const bagi = aturBerbagi(ikut, S.kursiBagi), unit = Array.from({ length: Math.ceil(bagi.length / 2) }, (_, i) => "\u0000B" + i);
    const jml = anggota.length - bagi.length + unit.length;
    const lewat = S.kursiLewat, N = aturKursi(S.jumlahKursi, jml, lewat);
    if (jml > N) throw E("tooFewSeats", { a: jml, n: N });
    // Tanpa kursi tetap/dilewati/berbagi: pool = semua kursi & acak = semua anggota → hasil sama seperti sebelumnya.
    const tetap = aturTetap(ikut.map((a) => ({ ...a })), N, S.kursiTetap), acak = anggota.filter((n) => !tetap[n] && bagi.indexOf(n) < 0).concat(unit);
    Object.keys(tetap).forEach((a) => { if (lewat.includes(tetap[a])) throw E("fixedSkipped", { no: tetap[a], nama: a }); });
    const batas = aturBatas(ikut, N, S.kursiBatas, tetap, lewat);
    const grup = aturKelompok(ikut, N, S.kursiDekat, tetap, batas, lewat);
    const denah = bacaDenah(barisDenah, N);
    const depan0 = namaDepan(anggota, petaPanggilan(ikut));
    bagi.forEach((a) => { if (tetap[a] || batas[a] || grup[a]) throw E("shareConflict", { nama: depan0[a] }); });

    // Jam dinding saat ini di zona resmi tim (bukan zona HP) → semua HP buka bersamaan.
    const nowMs = Date.now(), w = new Date(nowMs + offsetMenit(S.Z, nowMs) * 60000);
    const hariIni = w.toISOString().slice(0, 10);
    const sudahBuka = w.getUTCHours() * 60 + w.getUTCMinutes() >= S.jamUndian * 60 + S.menitUndian;
    const isKerja = (t) => S.hariKerja.includes(hariDari(t));
    const kerjaDekat = (t, arah) => { for (let i = 0; i < 14; i++) { t = geser(t, arah); if (isKerja(t)) return t; } return t; };

    let aktif = sudahBuka ? hariIni : geser(hariIni, -1);
    if (!isKerja(aktif)) aktif = kerjaDekat(aktif, -1);
    const berikut = kerjaDekat(aktif, 1);

    let tgl = /^\d{4}-\d{2}-\d{2}$/.test(tglMinta || "") ? tglMinta : aktif;
    if (tgl < S.tanggalMulai) tgl = S.tanggalMulai;
    if (!isKerja(tgl)) tgl = kerjaDekat(tgl, -1);
    if (tgl > berikut) tgl = aktif;
    if (tgl < S.tanggalMulai) tgl = kerjaDekat(S.tanggalMulai, 1);

    const buka = tgl <= aktif && tgl >= S.tanggalMulai;
    let kursi = null;
    if (buka) {
      // hitung berurutan dari awal; hindari kursi sama dengan hari kerja sebelumnya
      const semua = Array.from({ length: N }, (_, i) => i + 1);
      const terpakai = Object.values(tetap).concat(lewat), pool = semua.filter((no) => !terpakai.includes(no));
      let prev = null, hasil = null, riwayat = [], pasangan = [], kursiLalu = {};
      // Ulangan kursi kemarin: anggota biasa per indeks; unit berbagi per orang di dalam pasangannya.
      const ulang = (a, i, k) => (a[0] === "\u0000" ? pasangan[+a.slice(2)].filter((x) => kursiLalu[x] === k[i]).length : +(prev[i] === k[i]));
      for (let t = S.tanggalMulai; t <= tgl; t = geser(t, 1)) {
        if (!isKerja(t)) continue;
        // Kursi Terbatas & Kelompok hanya berlaku sejak "Batasan Mulai" → hari sebelumnya tidak berubah.
        const mulai = t >= S.batasMulai, b = mulai ? batas : {}, g = mulai ? grup : {};
        // Pasangan berbagi ditentukan dulu, supaya undian kursi bisa menghindari kursi kemarin per orang.
        if (bagi.length) pasangan = pasangkan(bagi, S.kunci, t, riwayat);
        let best = null, skorBest = Infinity;
        for (let n = 0; n < 60 && skorBest > 0; n++) {
          const s = shuffle(pool, `${S.kunci}|${t}|${n}`);
          const k = rapat(s, pasang(s, acak, b), acak, g, b);
          const skor = prev ? acak.reduce((j, a, i) => j + ulang(a, i, k), 0) : 0;
          if (skor < skorBest) { best = k; skorBest = skor; }
        }
        prev = hasil = best;
        if (bagi.length) {
          const lalu = {}; kursiLalu = {};
          pasangan.forEach((q) => { if (q.length > 1) { lalu[q[0]] = q[1]; lalu[q[1]] = q[0]; } });
          riwayat = [lalu].concat(riwayat).slice(0, JEDA_PASANGAN);
          acak.forEach((a, i) => { if (a[0] === "\u0000") pasangan[+a.slice(2)].forEach((x) => (kursiLalu[x] = best[i])); });
        }
      }
      const depan = namaDepan(anggota, petaPanggilan(ikut));
      kursi = semua.map((no) => (lewat.includes(no) ? { no, nama: null, lewat: true } : { no, nama: null }));
      // Kursi berbagi: nama digabung "Kiki & Lina", isi = nama per orang (untuk mencari kursi sendiri).
      const taruh = (k, n) => { if (k.nama) { k.isi = (k.isi || [k.nama]).concat(n); k.nama = k.isi.join(" & "); } else k.nama = n; };
      acak.forEach((a, i) => (a[0] === "\u0000" ? pasangan[+a.slice(2)] : [a]).forEach((n) => taruh(kursi[hasil[i] - 1], depan[n])));
      Object.keys(tetap).forEach((a) => Object.assign(kursi[tetap[a] - 1], { nama: depan[a], tetap: true }));
    }

    let nomor = 0;
    for (let t = S.tanggalMulai; t <= tgl; t = geser(t, 1)) if (isKerja(t)) nomor++;
    const prev = kerjaDekat(tgl, -1);
    return {
      ok: true,
      info: {
        judul: S.judul, subjudul: S.subjudul, jamUndian: S.jamUndian, menitUndian: S.menitUndian, caraAmbil: S.caraAmbil, bahasa: S.bahasa,
        hariIni, aktif, serverMs: nowMs,
        bukaBerikutMs: msZona(S.Z, berikut, S.jamUndian, S.menitUndian),
        zonaLabel: labelZona(S.Z, msZona(S.Z, berikut, S.jamUndian, S.menitUndian)),
        zonaOffset: offsetMenit(S.Z, msZona(S.Z, berikut, S.jamUndian, S.menitUndian)),
        anggota: Object.values(namaDepan(anggota, petaPanggilan(ikut))).sort((a, b) => a.localeCompare(b, "id")), jumlahKursi: N, denah,
      },
      hari: { tgl, nomor, buka, prev: prev >= S.tanggalMulai ? prev : null, next: tgl < aktif ? kerjaDekat(tgl, 1) : tgl === aktif ? berikut : null, kursi,
        // Daftar Dibuka (mode Manual): saat daftar lengkap terbuka untuk semua orang. null = tidak diatur.
        daftarBukaMs: S.jamDaftar == null ? null : msZona(S.Z, tgl, S.jamDaftar, S.menitDaftar) },
    };
  }

  window.SheetSumber = { sheetId, panggilSheet };
})();
