// Gambar SVG untuk widget Android (dirender AndroidSVG lewat SvgWidget).
//
// Catatan: SvgWidget merender SVG pada ukuran aslinya lalu ImageView menskalakannya
// dengan mempertahankan rasio. Supaya latar memenuhi widget tanpa sisa, SVG dibuat
// dengan width/height PERSIS sama dengan ukuran widget (dp) dari widgetInfo.
// Motif disusun sebagai elemen eksplisit (bukan <pattern>) agar aman di semua renderer.
// Tidak ada lagi motif berulang penuh: latar memakai satu ornamen di ruang kosong.

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Persegi diputar; `sh` = setengah sisi (dipakai bintang delapan). */
function persegi(cx: number, cy: number, sh: number, rot: number) {
  return [0, 1, 2, 3]
    .map((k) => {
      const a = ((rot + 45 + k * 90) * Math.PI) / 180;
      return `${r1(cx + sh * Math.SQRT2 * Math.cos(a))},${r1(cy + sh * Math.SQRT2 * Math.sin(a))}`;
    })
    .join(" ");
}

/**
 * Ornamen tunggal untuk latar widget, sama dengan komponen Ornamen di aplikasi:
 * - "medalion": satu bintang delapan di sudut kanan atas (sebagian keluar bidang)
 * - "pita": satu baris kawung kecil di tepi bawah, jumlah bulat pas dengan lebar
 */
export function ornamenSvg(
  motif: "medalion" | "pita",
  w: number,
  h: number,
  opts: { color: string; opacity: number; stroke?: number; skala?: number }
) {
  const stroke = opts.stroke ?? 1.6;
  let isi = "";
  if (motif === "medalion") {
    // Dibatasi 100dp supaya tetap jadi aksen di sudut, tidak menutupi isi widget besar
    const u = Math.min(h, w * 0.6, 100) * (opts.skala ?? 1);
    const cx = w - u * 0.27;
    const cy = u * 0.27;
    const sh = u * 0.5;
    isi =
      `<polygon points="${persegi(cx, cy, sh, 0)}"/><polygon points="${persegi(cx, cy, sh, 45)}"/>` +
      `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(sh * 0.71)}"/>` +
      `<polygon points="${persegi(cx, cy, sh * 0.5, 0)}"/><polygon points="${persegi(cx, cy, sh * 0.5, 45)}"/>` +
      `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(sh * 0.19)}"/>`;
  } else {
    const hs = Math.max(14, Math.min(20, h * 0.18));
    const cols = Math.max(1, Math.round(w / hs));
    const c = w / cols;
    const y = h - c / 2;
    const q = c / 4;
    const parts: string[] = [`<line x1="0" y1="${r1(h - c - 1.5)}" x2="${w}" y2="${r1(h - c - 1.5)}" stroke-width="1"/>`];
    for (let i = 0; i < cols; i++) {
      const x = c / 2 + i * c;
      parts.push(
        `<ellipse cx="${r1(x)}" cy="${r1(y - q)}" rx="${r1(c * 0.2)}" ry="${r1(q)}"/>`,
        `<ellipse cx="${r1(x)}" cy="${r1(y + q)}" rx="${r1(c * 0.2)}" ry="${r1(q)}"/>`,
        `<ellipse cx="${r1(x - q)}" cy="${r1(y)}" rx="${r1(q)}" ry="${r1(c * 0.2)}"/>`,
        `<ellipse cx="${r1(x + q)}" cy="${r1(y)}" rx="${r1(q)}" ry="${r1(c * 0.2)}"/>`
      );
    }
    isi = parts.join("");
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<g fill="none" stroke="${opts.color}" stroke-width="${stroke}" stroke-linejoin="round" opacity="${opts.opacity}">${isi}</g></svg>`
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
