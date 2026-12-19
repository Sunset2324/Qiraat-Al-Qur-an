/**
 * Ingatan sementara (selama aplikasi hidup) untuk layar Dzikir & Doa.
 *
 * Navigasi aplikasi memakai <Slot>, jadi layar daftar dibongkar saat membuka detail dan
 * dibangun ulang saat kembali. Tanpa ingatan ini, filter, pencarian, dan posisi gulir
 * kembali ke awal, dan daftar dari API dimuat ulang dengan spinner.
 */
export const dzikirListMemory: {
  list: any[] | null;
  filter: string;
  search: string;
  offset: number;
} = { list: null, filter: "all", search: "", offset: 0 };

/** Data kartu yang diketuk, supaya layar detail bisa langsung tampil tanpa menunggu API. */
export const doaPreview = new Map<string, any>();
