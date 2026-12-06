export type QuizTopic = 'periodic' | 'bonding' | 'lab';

export interface LearningObjective {
  code: string;
  title: string;
  topic: string;
  description: string;
  targetSkill: string;
}

export interface QuizQuestion {
  id: string;
  topic: QuizTopic;
  topicLabel: string;
  difficulty: 'Dasar' | 'Menengah' | 'Analitis';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
}

export const LEARNING_OBJECTIVES: LearningObjective[] = [
  {
    code: '01',
    title: 'Memetakan Struktur Atom & Keperiodikan Unsur',
    topic: 'Tabel Periodik & Orbit Elektron',
    description:
      'Siswa mampu membaca informasi nomor atom, massa atom, konfigurasi elektron, serta memvisualisasikan distribusi kulit K–Q dan elektron valensi dalam model 3D.',
    targetSkill: 'Menghubungkan letak golongan/periode dengan sifat fisik dan reaktivitas unsur.',
  },
  {
    code: '02',
    title: 'Menganalisis Pembentukan Ikatan Ionik & Kovalen',
    topic: 'Simulasi Reaksi Atom 3D',
    description:
      'Siswa mampu membedakan mekanisme serah-terima elektron pada ikatan ionik dan pemakaian pasangan elektron bersama pada ikatan kovalen melalui selisih elektronegativitas (ΔEN).',
    targetSkill: 'Memprediksi rumus senyawa dan geometri molekul sederhana dari dua unsur reaktan.',
  },
  {
    code: '03',
    title: 'Mengamati Gejala Reaksi di Laboratorium Virtual',
    topic: 'Praktikum Larutan & Termokimia',
    description:
      'Siswa mampu mengidentifikasi bukti terjadinya reaksi kimia berupa perubahan warna indikator pH, terbentuknya endapan tak larut, pelepasan gas, dan perubahan suhu.',
    targetSkill: 'Menuliskan persamaan reaksi setara dari hasil pengamatan eksperimen.',
  },
  {
    code: '04',
    title: 'Menerapkan Keselamatan & Evaluasi Ilmiah',
    topic: 'Literasi Laboratorium',
    description:
      'Siswa mampu menafsirkan sifat eksotermik/endotermik, memahami risiko reagen reaktif (seperti logam alkali dan asam kuat), serta menguji pemahaman melalui soal analitis.',
    targetSkill: 'Mengambil kesimpulan ilmiah yang akurat berdasarkan data pH, suhu, dan stoikiometri.',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'periodic',
    topicLabel: 'Tabel Periodik & Atom',
    difficulty: 'Dasar',
    question:
      'Atom Natrium (Na) memiliki nomor atom 11. Bagaimana susunan elektron pada kulit K, L, dan M untuk atom Natrium netral?',
    options: ['2, 8, 1', '2, 9', '2, 8, 2', '1, 8, 2'],
    correctIndex: 0,
    hint: 'Kulit K menampung maksimal 2 elektron, dan kulit L menampung maksimal 8 elektron.',
    explanation:
      'Dengan 11 elektron total, 2 elektron mengisi kulit K (n=1), 8 elektron mengisi kulit L (n=2), dan sisa 1 elektron valensi menempati kulit M (n=3), yaitu [Ne] 3s¹.',
  },
  {
    id: 'q2',
    topic: 'periodic',
    topicLabel: 'Tabel Periodik & Atom',
    difficulty: 'Menengah',
    question:
      'Mengapa unsur-unsur Gas Mulia seperti Helium (He), Neon (Ne), dan Argon (Ar) sangat sukar bereaksi pada suhu ruang?',
    options: [
      'Memiliki energi ionisasi sangat rendah sehingga elektronnya mudah lepas',
      'Kulit elektron terluarnya sudah terisi penuh (duplet atau oktet stabil)',
      'Berwujud gas dengan massa atom relatif yang terlalu kecil',
      'Memiliki elektronegativitas tertinggi di seluruh tabel periodik',
    ],
    correctIndex: 1,
    hint: 'Perhatikan jumlah elektron valensi pada golongan 18 di Tabel Periodik.',
    explanation:
      'Helium memiliki 2 elektron (duplet penuh) dan Neon serta Argon memiliki 8 elektron valensi (oktet penuh), sehingga tidak memerlukan pelepasan atau penangkapan elektron untuk stabil.',
  },
  {
    id: 'q3',
    topic: 'periodic',
    topicLabel: 'Tabel Periodik & Atom',
    difficulty: 'Analitis',
    question:
      'Di antara pasangan unsur berikut, manakah yang memiliki titik leleh tertinggi sebagai logam murni sehingga dipakai sebagai filamen lampu pijar?',
    options: [
      'Raksa (Hg, Z = 80)',
      'Natrium (Na, Z = 11)',
      'Wolfram / Tungsten (W, Z = 74)',
      'Galium (Ga, Z = 31)',
    ],
    correctIndex: 2,
    hint: 'Cek tab Sifat Fisik pada logam transisi periode 6 golongan 6.',
    explanation:
      'Wolfram (W) memiliki titik leleh 3.695 K (3.422 °C), tertinggi di antara semua logam murni, berkat ikatan logam yang sangat kuat dari elektron orbital 5d.',
  },
  {
    id: 'q4',
    topic: 'bonding',
    topicLabel: 'Ikatan Kimia 3D',
    difficulty: 'Dasar',
    question:
      'Ketika atom Magnesium (elektron valensi 2) bereaksi dengan atom Oksigen (elektron valensi 6) membentuk MgO, jenis ikatan apakah yang terbentuk?',
    options: [
      'Ikatan kovalen nonpolar karena berbagi 2 elektron',
      'Ikatan ionik melalui transfer 2 elektron dari Mg ke O',
      'Ikatan logam karena terbentuk awan elektron terdelokalisasi',
      'Ikatan hidrogen antarmolekul',
    ],
    correctIndex: 1,
    hint: 'Hitung selisih elektronegativitas antara Mg (1,31) dan O (3,44).',
    explanation:
      'Selisih elektronegativitas ΔEN = 3,44 − 1,31 = 2,13 (> 1,7). Magnesium melepas 2 elektron membentuk kation Mg²⁺ dan Oksigen menangkapnya membentuk anion O²⁻.',
  },
  {
    id: 'q5',
    topic: 'bonding',
    topicLabel: 'Ikatan Kimia 3D',
    difficulty: 'Menengah',
    question:
      'Pada molekul air (H₂O), atom Oksigen membentuk dua ikatan kovalen polar dengan Hidrogen. Berapakah besar sudut ikatan H–O–H akibat tolakan pasangan elektron bebas (PEB)?',
    options: ['180° (Linear)', '120° (Segitiga datar)', '109,5° (Tetrahedral)', '104,5° (Bengkok)'],
    correctIndex: 3,
    hint: 'Dua pasang elektron bebas pada Oksigen menekan kedua ikatan O–H menjadi lebih rapat.',
    explanation:
      'Atom O pada H₂O memiliki 2 pasangan elektron ikatan dan 2 pasangan elektron bebas. Tolakan PEB yang lebih kuat memperkecil sudut tetrahedral 109,5° menjadi sekitar 104,5°.',
  },
  {
    id: 'q6',
    topic: 'bonding',
    topicLabel: 'Ikatan Kimia 3D',
    difficulty: 'Analitis',
    question:
      'Atom Karbon (C) memiliki 4 elektron valensi dan Hidrogen (H) memiliki 1 elektron valensi. Rumus molekul dan jenis ikatan yang terbentuk antara C dan H adalah...',
    options: [
      'CH₂ dengan ikatan ionik',
      'CH₄ dengan ikatan kovalen nonpolar',
      'C₂H dengan ikatan logam',
      'CH₄ dengan ikatan ionik',
    ],
    correctIndex: 1,
    hint: 'Selisih elektronegativitas C (2,55) dan H (2,20) hanya 0,35.',
    explanation:
      'Karbon membutuhkan 4 elektron untuk mencapai oktet, sehingga berikatan dengan 4 atom H membentuk CH₄ (metana). Karena ΔEN = 0,35 (< 0,45), ikatannya bersifat kovalen nonpolar.',
  },
  {
    id: 'q7',
    topic: 'lab',
    topicLabel: 'Praktikum Laboratorium',
    difficulty: 'Dasar',
    question:
      'Jika larutan jernih Kalium Iodida (KI) dicampurkan dengan larutan Timbal(II) Nitrat Pb(NO₃)₂ di dalam gelas kimia, fenomena apakah yang diamati?',
    options: [
      'Larutan berubah biru tua tanpa endapan',
      'Terbentuk endapan kristal kuning cerah PbI₂ ("hujan emas")',
      'Terjadi penurunan suhu drastis disertai gas hidrogen',
      'Larutan mendidih dan menghasilkan bau cuka',
    ],
    correctIndex: 1,
    hint: 'Coba muat eksperimen "Hujan Emas" di menu Laboratorium untuk melihatnya secara 3D.',
    explanation:
      'Reaksi metatesis 2KI(aq) + Pb(NO₃)₂(aq) → PbI₂(s)↓ + 2KNO₃(aq) menghasilkan endapan Timbal(II) Iodida (PbI₂) berwarna kuning cerah yang tidak larut dalam air dingin.',
  },
  {
    id: 'q8',
    topic: 'lab',
    topicLabel: 'Praktikum Laboratorium',
    difficulty: 'Menengah',
    question:
      'Saat sepotong kecil logam Natrium (Na) dimasukkan ke dalam akuades yang telah ditetesi indikator fenolftalein, larutan berubah menjadi merah muda-magenta dan suhu naik tajam. Mengapa demikian?',
    options: [
      'Natrium larut secara endotermik membentuk asam klorida',
      'Terbentuk basa kuat NaOH dan dilepaskan kalor serta gas H₂',
      'Fenolftalein bereaksi langsung dengan gas oksigen di udara',
      'Air mengalami pembekuan parsial di sekitar logam natrium',
    ],
    correctIndex: 1,
    hint: 'Indikator fenolftalein berubah magenta pada pH basa (> 8,2).',
    explanation:
      'Persamaan reaksinya adalah 2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)↑ + Kalor. Basa kuat NaOH menaikkan pH ke ~13,4 (membuat fenolftalein berwarna magenta) dan melepas energi panas.',
  },
  {
    id: 'q9',
    topic: 'lab',
    topicLabel: 'Praktikum Laboratorium',
    difficulty: 'Menengah',
    question:
      'Pada reaksi antara serbuk Besi (Fe) dan larutan Tembaga(II) Sulfat (CuSO₄), warna biru larutan berangsur memudar menjadi hijau pucat dan muncul endapan kemerahan. Logam apa yang mengendap?',
    options: [
      'Logam Besi (Fe) murni',
      'Logam Tembaga (Cu) hasil reduksi ion Cu²⁺',
      'Garam Natrium Sulfat',
      'Perak Klorida (AgCl)',
    ],
    correctIndex: 1,
    hint: 'Besi lebih mudah teroksidasi dibandingkan tembaga dalam deret volta.',
    explanation:
      'Dalam reaksi pergeseran tunggal Fe(s) + CuSO₄(aq) → FeSO₄(aq) + Cu(s)↓, besi mereduksi ion Cu²⁺ menjadi endapan logam tembaga merah kecokelatan sementara ion Fe²⁺ memberi warna hijau pucat.',
  },
  {
    id: 'q10',
    topic: 'lab',
    topicLabel: 'Praktikum Laboratorium',
    difficulty: 'Analitis',
    question:
      'Seorang siswa mencampurkan serbuk soda kue (NaHCO₃) ke dalam larutan asam asetat (CH₃COOH). Selain gelembung gas CO₂ yang deras, termometer menunjukkan penurunan suhu ~5 °C. Kesimpulan yang tepat adalah...',
    options: [
      'Reaksi berlangsung secara eksotermik karena menghasilkan gas',
      'Reaksi berlangsung secara endotermik karena menyerap kalor dari larutan',
      'Tidak terjadi reaksi kimia melainkan pelarutan fisik biasa',
      'Soda kue bertindak sebagai katalis penguapan asam asetat',
    ],
    correctIndex: 1,
    hint: 'Penurunan suhu larutan menandakan kalor berpindah dari lingkungan ke sistem reaksi.',
    explanation:
      'Reaksi asam-bikarbonat menyerap energi termal dari air di sekitarnya untuk memutus ikatan dan membentuk gas CO₂(g), sehingga suhu campuran turun (reaksi endotermik).',
  },
];
