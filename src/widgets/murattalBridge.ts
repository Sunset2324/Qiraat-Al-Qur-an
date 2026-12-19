/**
 * Jembatan antara widget murattal dan pemutar global di aplikasi.
 * PlayerContext mendaftarkan kontrolnya di sini selama aplikasi hidup. Handler widget berjalan
 * di runtime JS yang sama bila proses aplikasi masih ada; bila tidak, `current` bernilai null.
 */
export interface MurattalControls {
  hasSession: () => boolean;
  toggle: () => void;
  /** Putar surah lain dengan qari yang sama (dipakai tombol sebelumnya/selanjutnya di widget) */
  playSurah: (n: number) => Promise<boolean>;
}

export const murattalBridge: { current: MurattalControls | null } = { current: null };
