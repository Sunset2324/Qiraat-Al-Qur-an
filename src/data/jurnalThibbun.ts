// Basis data rujukan ilmiah untuk fitur Thibbun Nabawi (offline, DRAFT).
//
// Status: DRAFT. Semua entri dikumpulkan dari hasil pencarian PubMed / PMC /
// Cochrane / The Lancet / WHO (abstrak/cuplikan), BELUM dibaca full-text.
// `temuan` kosong = kesimpulan belum diringkas; `tahun` kosong = belum diverifikasi.
// Ringkasan ditulis dengan kata-kata sendiri; jangan menyalin abstrak ke sini.
//
// Pemetaan tema -> topik dilakukan per ID tema (lihat `tema` di tiap topik),
// bukan pencocokan kata kunci, agar tidak ada jurnal yang menempel ke tema yang
// tidak relevan. ID tema mengikuti src/data/thibbunNabawi.ts (`${kategori}-${no}`).
// Validasi: `node scripts/cek-jurnal-thibbun.mjs`.

export type TingkatBukti = "kuat" | "sedang" | "terbatas" | "praklinis" | "peringatan";

export type JenisStudi =
  | "SR/MA"
  | "SR"
  | "MA"
  | "Umbrella review"
  | "RCT"
  | "Kohort"
  | "Observasional"
  | "Eksperimen kecil"
  | "Review"
  | "Pra-klinis"
  | "Analisis"
  | "Laporan kasus"
  | "Panduan resmi"
  | "Opini regulator";

export interface Jurnal {
  judul: string;
  url: string; // tautan lengkap (DOI / PubMed / PMC / penerbit)
  jenis: JenisStudi;
  jurnal?: string;
  tahun?: number;
  temuan?: string;
}

export interface TopikJurnal {
  id: string;
  nama: string;
  tingkat: TingkatBukti;
  /** Catatan penyajian, mis. batasan klaim. Ditampilkan di atas daftar jurnal. */
  catatan?: string;
  /** ID tema (thibbunNabawi.ts) yang memakai topik ini. */
  tema: string[];
  jurnal: Jurnal[];
}

const PM = (id: string) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
const PMC = (id: string) => `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`;
const DOI = (doi: string) => `https://doi.org/${doi}`;

