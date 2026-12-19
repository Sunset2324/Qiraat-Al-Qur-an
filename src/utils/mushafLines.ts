/**
 * Menyusun baris halaman mushaf Madinah (Hafs, 604 halaman, 15 baris) dari data kata
 * Quran Foundation (`line_number` per kata). Fungsi murni tanpa import supaya bisa diuji
 * langsung dengan Node: scripts/cek-baris-mushaf.mjs.
 *
 * Data hanya berisi baris ayat. Baris yang kosong adalah tempat judul surah dan basmalah.
 */

export interface MushafWord {
  /** teks Uthmani KFGQPC (cocok dengan font UthmanicHafs) */
  t: string;
  /** "surah:ayat" */
  k: string;
  /** true = penanda akhir ayat (nomor ayat) */
  e: boolean;
}

export type MushafLine =
  | { type: "ayah"; words: MushafWord[] }
  | { type: "surah"; surah: number }
  | { type: "basmala" };

export interface ApiVerse {
  verse_key: string;
  words: { text_qpc_hafs: string; line_number: number; char_type_name: string }[];
}

/** Halaman 1 dan 2 (Al-Fatihah & awal Al-Baqarah) hanya 8 baris. */
export const linesPerPage = (page: number) => (page <= 2 ? 8 : 15);

const surahOf = (k: string) => Number(k.split(":")[0]);

export function buildLines(page: number, verses: ApiVerse[]): MushafLine[] {
  const total = linesPerPage(page);
  const slots: (MushafWord[] | undefined)[] = new Array(total);
  let last: MushafWord | null = null;
  for (const v of verses) {
    for (const w of v.words) {
      const i = w.line_number - 1;
      if (i < 0 || i >= total || !w.text_qpc_hafs) throw new Error(`data baris tidak valid (hal ${page})`);
      last = { t: w.text_qpc_hafs, k: v.verse_key, e: w.char_type_name === "end" };
      (slots[i] ??= []).push(last);
    }
  }
  if (!last) throw new Error(`halaman kosong (hal ${page})`);

  const out: MushafLine[] = new Array(total);
  for (let i = 0; i < total; ) {
    const words = slots[i];
    if (words) {
      out[i++] = { type: "ayah", words };
      continue;
    }
    let end = i;
    while (end < total && !slots[end]) end++;
    const gap = end - i;
    const next = slots[end]?.[0];
    if (next) {
      // celah sebelum ayat pertama sebuah surah: [judul, basmalah]
      const [surah, ayah] = next.k.split(":").map(Number);
      const basmala = surah !== 1 && surah !== 9;
      if (ayah !== 1 || gap > (basmala ? 2 : 1)) throw new Error(`celah tak dikenal (hal ${page})`);
      // gap 1 dengan basmalah: judulnya ada di baris terakhir halaman sebelumnya
      if (basmala) {
        out[end - 1] = { type: "basmala" };
        if (gap === 2) out[i] = { type: "surah", surah };
      } else out[i] = { type: "surah", surah };
    } else {
      // celah di akhir halaman: judul (dan mungkin basmalah) surah berikutnya
      const surah = surahOf(last.k) + 1;
      if (gap > (surah === 9 ? 1 : 2)) throw new Error(`celah tak dikenal (hal ${page})`);
      out[i] = { type: "surah", surah };
      if (gap === 2) out[i + 1] = { type: "basmala" };
    }
    i = end;
  }
  return out;
}
