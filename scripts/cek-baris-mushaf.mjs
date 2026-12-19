// Menguji src/utils/mushafLines.ts terhadap seluruh 604 halaman (ambil langsung, tidak disimpan):
// - jumlah baris per halaman, judul & basmalah tiap surah tepat satu
// - 6236 ayat berurutan tanpa ada yang hilang/ganda, tiap ayat ditutup penanda akhir
// Jalankan: node scripts/cek-baris-mushaf.mjs [file-keluaran-daftar-karakter]
import { writeFileSync } from "node:fs";
import { buildLines, linesPerPage } from "../src/utils/mushafLines.ts";

const url = (p) =>
  `https://api.quran.com/api/v4/verses/by_page/${p}?words=true&word_fields=text_qpc_hafs,line_number&mushaf=5&per_page=50`;

async function ambil(p) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url(p));
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === 3) throw e;
      await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
    }
  }
}

const pages = [];
for (let p = 1; p <= 604; p += 6) {
  const batch = Array.from({ length: Math.min(6, 605 - p) }, (_, i) => p + i);
  pages.push(...(await Promise.all(batch.map(ambil))));
}

const galat = [];
const keys = [];
const judul = [];
const basmalah = [];
const chars = new Set();
let surahKini = 0;
pages.forEach((d, idx) => {
  const p = idx + 1;
  if (d.pagination.next_page) galat.push(`hal ${p}: data terpotong (lebih dari 50 ayat)`);
  let lines;
  try {
    lines = buildLines(p, d.verses);
  } catch (e) {
    galat.push(e.message);
    return;
  }
  if (lines.length !== linesPerPage(p) || lines.includes(undefined) || Object.keys(lines).length !== lines.length)
    galat.push(`hal ${p}: ada baris kosong tak terisi`);
  for (const l of lines) {
    if (!l) continue;
    if (l.type === "surah") judul.push((surahKini = l.surah));
    else if (l.type === "basmala") basmalah.push(surahKini);
    else
      for (const w of l.words) {
        for (const c of w.t) chars.add(c.codePointAt(0));
        if (keys.at(-1)?.k !== w.k) keys.push({ k: w.k, end: 0 });
        if (w.e) keys.at(-1).end++;
      }
  }
});

const urut = keys.map((x) => x.k.split(":").map(Number));
urut.forEach(([s, a], i) => {
  const [ps, pa] = urut[i - 1] ?? [0, 0];
  if (!((s === ps && a === pa + 1) || (s === ps + 1 && a === 1))) galat.push(`urutan ayat loncat: ${ps}:${pa} -> ${s}:${a}`);
});
for (const x of keys) if (x.end !== 1) galat.push(`ayat ${x.k}: penanda akhir = ${x.end}`);
const range = (from) => Array.from({ length: 115 - from }, (_, i) => i + from);
if (keys.length !== 6236) galat.push(`jumlah ayat ${keys.length}, seharusnya 6236`);
if (judul.join() !== range(1).join()) galat.push(`judul surah tidak lengkap/urut (${judul.length})`);
if (basmalah.join() !== range(2).filter((s) => s !== 9).join()) galat.push(`basmalah tidak lengkap/urut (${basmalah.length})`);

if (process.argv[2]) writeFileSync(process.argv[2], [...chars].sort((a, b) => a - b).join("\n"));
console.log(galat.slice(0, 30).join("\n"));
console.log(`${pages.length} halaman, ${keys.length} ayat, ${judul.length} judul, ${basmalah.length} basmalah, ${chars.size} karakter unik, ${galat.length} galat`);
process.exit(galat.length ? 1 : 0);
