import { ChemicalElement, ElementCategory, ElementPhase } from '../types/chemistry';

export const CATEGORY_META: Record<
  ElementCategory,
  { label: string; shortLabel: string; bg: string; border: string; text: string; hex: string }
> = {
  'alkali-metal': {
    label: 'Logam Alkali',
    shortLabel: 'Alkali',
    bg: 'bg-rose-50 hover:bg-rose-100',
    border: 'border-rose-300',
    text: 'text-rose-900',
    hex: '#e11d48',
  },
  'alkaline-earth': {
    label: 'Logam Alkali Tanah',
    shortLabel: 'Alkali Tanah',
    bg: 'bg-amber-50 hover:bg-amber-100',
    border: 'border-amber-300',
    text: 'text-amber-900',
    hex: '#d97706',
  },
  'transition-metal': {
    label: 'Logam Transisi',
    shortLabel: 'Transisi',
    bg: 'bg-sky-50 hover:bg-sky-100',
    border: 'border-sky-300',
    text: 'text-sky-900',
    hex: '#0284c7',
  },
  'post-transition': {
    label: 'Logam Pascatransisi',
    shortLabel: 'Pascatransisi',
    bg: 'bg-teal-50 hover:bg-teal-100',
    border: 'border-teal-300',
    text: 'text-teal-900',
    hex: '#0d9488',
  },
  metalloid: {
    label: 'Metaloid',
    shortLabel: 'Metaloid',
    bg: 'bg-emerald-50 hover:bg-emerald-100',
    border: 'border-emerald-300',
    text: 'text-emerald-900',
    hex: '#059669',
  },
  'reactive-nonmetal': {
    label: 'Nonlogam Reaktif',
    shortLabel: 'Nonlogam',
    bg: 'bg-indigo-50 hover:bg-indigo-100',
    border: 'border-indigo-300',
    text: 'text-indigo-900',
    hex: '#4f46e5',
  },
  halogen: {
    label: 'Halogen',
    shortLabel: 'Halogen',
    bg: 'bg-cyan-50 hover:bg-cyan-100',
    border: 'border-cyan-300',
    text: 'text-cyan-900',
    hex: '#0891b2',
  },
  'noble-gas': {
    label: 'Gas Mulia',
    shortLabel: 'Gas Mulia',
    bg: 'bg-violet-50 hover:bg-violet-100',
    border: 'border-violet-300',
    text: 'text-violet-900',
    hex: '#7c3aed',
  },
  lanthanide: {
    label: 'Lantanida',
    shortLabel: 'Lantanida',
    bg: 'bg-orange-50 hover:bg-orange-100',
    border: 'border-orange-300',
    text: 'text-orange-900',
    hex: '#ea580c',
  },
  actinide: {
    label: 'Aktinida',
    shortLabel: 'Aktinida',
    bg: 'bg-fuchsia-50 hover:bg-fuchsia-100',
    border: 'border-fuchsia-300',
    text: 'text-fuchsia-900',
    hex: '#c026d3',
  },
};

type RawElementTuple = [
  number, // 0: atomicNumber
  string, // 1: symbol
  string, // 2: name (Indonesian)
  string, // 3: latinName
  number, // 4: atomicMass
  ElementCategory, // 5: category
  number, // 6: period
  number, // 7: group (1-18, 3 for La/Ac series)
  number, // 8: gridRow
  number, // 9: gridCol
  ElementPhase, // 10: phase
  number | null, // 11: meltingPointK
  number | null, // 12: boilingPointK
  number | null, // 13: density
  number | null, // 14: atomicRadiusPm
  number[], // 15: shells
  string, // 16: electronConfiguration
  number | null, // 17: electronegativity
  number | null, // 18: ionizationEnergyKjMol
  string, // 19: oxidationStates
  string, // 20: appearance
  string, // 21: reactivityDesc
  string, // 22: uses
  string // 23: cpkColor
];

