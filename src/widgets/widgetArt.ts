// Gambar SVG untuk widget Android (dirender AndroidSVG lewat SvgWidget).
//
// Catatan: SvgWidget merender SVG pada ukuran aslinya lalu ImageView menskalakannya
// dengan mempertahankan rasio. Supaya latar memenuhi widget tanpa sisa, SVG dibuat
// dengan width/height PERSIS sama dengan ukuran widget (dp) dari widgetInfo.
// Motif disusun sebagai elemen eksplisit (bukan <pattern>) agar aman di semua renderer.

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Latar motif batik kawung, sama dengan BatikPattern di aplikasi. */
export function kawungSvg(w: number, h: number, opts: { color: string; opacity: number; cell?: number; stroke?: number }) {
  const cell = opts.cell ?? 34;
  const stroke = opts.stroke ?? 1.8;
  const hc = cell / 2;
  const q = cell / 4;
  const rx = cell * 0.2;
  const parts: string[] = [];
  for (let y = 0; y < h + cell; y += cell) {
    for (let x = 0; x < w + cell; x += cell) {
      parts.push(
        `<ellipse cx="${r1(x + hc)}" cy="${r1(y + q)}" rx="${r1(rx)}" ry="${r1(q)}"/>`,
        `<ellipse cx="${r1(x + hc)}" cy="${r1(y + hc + q)}" rx="${r1(rx)}" ry="${r1(q)}"/>`,
        `<ellipse cx="${r1(x + q)}" cy="${r1(y + hc)}" rx="${r1(q)}" ry="${r1(rx)}"/>`,
        `<ellipse cx="${r1(x + hc + q)}" cy="${r1(y + hc)}" rx="${r1(q)}" ry="${r1(rx)}"/>`,
        `<circle cx="${r1(x + hc)}" cy="${r1(y + hc)}" r="${r1(cell * 0.06)}" fill="${opts.color}" stroke="none"/>`
      );
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<g fill="none" stroke="${opts.color}" stroke-width="${stroke}" opacity="${opts.opacity}">${parts.join("")}</g></svg>`
  );
}

/**
 * Bentuk kubah masjid untuk satu kotak waktu shalat:
 * tiang + bulan sabit kecil di puncak, kubah bawang, lalu badan persegi dengan sudut bawah membulat.
 * `domeH` = tinggi bagian kubah (dari puncak tiang sampai dasar kubah).
 */
export function kubahSvg(w: number, h: number, opts: { fill: string; stroke?: string; finial: string; bg: string; domeH?: number }) {
  const cx = w / 2;
  const domeH = opts.domeH ?? Math.min(h * 0.45, w * 0.62);
  const tip = 2; // puncak sabit
  const domeTop = Math.max(tip + 9, domeH * 0.28); // titik teratas kubah (di bawah tiang)
  const base = domeH; // dasar kubah = awal badan
  const sh = 3; // bahu kecil di kiri/kanan dasar kubah
  const rb = Math.min(12, w * 0.18); // radius sudut bawah
  const sw = opts.stroke ? 1.2 : 0;
  const i = sw / 2; // inset agar garis tidak terpotong

  // Kubah bawang: menggembung sedikit keluar lalu meruncing ke puncak.
  const path = [
    `M ${r1(i)} ${r1(h - rb)}`,
    `L ${r1(i)} ${r1(base)}`,
    `L ${r1(sh)} ${r1(base)}`,
    `C ${r1(sh - w * 0.04)} ${r1(base - (base - domeTop) * 0.55)} ${r1(cx - w * 0.2)} ${r1(domeTop + (base - domeTop) * 0.18)} ${r1(cx)} ${r1(domeTop)}`,
    `C ${r1(cx + w * 0.2)} ${r1(domeTop + (base - domeTop) * 0.18)} ${r1(w - sh + w * 0.04)} ${r1(base - (base - domeTop) * 0.55)} ${r1(w - sh)} ${r1(base)}`,
    `L ${r1(w - i)} ${r1(base)}`,
    `L ${r1(w - i)} ${r1(h - rb)}`,
    `Q ${r1(w - i)} ${r1(h - i)} ${r1(w - rb)} ${r1(h - i)}`,
    `L ${r1(rb)} ${r1(h - i)}`,
    `Q ${r1(i)} ${r1(h - i)} ${r1(i)} ${r1(h - rb)}`,
    "Z",
  ].join(" ");

  // Tiang + bulan sabit (dua lingkaran: isi lalu potong dengan warna latar widget)
  const crescentR = 3.2;
  const cy = tip + crescentR;
  const finial =
    `<line x1="${r1(cx)}" y1="${r1(cy + crescentR)}" x2="${r1(cx)}" y2="${r1(domeTop + 1)}" stroke="${opts.finial}" stroke-width="1.4" stroke-linecap="round"/>` +
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${crescentR}" fill="${opts.finial}"/>` +
    `<circle cx="${r1(cx + 1.6)}" cy="${r1(cy - 0.8)}" r="${r1(crescentR * 0.85)}" fill="${opts.bg}"/>`;

  const strokeAttr = opts.stroke ? ` stroke="${opts.stroke}" stroke-width="${sw}"` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${r1(w)}" height="${r1(h)}" viewBox="0 0 ${r1(w)} ${r1(h)}">` +
    `<path d="${path}" fill="${opts.fill}"${strokeAttr}/>${finial}</svg>`
  );
}