export const TOPIK_JURNAL: TopikJurnal[] = [
  {
    id: "madu",
    nama: "Madu",
    tingkat: "sedang",
    catatan: "Madu tidak boleh diberikan kepada bayi di bawah 1 tahun (risiko botulisme).",
    tema: ["RAGAWI-134", "RAGAWI-156"],
    jurnal: [
      { judul: "Honey as a topical treatment for wounds", jurnal: "Cochrane Database of Systematic Reviews", tahun: 2015, jenis: "SR", url: DOI("10.1002/14651858.CD005083.pub4") },
      { judul: "Honey for acute cough in children", jurnal: "Cochrane Database of Systematic Reviews", tahun: 2014, jenis: "SR", url: DOI("10.1002/14651858.CD007094.pub4") },
      { judul: "Honey dressings for chronic wounds: updated systematic review and meta-analysis", jenis: "SR/MA", url: PMC("PMC11314015") },
      { judul: "Honey versus povidone iodine for wound healing", jurnal: "Journal of Wound Care", tahun: 2021, jenis: "SR/MA", url: PM("33856925") },
      { judul: "Honey versus pharmacological treatment for acute pediatric cough", jenis: "SR/MA", url: PMC("PMC13529870") },
      { judul: "Systematic review of the use of honey as a wound dressing", tahun: 2001, jenis: "SR", url: PMC("PMC32305") },
      { judul: "Comprehensive review of honey on human health", jenis: "Review", url: PMC("PMC10346535") },
    ],
  },
  {
    id: "kurma",
    nama: "Kurma / ajwa",
    tingkat: "terbatas",
    catatan: "Bukti klinis masih sedikit; manfaat yang aman disebut adalah nilai gizinya.",
    tema: ["RAGAWI-45", "RAGAWI-120"],
    jurnal: [
      { judul: "Ajwa date pits powder in patients with hyperlipidemia", jenis: "RCT", url: PMC("PMC10274311") },
      { judul: "Dates and childbirth/pregnancy outcomes", jenis: "Review", url: PMC("PMC11614017") },
      { judul: "Therapeutic effects of date fruits", jenis: "Review", temuan: "Sebagian besar data pra-klinis.", url: PMC("PMC3992385") },
      { judul: "Date fruit as a superfood", jenis: "Review", temuan: "Kandungan gizi dan senyawa aktif.", url: PMC("PMC12415069") },
      { judul: "Date palm natural products", jenis: "Review", url: PMC("PMC5440559") },
    ],
  },
  {
    id: "zaitun",
    nama: "Minyak zaitun",
    tingkat: "sedang",
    tema: ["RAGAWI-47", "RAGAWI-104", "RAGAWI-176"],
    jurnal: [
      { judul: "Olive oil consumption and cardiovascular disease and mortality: meta-analysis of prospective cohorts", jenis: "MA", temuan: "Risiko penyakit kardiovaskular RR 0,85; kematian semua sebab RR 0,83.", url: PMC("PMC9623257") },
      { judul: "Olive oil intake and health outcomes: dose-response systematic review and meta-analysis", tahun: 2024, jenis: "SR/MA", url: PM("38568797") },
      { judul: "Monounsaturated fatty acids, olive oil and health status (Schwingshackl)", jenis: "MA", url: PM("25274026") },
      { judul: "Olive oil and health: umbrella review", jenis: "Umbrella review", url: PMC("PMC12547079") },
      { judul: "PREDIMED: Mediterranean diet supplemented with extra-virgin olive oil", jenis: "RCT", url: PMC("PMC4030221") },
      { judul: "Olive oil consumption and mortality in US adults", jenis: "Kohort", url: PM("35027106") },
    ],
  },
  {
    id: "zamzam",
    nama: "Air Zamzam",
    tingkat: "praklinis",
    catatan: "Belum ada uji klinis besar. Klaim yang aman: komposisi mineral dan kelayakan sebagai air minum.",
    tema: ["RAGAWI-44", "RAGAWI-163", "RAGAWI-174"],
    jurnal: [
      { judul: "Chemical composition of Zamzam water compared with international standards", jurnal: "Heliyon", tahun: 2021, jenis: "Analisis", temuan: "Komposisi mineral dibandingkan standar air minum.", url: PM("33532650") },
      { judul: "Acute effects of Zamzam water on blood pressure and heart rate variability", jenis: "Eksperimen kecil", url: PMC("PMC7260911") },
      { judul: "Physical characterization of Zamzam water and wound healing in rats", jenis: "Pra-klinis", url: PM("35976285") },
      { judul: "Zamzam water and liver/kidney parameters in rats", jenis: "Pra-klinis", url: PMC("PMC7873737") },
      { judul: "Zamzam water and methemoglobin in rat pups", jenis: "Pra-klinis", url: PMC("PMC6335836") },
    ],
  },
  {
    id: "bekam",
    nama: "Bekam basah (hijamah)",
    tingkat: "terbatas",
    catatan: "Sebagian besar uji berkualitas rendah. Bekam bukan pengganti pengobatan dokter.",
    tema: ["RAGAWI-130"],
    jurnal: [
      { judul: "Wet cupping for migraine: systematic review and meta-analysis", tahun: 2024, jenis: "SR/MA", temuan: "RR 1,83; manfaat terlihat hanya pada bekam basah.", url: PMC("PMC11439517") },
      { judul: "Cupping therapy for hypertension: systematic review and meta-analysis", tahun: 2018, jenis: "SR/MA", temuan: "7 RCT, sebagian besar berkualitas rendah.", url: PM("30183389") },
      { judul: "Cupping for chronic musculoskeletal pain", jenis: "SR/MA", url: PMC("PMC12121573") },
      { judul: "Cupping for post-stroke spasticity", jenis: "SR/MA", url: PMC("PMC10565697") },
      { judul: "Cupping for neurodermatitis", jenis: "SR/MA", temuan: "Tingkat bukti rendah.", url: PM("39748922") },
      { judul: "Cupping for herpes zoster", jenis: "SR", url: PMC("PMC3151529") },
    ],
  },
  {
    id: "talbinah",
    nama: "Talbinah (bubur jelai)",
    tingkat: "sedang",
    catatan: "Pemetaan tema ini ke talbinah adalah interpretasi dari judul tema; mohon dicek ke buku sumber.",
    tema: ["RAGAWI-127"],
    jurnal: [
      { judul: "Effect of Talbinah food consumption on depressive symptoms among elderly individuals in long term care facilities", jurnal: "Clinical Interventions in Aging", tahun: 2013, jenis: "RCT", temuan: "Skor depresi, stres dan gangguan mood turun pada lansia panti (3 minggu, crossover).", url: PMC("PMC3593710") },
      { judul: "Talbinah (barley porridge): antidepressant-like action in experimentally depressed rats", jenis: "Pra-klinis", url: PM("35048996") },
      { judul: "β-glucan from barley and its lipid-lowering capacity: a meta-analysis of randomized controlled trials", jurnal: "European Journal of Clinical Nutrition", tahun: 2010, jenis: "MA", temuan: "Kolesterol total dan LDL turun sekitar 0,3 mmol/L.", url: PM("20924392") },
      { judul: "The effects of barley-derived soluble fiber on serum lipids", jenis: "MA", temuan: "Kolesterol total, LDL dan trigliserida turun; HDL tidak berubah.", url: PMC("PMC2653960") },
      { judul: "EFSA scientific opinion: barley beta-glucans and lowering of blood cholesterol", jurnal: "EFSA Journal", jenis: "Opini regulator", temuan: "Hubungan sebab-akibat dengan penurunan LDL diakui (≥3 g β-glucan/hari).", url: PMC("PMC13093201") },
    ],
  },
  {
    id: "labu",
    nama: "Labu",
    tingkat: "terbatas",
    catatan: "Sajikan sebagai makanan kesukaan Nabi ﷺ dan nilai gizinya, bukan klaim terapi.",
    tema: ["RAGAWI-142"],
    jurnal: [
      { judul: "Pumpkin seed versus placebo and alpha-blockers for benign prostatic hyperplasia", tahun: 2026, jenis: "SR/MA", temuan: "Manfaat kecil dan sub-klinis dibanding plasebo; tingkat kepastian rendah.", url: PMC("PMC13754250") },
      { judul: "Bioactive compounds from Cucurbita spp. and their processing by-products: a critical review", tahun: 2026, jenis: "Review", temuan: "Bukti manfaat kesehatan sebagian besar masih pra-klinis.", url: PMC("PMC13707147") },
      { judul: "Nutritional value, phytochemical potential, and therapeutic benefits of pumpkin", tahun: 2022, jenis: "Review", url: PMC("PMC9182978") },
    ],
  },
  {
    id: "susu-kambing",
    nama: "Susu kambing",
    tingkat: "terbatas",
    catatan: "Susu kambing murni tidak cocok untuk bayi.",
    tema: ["RAGAWI-140", "RAGAWI-143"],
    jurnal: [
      { judul: "Cow's milk and goat's milk", tahun: 2013, jenis: "Review", temuan: "Tidak cocok untuk bayi tanpa modifikasi; tidak jelas lebih unggul atau kurang alergenik dari susu sapi.", url: PM("24029787") },
      { judul: "Goat milk-based infant formula: composition, digestion, microbiota, and growth evidence", tahun: 2026, jenis: "Review", temuan: "Formula terfortifikasi memadai, tanpa keunggulan klinis yang terbukti.", url: PMC("PMC13850260") },
      { judul: "Comparative nutrient profiling of retail goat and cow milk", tahun: 2019, jenis: "Analisis", url: PMC("PMC6835441") },
      { judul: "Exploring the health benefits and functional properties of goat milk proteins", jenis: "Review", url: PMC("PMC10563692") },
    ],
  },
  {
    id: "bidara",
    nama: "Daun bidara",
    tingkat: "praklinis",
    catatan: "Keamanan dan efikasi pada manusia belum diuji secara memadai.",
    tema: ["RAGAWI-173"],
    jurnal: [
      { judul: "Ethnopharmacology, biological evaluation, and chemical composition of Ziziphus spina-christi", tahun: 2022, jenis: "Review", temuan: "Aktivitas antioksidan dan antimikroba pada uji laboratorium; uji klinis masih diperlukan.", url: PMC("PMC9168210") },
      { judul: "Antidiabetic activity and toxicity of Zizyphus spina-christi leaves", tahun: 2005, jenis: "Pra-klinis", url: PM("16009520") },
      { judul: "Ziziphus spina-christi extract for erlotinib-associated rash", jenis: "Laporan kasus", url: PMC("PMC6940472") },
    ],
  },
  {
    id: "puasa",
    nama: "Puasa Ramadan",
    tingkat: "sedang",
    catatan: "Efeknya kecil dan sebagian berat badan kembali setelah Ramadan.",
    tema: ["RUHANI-16", "HIKMAH-64"],
    jurnal: [
      { judul: "Umbrella review and meta-analysis of the impact of Ramadan fasting on metabolic syndrome components", tahun: 2024, jenis: "Umbrella review", temuan: "Lingkar pinggang, berat badan dan profil lipid membaik (efek kecil).", url: PM("38335125") },
      { judul: "Islamic fasting and weight loss: a systematic review and meta-analysis", jenis: "SR/MA", temuan: "Berat turun 1,24 kg; sebagian besar kembali beberapa minggu setelah Ramadan.", url: PMC("PMC10282472") },
      { judul: "Effect of Ramadan fasting on weight and body composition in healthy non-athlete adults", jenis: "SR/MA", url: PMC("PMC6412279") },
      { judul: "Ramadan fasting in metabolic dysfunction-associated fatty liver disease", jenis: "SR/MA", temuan: "Berat turun 1,67 kg pada pasien perlemakan hati.", url: PMC("PMC12375926") },
    ],
  },
  {
    id: "tidur-kanan",
    nama: "Tidur miring ke kanan",
    tingkat: "terbatas",
    catatan: "Sajikan sebagai sunnah, tanpa klaim medis. Pada penderita refluks (GERD), penelitian justru menunjukkan tidur miring ke kiri lebih baik.",
    tema: ["ALANABI-15", "ALANABI-24", "ALANABI-60"],
    jurnal: [
      { judul: "Relationship between gastroesophageal reflux disease and objective sleep quality", tahun: 2022, jenis: "Observasional", temuan: "Pada penderita GERD, tidur sisi kanan memperburuk kualitas tidur; sisi kiri lebih baik.", url: PMC("PMC9713921") },
      { judul: "Clinical effectiveness of interventions for nocturnal gastroesophageal reflux", jenis: "SR", temuan: "Posisi miring kiri: paparan asam lambung lebih singkat.", url: PMC("PMC10078437") },
    ],
  },
  {
    id: "makan-perlahan",
    nama: "Tidak makan tergesa-gesa",
    tingkat: "terbatas",
    catatan: "Studi observasional: menunjukkan asosiasi, bukan sebab-akibat.",
    tema: ["ALANABI-91"],
    jurnal: [
      { judul: "Association between eating rate and obesity: a systematic review and meta-analysis", jurnal: "International Journal of Obesity", tahun: 2015, jenis: "SR/MA", temuan: "Orang yang makan cepat memiliki IMT 1,78 kg/m² lebih tinggi.", url: PM("26100137") },
      { judul: "Association between eating speed and metabolic syndrome", tahun: 2021, jenis: "SR/MA", temuan: "Makan cepat berkaitan dengan risiko sindrom metabolik (OR 1,54).", url: PMC("PMC8564065") },
    ],
  },
  {
    id: "shalat",
    nama: "Shalat & sujud",
    tingkat: "terbatas",
    tema: ["HIKMAH-1", "HIKMAH-40", "HIKMAH-45", "HIKMAH-80"],
    jurnal: [
      { judul: "A review of the literature on the health benefits of Salat (Islamic prayer)", tahun: 2020, jenis: "Review", temuan: "Efek psikologis, neurologis, kardiovaskular dan muskuloskeletal yang dilaporkan.", url: PM("33510116") },
      { judul: "Effect of Muslim prayer (Salat) on α electroencephalography and autonomic nervous system activity", tahun: 2014, jenis: "Eksperimen kecil", temuan: "Aktivitas parasimpatis naik selama shalat (30 pria).", url: PMC("PMC4086364") },
      { judul: "Physical activity associated with prayer regimes improves standing dynamic balance", tahun: 2013, jenis: "Observasional", temuan: "Keseimbangan lebih baik pada yang rutin shalat (60 pria).", url: PMC("PMC3885840") },
      { judul: "Morphological, cardiovascular and neuromuscular profiles among sedentary men performing Islamic prayer", tahun: 2024, jenis: "Eksperimen kecil", temuan: "Tekanan darah diastolik turun (n=20).", url: PMC("PMC11029324") },
    ],
  },
  {
    id: "khitan",
    nama: "Khitan",
    tingkat: "kuat",
    catatan: "Perlindungan bersifat parsial, bukan pengganti cara pencegahan lain.",
    tema: ["RAGAWI-86"],
    jurnal: [
      { judul: "Male circumcision for prevention of heterosexual acquisition of HIV in men", jurnal: "Cochrane Database of Systematic Reviews", tahun: 2009, jenis: "SR", temuan: "Tiga RCT besar: bukti kuat khitan mencegah penularan HIV heteroseksual pada pria.", url: DOI("10.1002/14651858.CD003362.pub2") },
      { judul: "Male circumcision, HIV and sexually transmitted infections: a review", jenis: "Review", temuan: "Risiko HIV turun sekitar 60%; juga perlindungan terhadap ulkus genital, HSV-2 dan HPV.", url: PMC("PMC3836228") },
    ],
  },
  {
    id: "menyusui",
    nama: "Menyusui",
    tingkat: "kuat",
    tema: ["RAGAWI-93"],
    jurnal: [
      { judul: "Breastfeeding in the 21st century: epidemiology, mechanisms, and lifelong effect", jurnal: "The Lancet", tahun: 2016, jenis: "SR/MA", temuan: "Infeksi lebih sedikit, IQ lebih tinggi, kemungkinan perlindungan terhadap kegemukan dan diabetes.", url: "https://www.thelancet.com/series-do/breastfeeding" },
    ],
  },
  {
    id: "quran-dzikir",
    nama: "Al-Qur'an & dzikir",
    tingkat: "terbatas",
    catatan: "Banyak studi kecil; masih dibutuhkan RCT yang kuat secara metodologi.",
    tema: ["RUHANI-17", "RUHANI-56", "RUHANI-117", "RUHANI-189", "RUHANI-212"],
    jurnal: [
      { judul: "The effect of listening to Holy Quran recitation on anxiety: a systematic review", tahun: 2018, jenis: "SR", temuan: "28 studi; kecemasan cenderung turun.", url: PMC("PMC6178573") },
      { judul: "The impact of listening to, reciting, or memorizing the Quran on physical and mental health of Muslims", tahun: 2022, jenis: "SR", temuan: "Kualitas hidup lebih baik, cemas dan stres lebih rendah.", url: PMC("PMC9470760") },
      { judul: "The effect of Holy Quran recitation and listening on anxiety, stress, and depression: a scoping review", tahun: 2023, jenis: "Review", url: PM("38078304") },
      { judul: "Interventions using the Qur'an to promote mental health: a systematic scoping review", tahun: 2023, jenis: "Review", url: PM("37408452") },
    ],
  },
  {
    id: "marah",
    nama: "Menahan marah",
    tingkat: "sedang",
    tema: ["RUHANI-43", "RUHANI-191", "ALANABI-33"],
    jurnal: [
      { judul: "Outbursts of anger as a trigger of acute cardiovascular events: a systematic review and meta-analysis", jurnal: "European Heart Journal", tahun: 2014, jenis: "SR/MA", temuan: "Risiko serangan jantung 4,74× lebih tinggi dalam 2 jam setelah ledakan marah.", url: PMC("PMC4043318") },
    ],
  },
  {
    id: "syukur",
    nama: "Bersyukur",
    tingkat: "sedang",
    tema: ["RUHANI-42", "RUHANI-100", "RUHANI-169"],
    jurnal: [
      { judul: "The effects of gratitude interventions: a systematic review and meta-analysis", tahun: 2023, jenis: "SR/MA", temuan: "64 RCT: kesehatan mental lebih baik, gejala cemas dan depresi berkurang.", url: PM("37585888") },
      { judul: "A meta-analysis of the effectiveness of gratitude interventions on well-being across cultures", tahun: 2025, jenis: "MA", temuan: "Kenaikan kesejahteraan kecil dan bervariasi antarnegara.", url: PMC("PMC12280877") },
    ],
  },
  {
    id: "wabah",
    nama: "Wabah & karantina",
    tingkat: "sedang",
    tema: ["RUHANI-37", "ALANABI-7"],
    jurnal: [
      { judul: "Quarantine alone or in combination with other public health measures to control COVID-19: a rapid review", jurnal: "Cochrane Database of Systematic Reviews", tahun: 2020, jenis: "SR", temuan: "Karantina mengurangi kasus dan kematian; lebih efektif bila dimulai dini dan dikombinasikan.", url: DOI("10.1002/14651858.CD013574.pub2") },
    ],
  },
  {
    id: "urine-unta",
    nama: "Peringatan: air kencing unta",
    tingkat: "peringatan",
    catatan: "WHO menganjurkan tidak meminum urine unta atau susu unta mentah karena risiko infeksi MERS-CoV. Jangan dipraktikkan.",
    tema: ["RAGAWI-71"],
    jurnal: [
      { judul: "Middle East respiratory syndrome coronavirus (MERS-CoV): fact sheet", jurnal: "World Health Organization", tahun: 2025, jenis: "Panduan resmi", temuan: "Hindari minum susu unta mentah atau urine unta.", url: "https://www.who.int/news-room/fact-sheets/detail/middle-east-respiratory-syndrome-coronavirus-(mers-cov)" },
    ],
  },
  {
    id: "lalat",
    nama: "Peringatan: lalat dan kebersihan makanan",
    tingkat: "peringatan",
    catatan: "Lalat terbukti membawa bakteri patogen. Makanan atau minuman yang dihinggapi lalat sebaiknya tidak dikonsumsi bila ragu.",
    tema: ["RAGAWI-102"],
    jurnal: [
      { judul: "Carriage by the housefly of multiple-antibiotic-resistant bacteria potentially pathogenic to humans", jurnal: "Annals of Tropical Medicine & Parasitology", tahun: 2005, jenis: "Observasional", temuan: "Lalat membawa bakteri patogen yang kebal antibiotik.", url: PM("16297293") },
      { judul: "The right-wing of fly (Musca domestica) as a neutralization of drinks contaminated by microbe", jurnal: "Journal of Nutritional Science and Vitaminology", tahun: 2020, jenis: "Eksperimen kecil", temuan: "Studi kecil pendukung hadis; kualitas bukti rendah.", url: PM("33612611") },
    ],
  },
];

const BY_TEMA = new Map<string, TopikJurnal[]>();
TOPIK_JURNAL.forEach((topik) =>
  topik.tema.forEach((id) => BY_TEMA.set(id, [...(BY_TEMA.get(id) ?? []), topik]))
);

/** Topik jurnal untuk satu tema; array kosong bila belum ada rujukan. */
export const getJurnalUntukTema = (temaId: string): TopikJurnal[] => BY_TEMA.get(temaId) ?? [];

/** Domain singkat untuk ditampilkan di bawah judul (mis. "pubmed.ncbi.nlm.nih.gov" -> "PubMed"). */
export const labelSumber = (url: string): string => {
  const host = url.replace(/^https?:\/\//, "").split("/")[0];
  if (host.includes("pmc.ncbi")) return "PMC";
  if (host.includes("pubmed")) return "PubMed";
  if (host.includes("who.int")) return "WHO";
  if (host.includes("doi.org")) return "DOI";
  return host.replace(/^www\./, "");
};
