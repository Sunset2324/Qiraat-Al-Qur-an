/**
 * Jembatan antara widget murattal dan pemutar global di aplikasi.
 * PlayerContext mendaftarkan kontrolnya di sini selama aplikasi hidup. Handler widget berjalan
 * di runtime JS yang sama bila proses aplikasi masih ada; bila tidak, `current` bernilai null.
 */
export interface MurattalControls {
  hasSession: () => boolean;
  toggle: () => void;
}

export const murattalBridge: { current: MurattalControls | null } = { current: null };
