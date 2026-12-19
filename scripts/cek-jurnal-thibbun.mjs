// Validasi src/data/jurnalThibbun.ts:
// - setiap ID tema yang dirujuk benar-benar ada (dan ayatnya sudah terverifikasi)
// - setiap URL berbentuk https lengkap, tidak ada URL ganda dalam satu topik
// Jalankan: node scripts/cek-jurnal-thibbun.mjs
import { readFileSync } from "node:fs";

const raw = JSON.parse(readFileSync(new URL("../src/data/quranMedis.json", import.meta.url), "utf8"));
const src = readFileSync(new URL("../src/data/jurnalThibbun.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n"); // CRLF (Windows) aman

// ID tema dibangun sama persis seperti src/data/thibbunNabawi.ts
const idValid = new Map();
const dipakai = new Set();
for (const k of Object.values(raw.kategori)) {
  k.tema.forEach((t, i) => {
    if (t.ayat_nomor == null) return;
    let id = `${k.id}-${t.no}`;
    if (dipakai.has(id)) id = `${id}-${i}`;
    dipakai.add(id);
    idValid.set(id, t.tema);
  });
}

const PM = (id) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
const PMC = (id) => `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`;
const DOI = (d) => `https://doi.org/${d}`;
const resolve = (expr) => {
  let m;
  if ((m = /^PM\("([^"]+)"\)$/.exec(expr))) return PM(m[1]);
  if ((m = /^PMC\("([^"]+)"\)$/.exec(expr))) return PMC(m[1]);
  if ((m = /^DOI\("([^"]+)"\)$/.exec(expr))) return DOI(m[1]);
  if ((m = /^"([^"]+)"$/.exec(expr))) return m[1];
  return null;
};

let galat = 0;
const blok = src.split(/\n  \{\n    id: "/).slice(1);
let totalJurnal = 0;
for (const b of blok) {
  const topik = b.slice(0, b.indexOf('"'));
  const tema = [...(/tema: \[([^\]]*)\]/.exec(b)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const id of tema) {
    if (!idValid.has(id)) {
      console.error(`✗ [${topik}] ID tema tidak ditemukan: ${id}`);
      galat++;
    } else console.log(`  [${topik}] ${id} → ${idValid.get(id)}`);
  }
  const urls = [...b.matchAll(/url: ((?:PM|PMC|DOI)\("[^"]+"\)|"[^"]+")/g)].map((m) => resolve(m[1]));
  totalJurnal += urls.length;
  const seen = new Set();
  for (const u of urls) {
    if (!u || !/^https:\/\/[^\s]+$/.test(u)) { console.error(`✗ [${topik}] URL tidak valid: ${u}`); galat++; }
    if (seen.has(u)) { console.error(`✗ [${topik}] URL ganda: ${u}`); galat++; }
    seen.add(u);
  }
}
console.log(`\n${blok.length} topik, ${totalJurnal} jurnal, ${galat} galat`);
process.exit(galat ? 1 : 0);