const RAW_ELEMENTS: RawElementTuple[] = [
  [1,'H','Hidrogen','Hydrogenium',1.008,'reactive-nonmetal',1,1,1,1,'Gas',14.01,20.28,0.0899,53,[1],'1s¹',2.20,1312,'-1, +1','Gas tak berwarna, tak berbau','Sangat mudah terbakar dengan oksigen membentuk air; reduktor kuat pada suhu tinggi.','Sintesis amonia, hidrogenasi minyak, sel bahan bakar (fuel cell).','#e2e8f0'],
  [2,'He','Helium','Helium',4.0026,'noble-gas',1,18,1,18,'Gas',0.95,4.22,0.1786,31,[2],'1s²',null,2372,'0','Gas monoatomik tak berwarna','Inert secara kimia karena kulit 1s terisi penuh (duplet stabil).','Pendingin magnet MRI superkonduktor, pengisi balon atmosfer, gas pelindung las.','#bae6fd'],
  [3,'Li','Litium','Lithium',6.94,'alkali-metal',2,1,2,1,'Padat',453.65,1603,0.534,167,[2,1],'[He] 2s¹',0.98,520,'+1','Logam lunak putih keperakan','Bereaksi cepat dengan air menghasilkan gas H₂ dan larutan basa LiOH.','Baterai ion-litium, paduan logam ringan dirgantara, pelumas suhu tinggi.','#f43f5e'],
  [4,'Be','Berilium','Beryllium',9.0122,'alkaline-earth',2,2,2,2,'Padat',1560,2742,1.85,112,[2,2],'[He] 2s²',1.57,899,'+2','Logam abu-abu baja, keras dan ringan','Membentuk lapisan oksida pelindung tipis di udara; larut dalam asam kuat.','Jendela sinar-X, pegas presisi, moderator neutron reaktor nuklir.','#84cc16'],
  [5,'B','Boron','Boron',10.81,'metalloid',2,13,2,13,'Padat',2349,4200,2.34,87,[2,3],'[He] 2s² 2p¹',2.04,801,'+3','Padatan hitam kecokelatan mengkilap','Cenderung membentuk ikatan kovalen kompleks (borana) daripada ion B³⁺.','Kaca borosilikat tahan panas (Pyrex), serat kaca, semikonduktor dopan-p.','#fb923c'],
  [6,'C','Karbon','Carbonium',12.011,'reactive-nonmetal',2,14,2,14,'Padat',3823,4300,2.267,67,[2,4],'[He] 2s² 2p²',2.55,1086,'-4 to +4','Grafit hitam / intan bening','Mampu membentuk empat ikatan kovalen stabil dan rantai panjang (katenasi).','Rangka dasar senyawa organik, baja, serat karbon, elektroda baterai.','#475569'],
  [7,'N','Nitrogen','Nitrogenium',14.007,'reactive-nonmetal',2,15,2,15,'Gas',63.15,77.36,1.251,56,[2,5],'[He] 2s² 2p³',3.04,1402,'-3 to +5','Gas diatomik tak berwarna','Sangat stabil pada suhu ruang karena ikatan rangkap tiga N≡N yang kuat.','Pupuk urea/amonia, atmosfer pelindung industri, nitrogen cair kriogenik.','#3b82f6'],
  [8,'O','Oksigen','Oxygenium',15.999,'reactive-nonmetal',2,16,2,16,'Gas',54.36,90.20,1.429,48,[2,6],'[He] 2s² 2p⁴',3.44,1314,'-2, -1','Gas tak berwarna, cairan biru pucat','Oksidator kuat kedua setelah fluorin; mendukung pembakaran dan respirasi.','Respirasi medis, produksi baja, oksidator roket, pengolahan air.','#ef4444'],
  [9,'F','Fluorin','Fluorum',18.998,'halogen',2,17,2,17,'Gas',53.53,85.03,1.696,42,[2,7],'[He] 2s² 2p⁵',3.98,1681,'-1','Gas kuning pucat sangat korosif','Unsur paling elektronegatif; bereaksi hebat hampir dengan semua unsur lain.','Pasta gigi (fluorida), PTFE/Teflon, pengayaan uranium, pendingin industri.','#22c55e'],
  [10,'Ne','Neon','Neon',20.180,'noble-gas',2,18,2,18,'Gas',24.56,27.07,0.900,38,[2,8],'[He] 2s² 2p⁶',null,2081,'0','Gas tak berwarna','Sangat tidak reaktif (oktet stabil); memancarkan cahaya jingga-merah saat dialiri listrik.','Lampu reklame neon, indikator tegangan tinggi, laser helium-neon.','#38bdf8'],
  [11,'Na','Natrium','Natrium',22.990,'alkali-metal',3,1,3,1,'Padat',370.87,1156,0.968,190,[2,8,1],'[Ne] 3s¹',0.93,496,'+1','Logam lunak putih keperakan','Sangat reaktif; bereaksi eksotermik hebat dengan air melepaskan gas H₂.','Garam dapur (NaCl), soda kaustik (NaOH), lampu jalan uap natrium.','#eab308'],
  [12,'Mg','Magnesium','Magnesium',24.305,'alkaline-earth',3,2,3,2,'Padat',923,1363,1.738,145,[2,8,2],'[Ne] 3s²',1.31,738,'+2','Logam ringan abu-abu perak','Terbakar dengan nyala putih menyilaukan membentuk MgO; bereaksi dengan asam encer.','Paduan aluminium ringan, kembang api, antasida (Mg(OH)₂), klorofil.','#10b981'],
  [13,'Al','Aluminium','Aluminium',26.982,'post-transition',3,13,3,13,'Padat',933.47,2792,2.70,118,[2,8,3],'[Ne] 3s² 3p¹',1.61,578,'+3','Logam putih keperakan ringan','Tahan korosi berkat lapisan pasivasi Al₂O₃; bersifat amfoter (larut di asam & basa).','Badan pesawat terbang, kemasan makanan, kabel listrik tegangan tinggi.','#94a3b8'],
  [14,'Si','Silikon','Silicium',28.085,'metalloid',3,14,3,14,'Padat',1687,3538,2.33,111,[2,8,4],'[Ne] 3s² 3p²',1.90,787,'-4, +4','Padatan kristal abu-abu kebiruan','Relatif inert pada suhu ruang; membentuk silikat dan semikonduktor kovalen.','Wafer semikonduktor chip komputer, sel surya, kaca, silikon elastomer.','#64748b'],
  [15,'P','Fosforus','Phosphorus',30.974,'reactive-nonmetal',3,15,3,15,'Padat',317.3,553.7,1.823,98,[2,8,5],'[Ne] 3s² 3p³',2.19,1012,'-3, +3, +5','Putih lilin / merah bubuk','Fosfor putih sangat reaktif dan menyala spontan di udara; fosfor merah lebih stabil.','Pupuk fosfat, korek api keselamatan, asam fosfat, DNA/ATP seluler.','#f97316'],
  [16,'S','Belerang','Sulfur',32.06,'reactive-nonmetal',3,16,3,16,'Padat',388.36,717.8,2.07,88,[2,8,6],'[Ne] 3s² 3p⁴',2.58,1000,'-2, +4, +6','Kristal kuning cerah rapuh','Bereaksi dengan banyak logam membentuk sulfida; terbakar menghasilkan SO₂.','Produksi asam sulfat (H₂SO₄), vulkanisasi karet ban, fungisida.','#facc15'],
  [17,'Cl','Klorin','Chlorum',35.45,'halogen',3,17,3,17,'Gas',171.6,239.11,3.2,79,[2,8,7],'[Ne] 3s² 3p⁵',3.16,1251,'-1, +1, +5, +7','Gas kuning kehijauan berbau tajam','Oksidator kuat; mudah menangkap 1 elektron membentuk ion klorida (Cl⁻).','Disinfektan air minum, produksi plastik PVC, pemutih rumah tangga.','#16a34a'],
  [18,'Ar','Argon','Argon',39.948,'noble-gas',3,18,3,18,'Gas',83.81,87.30,1.784,71,[2,8,8],'[Ne] 3s² 3p⁶',null,1521,'0','Gas tak berwarna','Benar-benar inert dalam kondisi kimia normal karena konfigurasi oktet penuh.','Gas pengisi bola lampu pijar, pelindung las TIG, pengawet dokumen.','#8b5cf6'],
  [19,'K','Kalium','Kalium',39.098,'alkali-metal',4,1,4,1,'Padat',336.7,1032,0.89,243,[2,8,8,1],'[Ar] 4s¹',0.82,419,'+1','Logam lunak keperakan','Lebih reaktif dari natrium; langsung menyala ungu saat menyentuh air.','Pupuk NPK, elektrolit sel saraf biologis, kaca khusus.','#ec4899'],
  [20,'Ca','Kalsium','Calcium',40.078,'alkaline-earth',4,2,4,2,'Padat',1115,1757,1.55,194,[2,8,8,2],'[Ar] 4s²',1.00,590,'+2','Logam putih keperakan agak keras','Bereaksi sedang dengan air dingin menghasilkan gelembung H₂ dan Ca(OH)₂.','Semen konstruksi, paduan baja, nutrisi tulang dan gigi.','#65a30d'],
  [21,'Sc','Skandium','Scandium',44.956,'transition-metal',4,3,4,3,'Padat',1814,3109,2.985,184,[2,8,9,2],'[Ar] 3d¹ 4s²',1.36,633,'+3','Logam putih keperakan','Mudah teroksidasi di udara membentuk lapisan kekuningan; larut dalam asam.','Paduan aluminium-skandium untuk rangka sepeda balap dan pesawat.','#38bdf8'],
  [22,'Ti','Titanium','Titanium',47.867,'transition-metal',4,4,4,4,'Padat',1941,3560,4.506,176,[2,8,10,2],'[Ar] 3d² 4s²',1.54,659,'+2, +3, +4','Logam keperakan kuat dan ringan','Sangat tahan korosi air laut berkat lapisan oksida TiO₂ yang rapat.','Implan ortopedi medis, mesin jet pesawat, pigmen cat putih (TiO₂).','#94a3b8'],
  [23,'V','Vanadium','Vanadium',50.942,'transition-metal',4,5,4,5,'Padat',2183,3680,6.0,171,[2,8,11,2],'[Ar] 3d³ 4s²',1.63,651,'+2 to +5','Logam abu-abu perak ulet','Memiliki berbagai bilangan oksidasi dengan warna larutan ion yang beragam.','Baja perkakas berkekuatan tinggi, katalis pembuatan asam sulfat, baterai redoks.','#6366f1'],
  [24,'Cr','Kromium','Chromium',51.996,'transition-metal',4,6,4,6,'Padat',2180,2944,7.19,166,[2,8,13,1],'[Ar] 3d⁵ 4s¹',1.66,653,'+2, +3, +6','Logam keras mengkilap cermin','Tahan korosi tinggi; membentuk senyawa berwarna cerah (kuning, jingga, hijau).','Pelapisan krom anti-karat, baja tahan karat (stainless steel), pigmen.','#0ea5e9'],
  [25,'Mn','Mangan','Manganum',54.938,'transition-metal',4,7,4,7,'Padat',1519,2334,7.21,161,[2,8,13,2],'[Ar] 3d⁵ 4s²',1.55,717,'+2, +4, +7','Logam abu-abu keperakan keras','Mudah teroksidasi dalam udara lembap; ion permanganat (MnO₄⁻) adalah oksidator kuat.','Pengeras baja rel kereta, baterai kering MnO₂, reagen KMnO₄.','#a855f7'],
  [26,'Fe','Besi','Ferrum',55.845,'transition-metal',4,8,4,8,'Padat',1811,3134,7.874,156,[2,8,14,2],'[Ar] 3d⁶ 4s²',1.83,762,'+2, +3','Logam abu-abu mengkilap feromagnetik','Bereaksi dengan oksigen dan air membentuk karat (Fe₂O₃·xH₂O); bereaksi dengan CuSO₄.','Konstruksi baja, hemoglobin pengangkut oksigen darah, magnet industri.','#b45309'],
  [27,'Co','Kobalt','Cobaltum',58.933,'transition-metal',4,9,4,9,'Padat',1768,3200,8.90,152,[2,8,15,2],'[Ar] 3d⁷ 4s²',1.88,760,'+2, +3','Logam keras biru keabu-abuan','Stabil di udara pada suhu ruang; menghasilkan warna biru kobalt yang khas pada kaca.','Katoda baterai Li-ion, superalloy turbin jet, pigmen biru keramik, vitamin B12.','#2563eb'],
  [28,'Ni','Nikel','Niccolum',58.693,'transition-metal',4,10,4,10,'Padat',1728,3003,8.908,149,[2,8,16,2],'[Ar] 3d⁸ 4s²',1.91,737,'+2','Logam putih keperakan mengkilap','Tahan oksidasi dan korosi; katalis hidrogenasi yang sangat efektif.','Baja tahan karat, koin logam, baterai NiMH, katalis kimia.','#14b8a6'],
  [29,'Cu','Tembaga','Cuprum',63.546,'transition-metal',4,11,4,11,'Padat',1357.77,2835,8.96,145,[2,8,18,1],'[Ar] 3d¹⁰ 4s¹',1.90,745,'+1, +2','Logam jingga kemerahan konduktif','Tidak bereaksi dengan HCl encer, tetapi larut dalam asam pengoksidasi seperti HNO₃.','Kabel listrik, pipa penukar panas, perunggu, senyawa CuSO₄.','#d97706'],
  [30,'Zn','Seng','Zincum',65.38,'transition-metal',4,12,4,12,'Padat',692.68,1180,7.14,142,[2,8,18,2],'[Ar] 3d¹⁰ 4s²',1.65,906,'+2','Logam kebiruan keperakan','Bereaksi dengan asam maupun basa kuat melepaskan gas hidrogen.','Galvanisasi anti-karat besi, kuningan, baterai seng-karbon, suplemen enzim.','#7c3aed'],
  [31,'Ga','Galium','Gallium',69.723,'post-transition',4,13,4,13,'Padat',302.91,2673,5.91,136,[2,8,18,3],'[Ar] 3d¹⁰ 4s² 4p¹',1.81,579,'+3','Logam keperakan lunak (leleh di tangan)','Bersifat amfoter; membengkak saat membeku dan membasahi permukaan kaca.','Semikonduktor GaAs/GaN pada LED biru, panel surya, termometer suhu tinggi.','#a16207'],
  [32,'Ge','Germanium','Germanium',72.630,'metalloid',4,14,4,14,'Padat',1211.4,3106,5.323,125,[2,8,18,4],'[Ar] 3d¹⁰ 4s² 4p²',2.01,762,'+2, +4','Metaloid abu-abu keputihan mengkilap','Tahan terhadap asam encer dan basa; membentuk oksida amfoter GeO₂.','Serat optik inframerah, detektor radiasi, transistor awal.','#52525b'],
  [33,'As','Arsenik','Arsenicum',74.922,'metalloid',4,15,4,15,'Padat',1090,887,5.727,114,[2,8,18,5],'[Ar] 3d¹⁰ 4s² 4p³',2.18,947,'-3, +3, +5','Metaloid abu-abu metalik rapuh','Menyublim saat dipanaskan; senyawa arseniknya bersifat toksik.','Semikonduktor GaAs, pengawet kayu industri, paduan timbal baterai.','#9333ea'],
  [34,'Se','Selenium','Selenium',78.971,'reactive-nonmetal',4,16,4,16,'Padat',494,958,4.81,103,[2,8,18,6],'[Ar] 3d¹⁰ 4s² 4p⁴',2.55,941,'-2, +4, +6','Padatan abu-abu fotokonduktif','Daya hantar listriknya meningkat drastis saat terkena cahaya (fotokonduktor).','Sel fotovoltaik, penghilang warna kaca, sampo anti-ketombe (SeS₂).','#ea580c'],
  [35,'Br','Bromin','Bromum',79.904,'halogen',4,17,4,17,'Cair',265.8,332.0,3.1028,94,[2,8,18,7],'[Ar] 3d¹⁰ 4s² 4p⁵',2.96,1140,'-1, +1, +5','Cairan cokelat kemerahan mudah menguap','Satu-satunya unsur nonlogam berwujud cair pada suhu ruang; oksidator kuat.','Penghambat api (flame retardant), sintesis obat, fotografi perak bromida.','#991b1b'],
  [36,'Kr','Kripton','Krypton',83.798,'noble-gas',4,18,4,18,'Gas',115.78,119.93,3.749,88,[2,8,18,8],'[Ar] 3d¹⁰ 4s² 4p⁶',3.00,1351,'0, +2','Gas tak berwarna','Hampir inert; dapat membentuk senyawa KrF₂ dengan fluorin pada kondisi ekstrem.','Lampu kilat fotografi berkecepatan tinggi, laser eksimer KrF, jendela insulasi.','#6366f1'],
  [37,'Rb','Rubidium','Rubidium',85.468,'alkali-metal',5,1,5,1,'Padat',312.45,961,1.532,265,[2,8,18,8,1],'[Kr] 5s¹',0.82,403,'+1','Logam lunak putih keperakan','Terbakar spontan di udara dan bereaksi eksplosif dengan air dingin.','Jam atom rubidium presisi tinggi, sel fotolistrik, riset kondensat Bose-Einstein.','#be185d'],
  [38,'Sr','Stronsium','Strontium',87.62,'alkaline-earth',5,2,5,2,'Padat',1050,1650,2.64,219,[2,8,18,8,2],'[Kr] 5s²',0.95,550,'+2','Logam putih keperakan lunak','Cepat menguning di udara; menghasilkan nyala api merah tua yang khas.','Kembang api merah menyala, suar sinyal darurat, pasta gigi sensitif.','#16a34a'],
  [39,'Y','Itrium','Yttrium',88.906,'transition-metal',5,3,5,3,'Padat',1799,3203,4.472,212,[2,8,18,9,2],'[Kr] 4d¹ 5s²',1.22,600,'+3','Logam keperakan stabil di udara','Serbuknya mudah terbakar; oksida Y₂O₃ stabil hingga suhu sangat tinggi.','Laser YAG, fosfor merah layar TV/LED, superkonduktor suhu tinggi YBCO.','#0284c7'],
  [40,'Zr','Zirkonium','Zirconium',91.224,'transition-metal',5,4,5,4,'Padat',2128,4650,6.52,206,[2,8,18,10,2],'[Kr] 4d² 5s²',1.33,640,'+4','Logam keperakan tahan korosi','Penampang tangkap neutronnya sangat rendah dan sangat tahan asam maupun alkali.','Selongsong bahan bakar reaktor nuklir, keramik zirkonia, permata tiruan.','#38bdf8'],
  [41,'Nb','Niobium','Niobium',92.906,'transition-metal',5,5,5,5,'Padat',2750,5017,8.57,198,[2,8,18,12,1],'[Kr] 4d⁴ 5s¹',1.60,652,'+5','Logam abu-abu ulet','Tahan terhadap hampir semua asam kecuali HF; menjadi superkonduktor pada suhu kriogenik.','Magnet superkonduktor akselerator partikel (LHC) dan MRI, baja pipa gas.','#60a5fa'],
  [42,'Mo','Molibdenum','Molybdenum',95.95,'transition-metal',5,6,5,6,'Padat',2896,4912,10.28,190,[2,8,18,13,1],'[Kr] 4d⁵ 5s¹',2.16,684,'+4, +6','Logam abu-abu perak titik leleh tinggi','Mempertahankan kekuatan mekanik pada suhu ekstrem; kofaktor enzim nitrogenase.','Baja paduan tahan panas, pelumas kering MoS₂, katalis desulfurisasi minyak.','#2dd4bf'],
  [43,'Tc','Teknesium','Technetium',98,'transition-metal',5,7,5,7,'Padat',2430,4538,11.0,183,[2,8,18,13,2],'[Kr] 4d⁵ 5s²',1.90,702,'+4, +7','Logam keperakan radioaktif','Unsur buatan pertama; seluruh isotopnya radioaktif dengan perilaku mirip renium.','Isotop medis Tc-99m untuk pencitraan diagnosis organ jantung dan tulang.','#14b8a6'],
  [44,'Ru','Rutenium','Ruthenium',101.07,'transition-metal',5,8,5,8,'Padat',2607,4423,12.45,178,[2,8,18,15,1],'[Kr] 4d⁷ 5s¹',2.20,710,'+3, +4, +8','Logam putih keras golongan platina','Tidak ternoda pada suhu ruang dan tahan terhadap hampir semua asam tunggal.','Katalis reaksi metatesis olefin, kontak listrik tahan aus, sel surya peka-warna.','#0d9488'],
  [45,'Rh','Rodium','Rhodium',102.91,'transition-metal',5,9,5,9,'Padat',2237,3968,12.41,173,[2,8,18,16,1],'[Kr] 4d⁸ 5s¹',2.28,720,'+3','Logam putih perak sangat reflektif','Tahan korosi luar biasa; tidak larut bahkan dalam air raja (aqua regia) dingin.','Konverter katalitik knalpot otomotif, pelapis perhiasan emas putih.','#0f766e'],
  [46,'Pd','Paladium','Palladium',106.42,'transition-metal',5,10,5,10,'Padat',1828.05,3236,12.023,169,[2,8,18,18],'[Kr] 4d¹⁰',2.20,804,'+2, +4','Logam putih keperakan lunak','Mampu menyerap gas hidrogen hingga 900 kali volumenya sendiri.','Konverter katalitik, membran pemurni hidrogen, katalis reaksi kopling organik.','#0369a1'],
  [47,'Ag','Perak','Argentum',107.87,'transition-metal',5,11,5,11,'Padat',1234.93,2435,10.49,165,[2,8,18,18,1],'[Kr] 4d¹⁰ 5s¹',1.93,731,'+1','Logam putih berkilau paling konduktif','Konduktor listrik dan panas terbaik; bereaksi dengan belerang udara membentuk noda hitam Ag₂S.','Kontak elektronik presisi, cermin optik, perhiasan, agen antimikroba.','#cbd5e1'],
  [48,'Cd','Kadmium','Cadmium',112.41,'transition-metal',5,12,5,12,'Padat',594.22,1040,8.65,161,[2,8,18,18,2],'[Kr] 4d¹⁰ 5s²',1.69,868,'+2','Logam kebiruan lunak','Larut perlahan dalam asam encer melepaskan hidrogen; sangat beracun.','Baterai NiCd, panel surya CdTe, pigmen kuning/merah tahan panas, batang kendali nuklir.','#eab308'],
  [49,'In','Indium','Indium',114.82,'post-transition',5,13,5,13,'Padat',429.75,2345,7.31,156,[2,8,18,18,3],'[Kr] 4d¹⁰ 5s² 5p¹',1.78,558,'+3','Logam sangat lunak (bisa digores kuku)','Berbunyi gemeretak saat ditekuk; membentuk lapisan konduktif transparan ITO.','Layar sentuh LCD/OLED (Indium Tin Oxide), solder bebas timbal suhu rendah.','#a855f7'],
  [50,'Sn','Timah','Stannum',118.71,'post-transition',5,14,5,14,'Padat',505.08,2875,7.265,145,[2,8,18,18,4],'[Kr] 4d¹⁰ 5s² 5p²',1.96,709,'+2, +4','Logam keperakan lunak ulet','Tahan korosi air dan udara netral; bereaksi dengan asam kuat dan basa pekat.','Solder elektronik bebas timbal, pelapis kaleng makanan, paduan perunggu.','#64748b'],
  [51,'Sb','Antimon','Stibium',121.76,'metalloid',5,15,5,15,'Padat',903.78,1908,6.697,133,[2,8,18,18,5],'[Kr] 4d¹⁰ 5s² 5p³',2.05,834,'-3, +3, +5','Metaloid abu-abu kebiruan rapuh','Stabil di udara kering pada suhu ruang; oksidanya bersifat amfoter.','Penghambat api (Sb₂O₃), pengeras timbal aki, semikonduktor inframerah.','#8b5cf6'],
  [52,'Te','Telurium','Tellurium',127.60,'metalloid',5,16,5,16,'Padat',722.66,1261,6.24,123,[2,8,18,18,6],'[Kr] 4d¹⁰ 5s² 5p⁴',2.10,869,'-2, +4, +6','Metaloid keperakan kristal rapuh','Terbakar di udara dengan nyala biru kehijauan membentuk TeO₂.','Panel surya film tipis CdTe, termoelektrik pendingin, paduan baja mudah bubut.','#d97706'],
  [53,'I','Iodin','Iodum',126.90,'halogen',5,17,5,17,'Padat',386.85,457.4,4.933,115,[2,8,18,18,7],'[Kr] 4d¹⁰ 5s² 5p⁵',2.66,1008,'-1, +1, +5, +7','Kristal ungu kehitaman menyublim','Menyublim menjadi uap ungu; membentuk kompleks biru tua dengan amilum (pati).','Antiseptik povidon-iodin, garam beryodium (hormon tiroid), reagen uji pati.','#6d28d9'],
  [54,'Xe','Xenon','Xenon',131.29,'noble-gas',5,18,5,18,'Gas',161.4,165.05,5.894,108,[2,8,18,18,8],'[Kr] 4d¹⁰ 5s² 5p⁶',2.60,1170,'0, +2, +4, +6','Gas berat tak berwarna','Gas mulia pertama yang berhasil disintesis senyawanya (XePtF₆, XeF₄).','Pendorong ion pesawat antariksa, lampu proyektor xenon, anestesi medis.','#38bdf8'],
  [55,'Cs','Sesium','Caesium',132.91,'alkali-metal',6,1,6,1,'Padat',301.7,944,1.93,298,[2,8,18,18,8,1],'[Xe] 6s¹',0.79,376,'+1','Logam emas pucat sangat lunak','Logam non-radioaktif paling elektropositif; meledak hebat saat menyentuh es atau air.','Standar definisi detik pada jam atom sesium, fluida pengeboran minyak.','#7e22ce'],
  [56,'Ba','Barium','Barium',137.33,'alkaline-earth',6,2,6,2,'Padat',1000,2118,3.51,253,[2,8,18,18,8,2],'[Xe] 6s²',0.89,503,'+2','Logam abu-abu keperakan lunak','Cepat teroksidasi di udara; ion Ba²⁺ membentuk endapan putih BaSO₄ tak larut.','Media kontras rontgen saluran cerna (BaSO₄), kembang api hijau.','#15803d'],
  [57,'La','Lantanum','Lanthanum',138.91,'lanthanide',6,3,9,3,'Padat',1193,3737,6.162,195,[2,8,18,18,9,2],'[Xe] 5d¹ 6s²',1.10,538,'+3','Logam putih keperakan lunak','Mudah teroksidasi di udara; bereaksi dengan air dingin secara perlahan.','Lensa kamera indeks bias tinggi, anoda baterai NiMH mobil hibrida.','#ea580c'],
  [58,'Ce','Serium','Cerium',140.12,'lanthanide',6,3,9,4,'Padat',1068,3716,6.77,185,[2,8,18,19,9,2],'[Xe] 4f¹ 5d¹ 6s²',1.12,534,'+3, +4','Logam abu-abu keperakan','Lantanida paling melimpah; memercikkan bunga api saat digores (piroforik).','Batu pemantik korek api (ferrocerium), pemoles kaca presisi, katalis knalpot.','#f97316'],
  [59,'Pr','Praseodimium','Praseodymium',140.91,'lanthanide',6,3,9,5,'Padat',1208,3403,6.77,247,[2,8,18,21,8,2],'[Xe] 4f³ 6s²',1.13,527,'+3','Logam keperakan lunak','Membentuk lapisan oksida hijau rapuh di udara lembap; garamnya berwarna hijau.','Kacamata las didimium, magnet berkekuatan tinggi, pewarna kuning keramik.','#fb923c'],
  [60,'Nd','Neodimium','Neodymium',144.24,'lanthanide',6,3,9,6,'Padat',1297,3347,7.01,206,[2,8,18,22,8,2],'[Xe] 4f⁴ 6s²',1.14,533,'+3','Logam keperakan mengkilap','Cepat ternoda di udara; senyawa ion Nd³⁺ berwarna ungu kemerahan.','Magnet permanen terkuat (Nd₂Fe₁₄B) pada motor EV dan turbin angin, laser Nd:YAG.','#fdba74'],
  [61,'Pm','Prometium','Promethium',145,'lanthanide',6,3,9,7,'Padat',1315,3273,7.26,205,[2,8,18,23,8,2],'[Xe] 4f⁵ 6s²',1.13,540,'+3','Logam radioaktif','Tidak memiliki isotop stabil; memancarkan radiasi beta untuk pendaran fosfor.','Baterai nuklir miniatur pesawat ruang angkasa, cat pendar arloji khusus.','#f59e0b'],
  [62,'Sm','Samarium','Samarium',150.36,'lanthanide',6,3,9,8,'Padat',1345,2173,7.52,238,[2,8,18,24,8,2],'[Xe] 4f⁶ 6s²',1.17,545,'+2, +3','Logam keperakan agak keras','Stabil di udara kering; Sm²⁺ merupakan reduktor satu-elektron yang kuat dalam sintesis.','Magnet samarium-kobalt (SmCo₅) tahan suhu tinggi, terapi kanker tulang (Sm-153).','#d97706'],
  [63,'Eu','Europium','Europium',151.96,'lanthanide',6,3,9,9,'Padat',1099,1802,5.244,231,[2,8,18,25,8,2],'[Xe] 4f⁷ 6s²',1.20,547,'+2, +3','Logam lunak paling reaktif di lantanida','Teroksidasi sangat cepat di udara dan bereaksi dengan air seperti kalsium.','Fosfor merah dan biru pada layar LED serta penanda anti-pemalsuan uang kertas.','#b45309'],
  [64,'Gd','Gadolinium','Gadolinium',157.25,'lanthanide',6,3,9,10,'Padat',1585,3273,7.90,233,[2,8,18,25,9,2],'[Xe] 4f⁷ 5d¹ 6s²',1.20,593,'+3','Logam putih keperakan feromagnetik','Memiliki 7 elektron tak berpasangan sehingga sangat paramagnetik.','Agen kontras pencitraan MRI medis, penyerap neutron reaktor nuklir.','#9a3412'],
  [65,'Tb','Terbium','Terbium',158.93,'lanthanide',6,3,9,11,'Padat',1629,3396,8.23,225,[2,8,18,27,8,2],'[Xe] 4f⁹ 6s²',1.20,566,'+3','Logam abu-abu perak ulet','Relatif stabil di udara; senyawa Tb³⁺ berfluoresensi hijau terang di bawah UV.','Fosfor hijau lampu hemat energi, paduan magnetostriktif Terfenol-D.','#c2410c'],
  [66,'Dy','Disprosium','Dysprosium',162.50,'lanthanide',6,3,9,12,'Padat',1680,2840,8.54,228,[2,8,18,28,8,2],'[Xe] 4f¹⁰ 6s²',1.22,573,'+3','Logam mengkilap keperakan','Memiliki suseptibilitas magnetik sangat tinggi pada suhu rendah.','Penambah koersivitas magnet NdFeB pada motor kendaraan listrik, lampu halida logam.','#ea580c'],
  [67,'Ho','Holmium','Holmium',164.93,'lanthanide',6,3,9,13,'Padat',1734,2873,8.79,226,[2,8,18,29,8,2],'[Xe] 4f¹¹ 6s²',1.23,581,'+3','Logam keperakan lunak','Memiliki momen magnetik tertinggi di antara seluruh unsur alami.','Konsentrator fluks magnetik ekstrem, laser bedah medis Ho:YAG.','#f97316'],
  [68,'Er','Erbium','Erbium',167.26,'lanthanide',6,3,9,14,'Padat',1802,3141,9.066,226,[2,8,18,30,8,2],'[Xe] 4f¹² 6s²',1.24,589,'+3','Logam keperakan stabil','Ion Er³⁺ memberi warna merah muda khas pada kaca dan menyerap cahaya inframerah.','Penguat sinyal kabel serat optik internet (EDFA), laser dermatologi.','#fb923c'],
  [69,'Tm','Tulium','Thulium',168.93,'lanthanide',6,3,9,15,'Padat',1818,2223,9.32,222,[2,8,18,31,8,2],'[Xe] 4f¹³ 6s²',1.25,597,'+3','Logam abu-abu perak mudah ditempa','Lantanida non-radioaktif paling langka; oksidanya berwarna hijau pucat.','Sumber sinar-X portabel, laser bedah serat tulium, uang kertas anti-palsu.','#fdba74'],
  [70,'Yb','Iterbium','Ytterbium',173.05,'lanthanide',6,3,9,16,'Padat',1097,1469,6.90,222,[2,8,18,32,8,2],'[Xe] 4f¹⁴ 6s²',1.10,603,'+2, +3','Logam putih keperakan lunak','Subkulit 4f terisi penuh; bereaksi perlahan dengan air menghasilkan H₂.','Jam atom kisi optik paling presisi, laser serat industri berdaya tinggi.','#fed7aa'],
  [71,'Lu','Lutesium','Lutetium',174.97,'lanthanide',6,3,9,17,'Padat',1925,3675,9.841,217,[2,8,18,32,9,2],'[Xe] 4f¹⁴ 5d¹ 6s²',1.27,524,'+3','Logam keras padat keperakan','Lantanida paling padat dan paling keras akibat kontraksi lantanida.','Detektor pemindai PET (LSO) kedokteran nuklir, katalis perengkahan minyak.','#ffedd5'],
  [72,'Hf','Hafnium','Hafnium',178.49,'transition-metal',6,4,6,4,'Padat',2506,4876,13.31,208,[2,8,18,32,10,2],'[Xe] 4f¹⁴ 5d² 6s²',1.30,659,'+4','Logam abu-abu berkilau sangat padat','Kebalikan zirkonium: hafnium sangat kuat menyerap neutron termal.','Batang kendali kapal selam nuklir, dielektrik gerbang prosesor modern (HfO₂).','#38bdf8'],
  [73,'Ta','Tantalum','Tantalum',180.95,'transition-metal',6,5,6,5,'Padat',3290,5731,16.69,200,[2,8,18,32,11,2],'[Xe] 4f¹⁴ 5d³ 6s²',1.50,761,'+5','Logam biru keabu-abuan sangat keras','Hampir sepenuhnya kebal terhadap serangan asam di bawah 150 °C (kecuali HF).','Kapasitor elektronik ponsel pintar, implan bedah tahan korosi tubuh.','#0284c7'],
  [74,'W','Wolfram (Tungsten)','Wolframium',183.84,'transition-metal',6,6,6,6,'Padat',3695,6203,19.25,193,[2,8,18,32,12,2],'[Xe] 4f¹⁴ 5d⁴ 6s²',2.36,770,'+4, +6','Logam abu-abu baja sangat berat','Memiliki titik leleh tertinggi di antara seluruh logam murni (3.422 °C).','Filamen lampu pijar, elektroda las TIG, mata bor karbida tungsten (WC).','#0369a1'],
  [75,'Re','Renium','Rhenium',186.21,'transition-metal',6,7,6,7,'Padat',3459,5869,21.02,188,[2,8,18,32,13,2],'[Xe] 4f¹⁴ 5d⁵ 6s²',1.90,760,'+4, +7','Logam putih keperakan sangat padat','Salah satu unsur terlangka di kerak bumi; titik didihnya tertinggi di antara semua unsur.','Bilah turbin mesin jet supersonik, katalis bensin beroktan tinggi.','#1d4ed8'],
  [76,'Os','Osmium','Osmium',190.23,'transition-metal',6,8,6,8,'Padat',3306,5285,22.59,185,[2,8,18,32,14,2],'[Xe] 4f¹⁴ 5d⁶ 6s²',2.20,840,'+4, +8','Logam kebiruan paling padat di alam','Unsur alami dengan densitas tertinggi (22,59 g/cm³); oksida OsO₄ sangat beracun.','Ujung pena fountain tahan aus, kontak listrik keras, pewarnaan mikroskop elektron.','#1e40af'],
  [77,'Ir','Iridium','Iridium',192.22,'transition-metal',6,9,6,9,'Padat',2719,4403,22.56,180,[2,8,18,32,15,2],'[Xe] 4f¹⁴ 5d⁷ 6s²',2.20,880,'+3, +4','Logam putih keperakan sangat rapuh','Logam paling tahan korosi yang diketahui; tidak terpengaruh oleh asam maupun basa leleh.','Busi mesin pesawat berumur panjang, krusibel penumbuh kristal OLED, standar meter.','#312e81'],
  [78,'Pt','Platina','Platinum',195.08,'transition-metal',6,10,6,10,'Padat',2041.4,4098,21.45,177,[2,8,18,32,17,1],'[Xe] 4f¹⁴ 5d⁹ 6s¹',2.28,870,'+2, +4','Logam mulia putih keabuan ulet','Katalis heterogen luar biasa; tidak teroksidasi di udara pada suhu berapa pun.','Konverter katalitik, elektroda sel bahan bakar hidrogen, obat kemoterapi cisplatin.','#64748b'],
  [79,'Au','Emas','Aurum',196.97,'transition-metal',6,11,6,11,'Padat',1337.33,3243,19.30,174,[2,8,18,32,18,1],'[Xe] 4f¹⁴ 5d¹⁰ 6s¹',2.54,890,'+1, +3','Logam kuning berkilau paling ulet','Sangat inert; hanya larut dalam campuran asam nitrat dan klorida (aqua regia).','Konektor elektronik anti-korosi, pelapis satelit, cadangan moneter dan perhiasan.','#f59e0b'],
  [80,'Hg','Raksa (Merkuri)','Hydrargyrum',200.59,'transition-metal',6,12,6,12,'Cair',234.32,629.88,13.534,171,[2,8,18,32,18,2],'[Xe] 4f¹⁴ 5d¹⁰ 6s²',2.00,1007,'+1, +2','Logam cair keperakan berat','Satu-satunya logam berwujud cair pada suhu ruang; membentuk amalgam dengan emas/perak.','Sakelar merkuri historis, lampu uap merkuri UV, barometer tekanan.','#94a3b8'],
  [81,'Tl','Talium','Thallium',204.38,'post-transition',6,13,6,13,'Padat',577,1746,11.85,156,[2,8,18,32,18,3],'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹',1.62,589,'+1, +3','Logam lunak abu-abu kebiruan','Cepat ternoda di udara lembap; garam Tl⁺ mudah larut dan bersifat sangat toksik.','Detektor inframerah kristal TlBr, uji stres jantung medis (Tl-201).','#78716c'],
  [82,'Pb','Timbal','Plumbum',207.2,'post-transition',6,14,6,14,'Padat',600.61,2022,11.34,154,[2,8,18,32,18,4],'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²',2.33,716,'+2, +4','Logam lunak abu-abu kebiruan sangat padat','Membentuk lapisan karbonat/oksida pelindung; Pb²⁺ membentuk endapan kuning cerah dengan iodida.','Pelat aki timbal-asam (Pb-acid), perisai radiasi sinar-X, pemberat.','#475569'],
  [83,'Bi','Bismut','Bismuthum',208.98,'post-transition',6,15,6,15,'Padat',544.7,1837,9.78,143,[2,8,18,32,18,5],'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³',2.02,703,'+3, +5','Logam keperakan dengan semburat merah muda','Logam berat yang nyaris tidak beracun; kristal oksidasinya menghasilkan warna pelangi (iridescent).','Obat gangguan lambung (bismut subsalisilat), pengganti timbal ramah lingkungan.','#a855f7'],
  [84,'Po','Polonium','Polonium',209,'post-transition',6,16,6,16,'Padat',527,1235,9.196,135,[2,8,18,32,18,6],'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴',2.00,812,'+2, +4','Logam keperakan sangat radioaktif','Pemancar partikel alfa berenergi tinggi; menghasilkan panas akibat peluruhan radioaktif.','Penghilang listrik statis industri tekstil/kertas, sumber panas satelit antariksa.','#b45309'],
  [85,'At','Astatin','Astatium',210,'halogen',6,17,6,17,'Padat',575,610,7.0,127,[2,8,18,32,18,7],'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵',2.20,899,'-1, +1','Padatan metalik gelap radioaktif','Halogen terberat dan unsur alami paling langka di kerak Bumi; sifatnya mirip metaloid.','Riset terapi radiasi alfa tertarget untuk pengobatan kanker (At-211).','#57534e'],
  [86,'Rn','Radon','Radon',222,'noble-gas',6,18,6,18,'Gas',202,211.5,9.73,120,[2,8,18,32,18,8],'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶',2.20,1037,'0, +2','Gas mulia padat radioaktif tak berwarna','Terbentuk alami dari peluruhan radium di batuan; dapat membentuk senyawa RnF₂.','Pemantauan geologi gempa dan ventilasi keselamatan tambang bawah tanah.','#0284c7'],
  [87,'Fr','Fransium','Francium',223,'alkali-metal',7,1,7,1,'Padat',300,950,2.48,348,[2,8,18,32,18,8,1],'[Rn] 7s¹',0.70,380,'+1','Logam sangat radioaktif (waktu paruh 22 menit)','Unsur alkali terberat dengan energi ionisasi sangat rendah; sangat langka dan tak stabil.','Riset fisika atom fundamental dan pengukuran pelanggaran paritas.','#9f1239'],
  [88,'Ra','Radium','Radium',226,'alkaline-earth',7,2,7,2,'Padat',973,2010,5.5,283,[2,8,18,32,18,8,2],'[Rn] 7s²',0.90,509,'+2','Logam putih keperakan berpendar biru','Bereaksi hebat dengan air dan cepat menghitam di udara membentuk nitrida.','Riset radioterapi historis dan isotop Ra-223 untuk terapi metastasis tulang.','#166534'],
  [89,'Ac','Aktinium','Actinium',227,'actinide',7,3,10,3,'Padat',1323,3471,10.07,195,[2,8,18,32,18,9,2],'[Rn] 6d¹ 7s²',1.10,499,'+3','Logam keperakan berpendar biru dalam gelap','Sangat radioaktif (150× lebih aktif dari radium); bereaksi cepat dengan oksigen dan air.','Sumber neutron dan terapi alfa tertarget (Ac-225) dalam riset onkologi.','#c026d3'],
  [90,'Th','Torium','Thorium',232.04,'actinide',7,3,10,4,'Padat',2023,5061,11.72,180,[2,8,18,32,18,10,2],'[Rn] 6d² 7s²',1.30,587,'+4','Logam keperakan lambat ternoda','Sedikit radioaktif; oksidanya ThO₂ memiliki titik leleh tertinggi di antara semua oksida (3.390 °C).','Bahan bakar potensial reaktor nuklir torium, mantel lampu gas berdaya tinggi.','#a21caf'],
  [91,'Pa','Protaktinium','Protactinium',231.04,'actinide',7,3,10,5,'Padat',1841,4300,15.37,180,[2,8,18,32,20,9,2],'[Rn] 5f² 6d¹ 7s²',1.50,568,'+4, +5','Logam keperakan padat berkilau','Sangat langka, beracun, dan radioaktif; larut dalam HF membentuk kompleks fluorida.','Penanggalan geokimia sedimen laut dalam dan riset ilmiah dasar.','#86198f'],
  [92,'U','Uranium','Uranium',238.03,'actinide',7,3,10,6,'Padat',1405.3,4404,19.1,175,[2,8,18,32,21,9,2],'[Rn] 5f³ 6d¹ 7s²',1.38,598,'+4, +6','Logam abu-abu keperakan sangat padat','Isotop U-235 mampu mengalami fisi nuklir berantai; bersifat piroforik bila berupa serbuk halus.','Bahan bakar pembangkit listrik tenaga nuklir (PLTN), penanggalan radiometrik batuan.','#15803d'],
  [93,'Np','Neptunium','Neptunium',237,'actinide',7,3,10,7,'Padat',917,4175,20.45,175,[2,8,18,32,22,9,2],'[Rn] 5f⁴ 6d¹ 7s²',1.36,605,'+3 to +7','Logam keperakan ulet','Unsur transuranium sintetik pertama; memiliki lima bilangan oksidasi berbeda di larutan.','Prekursor produksi Pu-238 untuk generator termoelektrik wahana antariksa.','#0369a1'],
  [94,'Pu','Plutonium','Plutonium',244,'actinide',7,3,10,8,'Padat',912.5,3501,19.85,175,[2,8,18,32,24,8,2],'[Rn] 5f⁶ 7s²',1.28,585,'+3 to +6','Logam keperakan yang cepat teroksidasi','Memiliki enam alotrop kristal berbeda; Pu-238 memancarkan panas konstan akibat peluruhan alfa.','Sumber daya listrik RTG pada wahana Voyager, Cassini, dan rover Mars Curiosity.','#0284c7'],
  [95,'Am','Amerisium','Americium',243,'actinide',7,3,10,9,'Padat',1449,2880,12.0,175,[2,8,18,32,25,8,2],'[Rn] 5f⁷ 7s²',1.30,578,'+3','Logam putih keperakan mudah ditempa','Dihasilkan dari penangkapan neutron pada plutonium di reaktor nuklir.','Detektor asap ionisasi rumah tangga (Am-241) dan sumber sinar gamma industri.','#4f46e5'],
  [96,'Cm','Kurium','Curium',247,'actinide',7,3,10,10,'Padat',1613,3383,13.51,176,[2,8,18,32,25,9,2],'[Rn] 5f⁷ 6d¹ 7s²',1.30,581,'+3','Logam keras keperakan radioaktif','Sangat radioaktif hingga larutan garamnya dapat mendidih sendiri oleh panas peluruhannya.','Spektrometer sinar-X partikel alfa (APXS) pada penjelajah Mars untuk analisis batuan.','#6d28d9'],
  [97,'Bk','Berkelium','Berkelium',247,'actinide',7,3,10,11,'Padat',1259,2900,14.78,176,[2,8,18,32,27,8,2],'[Rn] 5f⁹ 7s²',1.30,601,'+3, +4','Logam keperakan lunak','Mudah teroksidasi di udara pada suhu tinggi; disintesis dalam jumlah mikrogram.','Target riset sintesis unsur superberat (seperti Tenesin) dan kimia aktinida.','#7e22ce'],
  [98,'Cf','Kalifornium','Californium',251,'actinide',7,3,10,12,'Padat',1173,1743,15.1,176,[2,8,18,32,28,8,2],'[Rn] 5f¹⁰ 7s²',1.30,608,'+3','Logam keperakan mudah dipotong','Satu mikrogram Cf-252 memancarkan 170 juta neutron per menit secara spontan.','Pemicu awal reaktor nuklir, analisis neutron batubara/semen, terapi tumor.','#9333ea'],
  [99,'Es','Einsteinium','Einsteinium',252,'actinide',7,3,10,13,'Padat',1133,1269,8.84,176,[2,8,18,32,29,8,2],'[Rn] 5f¹¹ 7s²',1.30,619,'+3','Logam keperakan berpendar biru','Ditemukan pertama kali dari puing uji termonuklir 1952; sangat radioaktif.','Riset kimia eksperimental dan sintesis unsur berat Mendelevium.','#a855f7'],
  [100,'Fm','Fermium','Fermium',257,'actinide',7,3,10,14,'Padat',1800,null,9.7,null,[2,8,18,32,30,8,2],'[Rn] 5f¹² 7s²',1.30,627,'+3','Logam radioaktif sintetik','Unsur terberat yang dapat dibentuk melalui penangkapan neutron berurutan.','Penelitian struktur inti atom dan kimia larutan aktinida akhir.','#c026d3'],
  [101,'Md','Mendelevium','Mendelevium',258,'actinide',7,3,10,15,'Padat',1100,null,10.3,null,[2,8,18,32,31,8,2],'[Rn] 5f¹³ 7s²',1.30,635,'+2, +3','Logam radioaktif sintetik','Dihasilkan atom demi atom dalam akselerator; menunjukkan tingkat oksidasi +2 yang stabil.','Penelitian dasar kimia aktinida di laboratorium fisika nuklir.','#d946ef'],
  [102,'No','Nobelium','Nobelium',259,'actinide',7,3,10,16,'Padat',1100,null,9.9,null,[2,8,18,32,32,8,2],'[Rn] 5f¹⁴ 7s²',1.30,642,'+2, +3','Logam radioaktif sintetik','Dalam larutan berair, ion No²⁺ lebih stabil daripada No³⁺ karena subkulit 5f¹⁴ penuh.','Riset eksperimental fisika nuklir dan kimia relativistik.','#e879f9'],
  [103,'Lr','Lawrensium','Lawrencium',266,'actinide',7,3,10,17,'Padat',1900,null,15.6,null,[2,8,18,32,32,8,3],'[Rn] 5f¹⁴ 7s² 7p¹',1.30,470,'+3','Logam radioaktif sintetik','Menunjukkan efek relativistik pada elektron terluar (konfigurasi 7p¹ alih-alih 6d¹).','Riset ilmiah untuk menguji batas model tabel periodik modern.','#f0abfc'],
  [104,'Rf','Ruterfordium','Rutherfordium',267,'transition-metal',7,4,7,4,'Padat',2400,5800,23.2,null,[2,8,18,32,32,10,2],'[Rn] 5f¹⁴ 6d² 7s²',null,580,'+4','Logam sintetik superberat','Unsur transaktinida pertama; sifat kimianya menyerupai hafnium dalam golongan 4.','Riset fisika nuklir dan kimia unsur superberat (waktu paruh ~1 jam untuk isotop Rf-267).','#be123c'],
  [105,'Db','Dubnium','Dubnium',268,'transition-metal',7,5,7,5,'Padat',null,null,29.3,null,[2,8,18,32,32,11,2],'[Rn] 5f¹⁴ 6d³ 7s²',null,665,'+5','Logam sintetik superberat','Sifat kimianya berada di golongan 5 bersama niobium dan tantalum.','Penelitian struktur inti superberat di akselerator ion berat.','#e11d48'],
  [106,'Sg','Seaborgium','Seaborgium',269,'transition-metal',7,6,7,6,'Padat',null,null,35.0,null,[2,8,18,32,32,12,2],'[Rn] 5f¹⁴ 6d⁴ 7s²',null,757,'+6','Logam sintetik superberat','Membentuk senyawa karbonil volatil Sg(CO)₆ yang mirip dengan wolfram dan molibdenum.','Penelitian kimia fase gas unsur transaktinida.','#f43f5e'],
  [107,'Bh','Bohrium','Bohrium',270,'transition-metal',7,7,7,7,'Padat',null,null,37.1,null,[2,8,18,32,32,13,2],'[Rn] 5f¹⁴ 6d⁵ 7s²',null,740,'+7','Logam sintetik superberat','Membentuk oksiklorida BhO₃Cl yang volatil seperti renium.','Penelitian ilmiah mengenai perilaku kimia golongan 7 pada nomor atom tinggi.','#fb7185'],
  [108,'Hs','Hasium','Hassium',277,'transition-metal',7,8,7,8,'Padat',null,null,40.7,null,[2,8,18,32,32,14,2],'[Rn] 5f¹⁴ 6d⁶ 7s²',null,730,'+8','Logam sintetik superberat','Berperilaku mirip osmium dengan membentuk tetroksida HsO₄ yang mudah menguap.','Eksperimen reaksi kimia satu-atom-sekali di fasilitas siklotron.','#f472b6'],
  [109,'Mt','Meitnerium','Meitnerium',278,'transition-metal',7,9,7,9,'Padat',null,null,37.4,null,[2,8,18,32,32,15,2],'[Rn] 5f¹⁴ 6d⁷ 7s²',null,800,'+3 (prediksi)','Logam sintetik superberat','Diprediksi sebagai logam mulia sangat padat dengan sifat mirip iridium.','Riset sintesis inti atom berat dan dinamika peluruhan alfa.','#ec4899'],
  [110,'Ds','Darmstadtium','Darmstadtium',281,'transition-metal',7,10,7,10,'Padat',null,null,34.8,null,[2,8,18,32,32,17,1],'[Rn] 5f¹⁴ 6d⁹ 7s¹',null,960,'+2, +4 (prediksi)','Logam sintetik superberat','Diprediksi sangat padat dan mirip platina dengan waktu paruh dalam skala detik.','Riset ilmiah fisika inti dan batas stabilitas nuklir.','#db2777'],
  [111,'Rg','Roentgenium','Roentgenium',282,'transition-metal',7,11,7,11,'Padat',null,null,28.7,null,[2,8,18,32,32,18,1],'[Rn] 5f¹⁴ 6d¹⁰ 7s¹',null,1020,'+3 (prediksi)','Logam sintetik superberat','Efek relativistik diprediksi membuat elektron terluarnya terikat lebih kuat daripada emas.','Penelitian struktur atom relativistik unsur golongan 11.','#be185d'],
  [112,'Cn','Kopernisium','Copernicium',285,'transition-metal',7,12,7,12,'Cair',283,340,14.0,null,[2,8,18,32,32,18,2],'[Rn] 5f¹⁴ 6d¹⁰ 7s²',null,1155,'+2','Logam sangat volatil (prediksi cair/gas)','Menunjukkan sifat antara logam raksa dan gas mulia akibat kontraksi orbital 7s.','Riset kimia kromatografi termal dan fisika unsur superberat.','#9d174d'],
  [113,'Nh','Nihonium','Nihonium',286,'post-transition',7,13,7,13,'Padat',700,1430,16.0,null,[2,8,18,32,32,18,3],'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹',null,705,'+1 (prediksi)','Padatan sintetik superberat','Unsur pertama yang ditemukan di Asia (RIKEN, Jepang); stabil pada bilangan oksidasi +1.','Riset fisika nuklir dan kimia golongan boron berat.','#64748b'],
  [114,'Fl','Flerovium','Flerovium',289,'post-transition',7,14,7,14,'Padat',200,380,9.928,null,[2,8,18,32,32,18,4],'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²',null,824,'0, +2 (prediksi)','Logam/cairan volatil sintetik','Diprediksi berada dekat "pulau stabilitas" nuklir dan bersifat sangat volatil.','Riset nuklir mengenai batas kestabilan inti superberat.','#475569'],
  [115,'Mc','Moskovium','Moscovium',290,'post-transition',7,15,7,15,'Padat',670,1400,13.5,null,[2,8,18,32,32,18,5],'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³',null,538,'+1, +3 (prediksi)','Logam sintetik superberat','Meluruh sangat cepat menjadi nihonium melalui emisi partikel alfa.','Studi peluruhan berantai unsur superberat di laboratorium akselerator.','#334155'],
  [116,'Lv','Livermorium','Livermorium',293,'post-transition',7,16,7,16,'Padat',709,1085,12.9,null,[2,8,18,32,32,18,6],'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴',null,664,'+2 (prediksi)','Logam sintetik superberat','Berada di golongan kalkogen (16) namun diprediksi bersifat jauh lebih metalik dari polonium.','Penelitian reaksi fusi ion berat dan kimia golongan 16.','#1e293b'],
  [117,'Ts','Tenesin','Tennessine',294,'halogen',7,17,7,17,'Padat',723,883,7.2,null,[2,8,18,32,32,18,7],'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵',null,743,'-1, +1, +3 (prediksi)','Padatan semilogam superberat','Diprediksi lebih bersifat metaloid daripada halogen karena efek spin-orbit relativistik.','Riset sintesis inti atom dengan nomor atom ganjil tertinggi.','#4c1d95'],
  [118,'Og','Oganeson','Oganesson',294,'noble-gas',7,18,7,18,'Padat',325,450,7.2,null,[2,8,18,32,32,18,8],'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶',null,860,'0, +2 (prediksi)','Padatan semikonduktor (prediksi)','Unsur terberat di tabel periodik; diprediksi berwujud padat reaktif alih-alih gas mulia biasa.','Eksplorasi batas tertinggi tabel periodik unsur modern.','#5b21b6']
];

export const ELEMENTS: ChemicalElement[] = RAW_ELEMENTS.map((item) => {
  const shells = item[15];
  const valenceElectrons = shells[shells.length - 1] ?? 0;
  return {
    atomicNumber: item[0],
    symbol: item[1],
    name: item[2],
    latinName: item[3],
    atomicMass: item[4],
    category: item[5],
    period: item[6],
    group: item[7],
    gridRow: item[8],
    gridCol: item[9],
    phase: item[10],
    meltingPointK: item[11],
    boilingPointK: item[12],
    density: item[13],
    atomicRadiusPm: item[14],
    shells,
    electronConfiguration: item[16],
    valenceElectrons,
    electronegativity: item[17],
    ionizationEnergyKjMol: item[18],
    oxidationStates: item[19],
    appearance: item[20],
    reactivityDesc: item[21],
    uses: item[22],
    cpkColor: item[23],
  };
});

export const ELEMENTS_BY_SYMBOL: Record<string, ChemicalElement> = Object.fromEntries(
  ELEMENTS.map((el) => [el.symbol, el])
);

export const ELEMENTS_BY_NUMBER: Record<number, ChemicalElement> = Object.fromEntries(
  ELEMENTS.map((el) => [el.atomicNumber, el])
);
