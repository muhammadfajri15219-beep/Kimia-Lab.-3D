import { ELEMENTS_BY_SYMBOL } from '../data/elements';
import { LAB_REAGENTS } from '../data/labExperiments';
import {
  AtomicBondAnalysis,
  BondType,
  ChemicalElement,
  LabApparatusType,
  LabReactionResult,
  MolecularShapeKey,
} from '../types/chemistry';

export function kelvinToCelsius(kelvin: number | null): number | null {
  if (kelvin === null) return null;
  return Number((kelvin - 273.15).toFixed(2));
}

export function formatNumberId(val: number | null, unit = ''): string {
  if (val === null) return 'Tidak tersedia';
  return `${val.toLocaleString('id-ID')}${unit ? ` ${unit}` : ''}`;
}

export function calculateAtomCameraDistance(shellCount: number): number {
  const clamped = Math.max(1, Math.min(7, shellCount));
  return 5.6 + clamped * 1.45;
}

export function verifyPeriodicTableData(elements: ChemicalElement[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (elements.length !== 118) {
    errors.push(`Expected 118 elements, got ${elements.length}`);
  }
  const seenCoords = new Set<string>();
  const seenAtomic = new Set<number>();

  for (const el of elements) {
    if (seenAtomic.has(el.atomicNumber)) {
      errors.push(`Duplicate atomic number ${el.atomicNumber}`);
    }
    seenAtomic.add(el.atomicNumber);

    const shellSum = el.shells.reduce((acc, n) => acc + n, 0);
    if (shellSum !== el.atomicNumber) {
      errors.push(
        `Element ${el.symbol} (${el.atomicNumber}) shells sum to ${shellSum}`
      );
    }

    const coordKey = `${el.gridRow}:${el.gridCol}`;
    if (seenCoords.has(coordKey)) {
      errors.push(`Duplicate grid cell ${coordKey} on ${el.symbol}`);
    }
    seenCoords.add(coordKey);
  }

  return { valid: errors.length === 0, errors };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function subscript(n: number): string {
  if (n <= 1) return '';
  const digits: Record<string, string> = {
    '0': '₀',
    '1': '₁',
    '2': '₂',
    '3': '₃',
    '4': '₄',
    '5': '₅',
    '6': '₆',
    '7': '₇',
    '8': '₈',
    '9': '₉',
  };
  return String(n)
    .split('')
    .map((d) => digits[d] ?? d)
    .join('');
}

function isMetal(el: ChemicalElement): boolean {
  return (
    el.category === 'alkali-metal' ||
    el.category === 'alkaline-earth' ||
    el.category === 'transition-metal' ||
    el.category === 'post-transition' ||
    el.category === 'lanthanide' ||
    el.category === 'actinide'
  );
}

function getValenceNeed(el: ChemicalElement): number {
  if (el.atomicNumber === 1) return 1; // H needs 1
  if (el.category === 'noble-gas') return 0;
  if (isMetal(el) || el.valenceElectrons <= 3) {
    return Math.min(4, Math.max(1, el.valenceElectrons));
  }
  const need = 8 - el.valenceElectrons;
  return need > 0 ? need : 1;
}

export function inferMolecularGeometry(
  bondType: BondType,
  formula: string,
  countA: number,
  countB: number,
  centerEl: ChemicalElement,
  satEl: ChemicalElement
): {
  molecularShapeKey: MolecularShapeKey;
  vseprNotation: string;
  bondingPairs: number;
  lonePairsOnCenter: number;
  electronDomainGeometry: string;
  molecularGeometryName: string;
  bondAngleLabel: string;
  hybridization: string;
} {
  if (bondType === 'Tidak Bereaksi') {
    return {
      molecularShapeKey: 'none',
      vseprNotation: 'A (Inert)',
      bondingPairs: 0,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Atom Tunggal',
      molecularGeometryName: 'Atom Tunggal (Gas Mulia)',
      bondAngleLabel: '—',
      hybridization: 'Inert',
    };
  }
  if (bondType === 'Ikatan Logam') {
    return {
      molecularShapeKey: 'metallic-grid',
      vseprNotation: 'Kisi Logam',
      bondingPairs: 0,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Kisi Kristal Logam',
      molecularGeometryName: 'Kisi Logam (Lautan Elektron)',
      bondAngleLabel: '60° / 90°',
      hybridization: 'Delokalisasi',
    };
  }
  if (bondType === 'Ionik') {
    return {
      molecularShapeKey: 'ionic-lattice',
      vseprNotation: 'Kisi Ionik',
      bondingPairs: 0,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Kisi Kubik Berpusat Muka',
      molecularGeometryName: 'Kisi Kristal Ionik (Kubik)',
      bondAngleLabel: '90° (Kisi)',
      hybridization: 'Elektrostatik',
    };
  }

  const bondingPairs =
    countA === 1 && countB >= 1
      ? countB
      : countB === 1 && countA >= 1
        ? countA
        : countA + countB - 1;

  if (bondingPairs <= 1) {
    return {
      molecularShapeKey: 'linear-diatomic',
      vseprNotation: 'AX',
      bondingPairs: 1,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Linear',
      molecularGeometryName: 'Linear (Diatomik AX)',
      bondAngleLabel: '180°',
      hybridization: 'sp',
    };
  }

  // Exact VSEPR electron domain calculation on central atom:
  // PEB = floor((valenceElectrons_center - sum_of_bond_orders_to_satellites) / 2)
  const satBondOrder = getValenceNeed(satEl);
  const electronsUsedInBonds = bondingPairs * satBondOrder;
  const remainingNonBonding = Math.max(0, centerEl.valenceElectrons - electronsUsedInBonds);
  const lonePairsOnCenter = Math.floor(remainingNonBonding / 2);
  const totalDomains = bondingPairs + lonePairsOnCenter;

  if (bondingPairs === 2) {
    if (lonePairsOnCenter >= 2 || formula.includes('H₂O')) {
      return {
        molecularShapeKey: 'bent',
        vseprNotation: 'AX₂E₂',
        bondingPairs: 2,
        lonePairsOnCenter: 2,
        electronDomainGeometry: 'Tetrahedral',
        molecularGeometryName: 'Bengkok / Bentuk V (AX₂E₂)',
        bondAngleLabel: '104,5°',
        hybridization: 'sp³',
      };
    }
    if (lonePairsOnCenter === 1) {
      return {
        molecularShapeKey: 'bent-trigonal',
        vseprNotation: 'AX₂E',
        bondingPairs: 2,
        lonePairsOnCenter: 1,
        electronDomainGeometry: 'Segitiga Planar',
        molecularGeometryName: 'Bengkok / Bentuk V (AX₂E)',
        bondAngleLabel: '~119°',
        hybridization: 'sp²',
      };
    }
    return {
      molecularShapeKey: 'linear-triatomic',
      vseprNotation: 'AX₂',
      bondingPairs: 2,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Linear',
      molecularGeometryName: 'Linear (AX₂)',
      bondAngleLabel: '180°',
      hybridization: 'sp',
    };
  }

  if (bondingPairs === 3) {
    if (lonePairsOnCenter >= 1) {
      return {
        molecularShapeKey: 'trigonal-pyramidal',
        vseprNotation: 'AX₃E',
        bondingPairs: 3,
        lonePairsOnCenter: 1,
        electronDomainGeometry: 'Tetrahedral',
        molecularGeometryName: 'Piramida Trigonal (AX₃E)',
        bondAngleLabel: '107°',
        hybridization: 'sp³',
      };
    }
    return {
      molecularShapeKey: 'trigonal-planar',
      vseprNotation: 'AX₃',
      bondingPairs: 3,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Segitiga Planar',
      molecularGeometryName: 'Segitiga Planar (AX₃)',
      bondAngleLabel: '120°',
      hybridization: 'sp²',
    };
  }

  if (bondingPairs === 4 && totalDomains === 4) {
    return {
      molecularShapeKey: 'tetrahedral',
      vseprNotation: 'AX₄',
      bondingPairs: 4,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Tetrahedral',
      molecularGeometryName: 'Tetrahedral (AX₄)',
      bondAngleLabel: '109,5°',
      hybridization: 'sp³',
    };
  }

  if (bondingPairs === 5) {
    return {
      molecularShapeKey: 'trigonal-bipyramidal',
      vseprNotation: 'AX₅',
      bondingPairs: 5,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Bipiramida Trigonal',
      molecularGeometryName: 'Bipiramida Trigonal (AX₅)',
      bondAngleLabel: '90° / 120°',
      hybridization: 'sp³d',
    };
  }

  if (bondingPairs >= 6) {
    return {
      molecularShapeKey: 'octahedral',
      vseprNotation: 'AX₆',
      bondingPairs: 6,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Oktahedral',
      molecularGeometryName: 'Oktahedral (AX₆)',
      bondAngleLabel: '90°',
      hybridization: 'sp³d²',
    };
  }

  return {
    molecularShapeKey: 'tetrahedral',
    vseprNotation: 'AX₄',
    bondingPairs: 4,
    lonePairsOnCenter: 0,
    electronDomainGeometry: 'Tetrahedral',
    molecularGeometryName: 'Tetrahedral (AX₄)',
    bondAngleLabel: '109,5°',
    hybridization: 'sp³',
  };
}

export function analyzeAtomicBond(
  elementA: ChemicalElement,
  elementB: ChemicalElement
): AtomicBondAnalysis {
  // Noble gases generally do not react under normal laboratory conditions
  if (elementA.category === 'noble-gas' || elementB.category === 'noble-gas') {
    const inertEl =
      elementA.category === 'noble-gas' ? elementA : elementB;
    return {
      elementA,
      elementB,
      bondType: 'Tidak Bereaksi',
      electronegativityDiff:
        elementA.electronegativity !== null && elementB.electronegativity !== null
          ? Number(Math.abs(elementA.electronegativity - elementB.electronegativity).toFixed(2))
          : null,
      formula: `${elementA.symbol} + ${elementB.symbol}`,
      equation: `${elementA.symbol} + ${elementB.symbol} → Tidak terjadi reaksi`,
      countA: 1,
      countB: 1,
      electronsTransferredOrShared: 0,
      enthalpyLabel: 'ΔH ≈ 0 kJ/mol (Inert)',
      isExothermic: false,
      molecularShapeKey: 'none',
      vseprNotation: 'A (Inert)',
      bondingPairs: 0,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Atom Tunggal',
      molecularGeometryName: 'Atom Tunggal (Gas Mulia)',
      bondAngleLabel: '—',
      hybridization: 'Inert',
      summary: `${inertEl.name} (${inertEl.symbol}) merupakan gas mulia dengan kulit valensi penuh sehingga sangat stabil dan tidak membentuk ikatan kimia pada kondisi normal.`,
      steps: [
        `${inertEl.symbol} memiliki konfigurasi elektron penuh (${inertEl.electronConfiguration}).`,
        'Energi ionisasi sangat tinggi menghalangi pelepasan maupun penangkapan elektron.',
        'Kedua atom saling mendekat lalu memantul tanpa transfer atau pemakaian bersama elektron.',
      ],
    };
  }

  const enA = elementA.electronegativity;
  const enB = elementB.electronegativity;
  const diff =
    enA !== null && enB !== null ? Number(Math.abs(enA - enB).toFixed(2)) : null;

  const metalA = isMetal(elementA);
  const metalB = isMetal(elementB);

  // Two metals -> metallic bonding / alloy
  if (metalA && metalB) {
    return {
      elementA,
      elementB,
      bondType: 'Ikatan Logam',
      electronegativityDiff: diff,
      formula: `${elementA.symbol}${elementB.symbol} (Paduan)`,
      equation: `${elementA.symbol}(s) + ${elementB.symbol}(s) → Paduan ${elementA.symbol}-${elementB.symbol}`,
      countA: 1,
      countB: 1,
      electronsTransferredOrShared: Math.min(2, elementA.valenceElectrons),
      enthalpyLabel: 'ΔH ≈ -15 kJ/mol (Pembentukan Paduan)',
      isExothermic: true,
      molecularShapeKey: 'metallic-grid',
      vseprNotation: 'Kisi Logam',
      bondingPairs: 0,
      lonePairsOnCenter: 0,
      electronDomainGeometry: 'Kisi Kristal Logam',
      molecularGeometryName: 'Kisi Logam (Lautan Elektron)',
      bondAngleLabel: '60° / 90°',
      hybridization: 'Delokalisasi',
      summary: `Dua atom logam (${elementA.symbol} dan ${elementB.symbol}) membentuk lautan elektron terdelokalisasi (ikatan logam) alih-alih transfer ionik.`,
      steps: [
        `Baik ${elementA.symbol} maupun ${elementB.symbol} memiliki energi ionisasi rendah dan melepas elektron valensi ke awan bersama.`,
        'Elektron valensi bergerak bebas mengelilingi kisi kation logam.',
        'Terbentuk paduan logam (alloy) yang bersifat konduktif dan mudah ditempa.',
      ],
    };
  }

  let bondType: BondType = 'Kovalen Polar';
  if ((metalA !== metalB) && (diff === null || diff >= 1.5)) {
    bondType = 'Ionik';
  } else if (diff !== null && diff < 0.45) {
    bondType = 'Kovalen Nonpolar';
  } else {
    bondType = 'Kovalen Polar';
  }

  // Ensure cation/less electronegative first for formula clarity
  const valA = getValenceNeed(elementA);
  const valB = getValenceNeed(elementB);
  const divisor = gcd(valA, valB);
  let countA = valB / divisor;
  let countB = valA / divisor;

  // Common Kimia SMA expanded-octet / hypervalent stoichiometries
  const pairSet = new Set([elementA.symbol, elementB.symbol]);
  if (pairSet.has('S') && pairSet.has('O')) {
    countA = elementA.symbol === 'S' ? 1 : 2;
    countB = elementB.symbol === 'S' ? 1 : 2;
  } else if (pairSet.has('S') && pairSet.has('F')) {
    countA = elementA.symbol === 'S' ? 1 : 6;
    countB = elementB.symbol === 'S' ? 1 : 6;
  } else if (pairSet.has('P') && (pairSet.has('Cl') || pairSet.has('F'))) {
    countA = elementA.symbol === 'P' ? 1 : 5;
    countB = elementB.symbol === 'P' ? 1 : 5;
  }

  // Cap visual count at 6 (octahedral AX6) for clean 3D rendering
  countA = Math.min(6, Math.max(1, countA));
  countB = Math.min(6, Math.max(1, countB));

  const electronsTotal = Math.min(6, Math.max(countA, countB) === 6 ? 6 : Math.max(countA, countB) === 5 ? 5 : valA * countA);

  const aFirst =
    metalA ||
    (!metalB && (enA ?? 2) <= (enB ?? 2));

  const formula =
    elementA.symbol === elementB.symbol
      ? `${elementA.symbol}₂`
      : aFirst
        ? `${elementA.symbol}${subscript(countA)}${elementB.symbol}${subscript(countB)}`
        : `${elementB.symbol}${subscript(countB)}${elementA.symbol}${subscript(countA)}`;

  const eqLeft =
    elementA.symbol === elementB.symbol
      ? `2${elementA.symbol}`
      : `${countA > 1 ? countA : ''}${elementA.symbol} + ${countB > 1 ? countB : ''}${elementB.symbol}`;

  const equation = `${eqLeft} → ${formula}`;

  const isIonic = bondType === 'Ionik';
  const donor = (enA ?? 2) <= (enB ?? 2) ? elementA : elementB;
  const acceptor = donor.symbol === elementA.symbol ? elementB : elementA;

  const finalCountA = elementA.symbol === elementB.symbol ? 1 : countA;
  const finalCountB = elementA.symbol === elementB.symbol ? 1 : countB;
  const aIsCenter = finalCountA === 1 && finalCountB >= 1;
  const centerEl = aIsCenter ? elementA : elementB;
  const satEl = aIsCenter ? elementB : elementA;
  const geom = inferMolecularGeometry(bondType, formula, finalCountA, finalCountB, centerEl, satEl);

  return {
    elementA,
    elementB,
    bondType,
    electronegativityDiff: diff,
    formula,
    equation,
    countA: finalCountA,
    countB: finalCountB,
    electronsTransferredOrShared: electronsTotal,
    enthalpyLabel: isIonic ? 'ΔH < 0 (Eksotermik Kuat)' : 'ΔH < 0 (Eksotermik)',
    isExothermic: true,
    ...geom,
    summary: isIonic
      ? `Selisih elektronegativitas (${diff ?? 'tinggi'}) menyebabkan transfer elektron dari ${donor.name} (${donor.symbol}) ke ${acceptor.name} (${acceptor.symbol}), membentuk ikatan ionik ${formula}.`
      : `Kedua atom memakai bersama ${electronsTotal} pasang/buah elektron valensi untuk mencapai kestabilan oktet/duplet pada molekul ${formula} (${bondType}).`,
    steps: isIonic
      ? [
          `${donor.symbol} memiliki ${donor.valenceElectrons} elektron valensi dan cenderung melepas elektron menjadi kation bermuatan positif.`,
          `${acceptor.symbol} memiliki ${acceptor.valenceElectrons} elektron valensi dan menarik elektron membentuk anion bermuatan negatif.`,
          `Terjadi transfer ${electronsTotal} elektron valensi menuju kulit terluar ${acceptor.symbol}.`,
          `Gaya tarik elektrostatik mengikat ion positif dan negatif menjadi senyawa ionik ${formula}.`,
        ]
      : [
          `${elementA.symbol} (${elementA.valenceElectrons} e⁻ valensi) dan ${elementB.symbol} (${elementB.valenceElectrons} e⁻ valensi) saling mendekat.`,
          `Selisih elektronegativitas ${diff ?? 'sedang'} menghasilkan pemakaian elektron bersama.`,
          `Elektron valensi membentuk pasangan elektron ikatan di antara kedua inti atom.`,
          `Terbentuk molekul ${formula} dengan bentuk ${geom.molecularGeometryName} (${geom.bondAngleLabel}).`,
        ],
  };
}

export interface LabMixtureOptions {
  apparatus?: LabApparatusType;
  titrationMl?: number; // 0 to 50 mL from burette
  dcPowerOn?: boolean;
}

export function evaluateLabMixture(
  reagentIds: string[],
  burnerOn: boolean,
  isStirring: boolean,
  options?: LabMixtureOptions
): LabReactionResult {
  const unique = Array.from(new Set(reagentIds));
  const has = (id: string) => unique.includes(id);
  const apparatus = options?.apparatus ?? 'beaker';
  const titrationMl = options?.titrationMl ?? 25;
  const dcPowerOn = options?.dcPowerOn ?? false;

  const baseTemp = burnerOn ? 88 : 25;

  if (unique.length === 0) {
    return {
      hasReaction: false,
      title:
        apparatus === 'titration'
          ? 'Labu Erlenmeyer & Buret Siap Titrasi'
          : apparatus === 'electrolysis'
            ? 'Sel Elektrolisis Kosong'
            : apparatus === 'calorimeter'
              ? 'Kalorimeter Kosong'
              : 'Gelas Kimia Kosong',
      equation: 'Pilih reagen dari rak untuk memulai eksperimen',
      reactionType: 'Siap Praktikum',
      solutionColorHex: '#e2e8f0',
      solutionOpacity: 0,
      ph: 7.0,
      temperatureC: burnerOn ? 65 : 25,
      deltaTempC: 0,
      gasType: 'None',
      gasIntensity: 0,
      precipitateName: null,
      precipitateColorHex: null,
      precipitateIntensity: 0,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        apparatus === 'titration'
          ? 'Isi labu Erlenmeyer dengan analit & indikator, lalu buka kran buret untuk meneteskan titran.'
          : apparatus === 'electrolysis'
            ? 'Tambahkan larutan elektrolit (CuSO₄ / NaCl / KI) lalu nyalakan Catu Daya DC 6V.'
            : 'Tambahkan larutan atau padatan dari rak reagen di meja praktikum.',
      ],
      safetyNote: 'Gunakan jas lab dan kacamata pelindung sebelum mencampur reagen.',
    };
  }

  // 0A. Electrolysis Cell Reactions (apparatus === 'electrolysis')
  if (apparatus === 'electrolysis') {
    if (has('cuso4')) {
      return {
        hasReaction: dcPowerOn,
        title: 'Elektrolisis Larutan CuSO₄ (Elektrode Grafit)',
        equation: dcPowerOn
          ? 'Katoda (-): Cu²⁺ + 2e⁻ → Cu(s) | Anoda (+): 2H₂O → O₂(g)↑ + 4H⁺ + 4e⁻'
          : 'CuSO₄(aq) Siap Dielektrolisis — Nyalakan Catu Daya DC',
        reactionType: dcPowerOn ? 'Sel Elektrolisis Aktif (6 V DC)' : 'Siap Elektrolisis',
        solutionColorHex: dcPowerOn ? '#38bdf8' : '#0284c7',
        solutionOpacity: dcPowerOn ? 0.56 : 0.72,
        ph: dcPowerOn ? 3.1 : 4.5,
        temperatureC: 25 + (dcPowerOn ? 4 : 0),
        deltaTempC: dcPowerOn ? 4 : 0,
        gasType: dcPowerOn ? 'Uap Air' : 'None',
        gasIntensity: dcPowerOn ? 0.65 : 0,
        precipitateName: dcPowerOn ? 'Endapan Logam Tembaga (Cu) pada Katoda (-)' : null,
        precipitateColorHex: dcPowerOn ? '#b45309' : null,
        precipitateIntensity: dcPowerOn ? 0.55 : 0,
        flameGlowColor: null,
        observations: dcPowerOn
          ? [
              'Arus listrik DC 6V mengalir dari anoda ke katoda melalui larutan CuSO₄.',
              'Ion Cu²⁺ tereduksi di katoda (-) membentuk lapisan endapan tembaga merah kecokelatan.',
              'Pada anoda (+) inert (karbon), air teroksidasi melepas gelembung gas O₂ dan ion H⁺ (larutan menjadi asam, pH ~3,1).',
            ]
          : [
              'Elektrode grafit tercelup dalam larutan biru CuSO₄ 0,5 M.',
              'Klik sakelar Catu Daya DC ON pada alat atau toolbar untuk memulai elektrolisis.',
            ],
        safetyNote: 'Pastikan kabel kutub positif (+) terhubung ke anoda dan kutub negatif (-) ke katoda sebelum menyalakan daya.',
      };
    }

    if (has('nacl_aq') || has('ki')) {
      const isKi = has('ki') && !has('nacl_aq');
      const hasPP = has('phenolphthalein');
      return {
        hasReaction: dcPowerOn,
        title: isKi
          ? 'Elektrolisis Larutan KI (Elektrode Grafit)'
          : 'Elektrolisis Larutan NaCl (Elektrode Grafit)',
        equation: dcPowerOn
          ? isKi
            ? 'Katoda (-): 2H₂O + 2e⁻ → H₂(g)↑ + 2OH⁻ | Anoda (+): 2I⁻ → I₂(aq) + 2e⁻'
            : 'Katoda (-): 2H₂O + 2e⁻ → H₂(g)↑ + 2OH⁻ | Anoda (+): 2Cl⁻ → Cl₂(g)↑ + 2e⁻'
          : `${isKi ? 'KI(aq)' : 'NaCl(aq)'} Siap Dielektrolisis — Nyalakan Catu Daya DC`,
        reactionType: dcPowerOn ? 'Sel Elektrolisis Aktif (6 V DC)' : 'Siap Elektrolisis',
        solutionColorHex: dcPowerOn
          ? hasPP
            ? '#ec4899'
            : isKi
              ? '#d97706'
              : '#bae6fd'
          : '#e2e8f0',
        solutionOpacity: dcPowerOn ? (hasPP || isKi ? 0.68 : 0.48) : 0.44,
        ph: dcPowerOn ? 12.2 : 7.0,
        temperatureC: 25 + (dcPowerOn ? 3 : 0),
        deltaTempC: dcPowerOn ? 3 : 0,
        gasType: dcPowerOn ? 'H2' : 'None',
        gasIntensity: dcPowerOn ? 0.85 : 0,
        precipitateName: null,
        precipitateColorHex: null,
        precipitateIntensity: 0,
        flameGlowColor: null,
        observations: dcPowerOn
          ? [
              'Di katoda (-), air tereduksi menghasilkan gelembung gas H₂ dan ion OH⁻ bersifat basa (pH 12,2).',
              hasPP
                ? 'Indikator Fenolftalein berubah menjadi merah muda-magenta terang menandakan terbentuknya basa OH⁻ di katoda.'
                : isKi
                  ? 'Di anoda (+), ion I⁻ teroksidasi membentuk larutan I₂ berwarna kuning-cokelat keemasan.'
                  : 'Di anoda (+), ion Cl⁻ teroksidasi menghasilkan gelembung gas klorin (Cl₂).',
            ]
          : [
              `Larutan elektrolit ${isKi ? 'KI 0,5 M' : 'NaCl 1,0 M'} siap dielektrolisis.`,
              'Tambahkan indikator PP bila ingin mengamati pembentukan basa OH⁻, lalu nyalakan Catu Daya DC.',
            ],
        safetyNote: 'Praktikum elektrolisis halida menghasilkan gas Cl₂/H₂ dalam jumlah kecil; pastikan ventilasi ruang memadai.',
      };
    }
  }

  // 0B. Interactive Burette Titration Volume Curve (apparatus === 'titration')
  if (apparatus === 'titration' && has('naoh') && has('hcl')) {
    const hasPP = has('phenolphthalein');
    const reachedEquivalence = titrationMl >= 25;
    const partialPh = reachedEquivalence
      ? Math.max(1.8, 7.0 - (titrationMl - 25) * 0.2)
      : Number((13.0 - (titrationMl / 25) * 4.8).toFixed(1));
    return {
      hasReaction: reachedEquivalence || titrationMl > 0,
      title: 'Titrasi Asam–Basa dengan Buret (HCl → NaOH)',
      equation: 'NaOH(aq) + HCl(aq) → NaCl(aq) + H₂O(l)',
      reactionType: reachedEquivalence
        ? 'Titik Ekivalen Tercapai (Netral)'
        : 'Proses Titrasi Buret Berlangsung',
      solutionColorHex: hasPP
        ? reachedEquivalence
          ? '#e0f2fe'
          : titrationMl >= 20
            ? '#f9a8d4'
            : '#ec4899'
        : '#e0f2fe',
      solutionOpacity: hasPP && !reachedEquivalence ? 0.68 : 0.45,
      ph: partialPh,
      temperatureC: 25 + Math.round((Math.min(25, titrationMl) / 25) * 9),
      deltaTempC: Math.round((Math.min(25, titrationMl) / 25) * 9),
      gasType: 'None',
      gasIntensity: 0,
      precipitateName: null,
      precipitateColorHex: null,
      precipitateIntensity: 0,
      flameGlowColor: null,
      observations: [
        `Volume titran HCl dari buret: ${titrationMl.toFixed(1)} mL (Titik ekivalen pada 25,0 mL).`,
        reachedEquivalence
          ? 'Titik akhir titrasi tercapai! Warna magenta fenolftalein tepat memudar menjadi bening (pH ≤ 7,0).'
          : 'Buka/klik kran buret untuk meneteskan titran HCl ke dalam labu Erlenmeyer hingga warna PP tepat hilang.',
      ],
      safetyNote: 'Amati perubahan warna larutan di atas alas putih agar titik ekivalen terdeteksi akurat.',
    };
  }

  if (apparatus === 'titration' && has('kmno4') && has('fe') && (has('hcl') || has('h2o'))) {
    const excessPermanganate = titrationMl >= 28;
    return {
      hasReaction: true,
      title: 'Titrasi Redoks Permanganometri (KMnO₄ → Fe²⁺)',
      equation: 'MnO₄⁻(aq) + 5Fe²⁺(aq) + 8H⁺(aq) → Mn²⁺(aq) + 5Fe³⁺(aq) + 4H₂O(l)',
      reactionType: excessPermanganate
        ? 'Titik Akhir Titrasi Redoks'
        : 'Titrasi Permanganometri Berlangsung',
      solutionColorHex: excessPermanganate ? '#f0abfc' : '#fef3c7',
      solutionOpacity: excessPermanganate ? 0.62 : 0.48,
      ph: 1.6,
      temperatureC: 29,
      deltaTempC: 4,
      gasType: 'None',
      gasIntensity: 0,
      precipitateName: null,
      precipitateColorHex: null,
      precipitateIntensity: 0,
      flameGlowColor: null,
      observations: [
        `Volume titran KMnO₄ dari buret: ${titrationMl.toFixed(1)} mL (Titik akhir pada ~28,0 mL).`,
        excessPermanganate
          ? 'Semua Fe²⁺ telah teroksidasi; satu tetes berlebih KMnO₄ memberi warna merah muda-ungu stabil (titik akhir).'
          : 'Tetesan KMnO₄ ungu dari buret langsung direduksi oleh Fe²⁺ menjadi Mn²⁺ yang bening/kuning pucat.',
      ],
      safetyNote: 'Gunakan KMnO₄ sebagai auto-indikator pada titrasi redoks suasana asam.',
    };
  }

  // 1. Sodium + Water (or any aqueous solution) -> Violent exothermic reaction with H2 gas
  if (has('na') && (has('h2o') || has('hcl') || has('naoh') || has('cuso4') || has('ch3cooh'))) {
    const hasPP = has('phenolphthalein');
    return {
      hasReaction: true,
      title: 'Reaksi Logam Natrium dengan Air',
      equation: '2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)↑ + Kalor',
      reactionType: 'Redoks Eksotermik Kuat',
      solutionColorHex: hasPP ? '#ec4899' : '#e0f2fe',
      solutionOpacity: hasPP ? 0.72 : 0.48,
      ph: 13.4,
      temperatureC: baseTemp + 42,
      deltaTempC: 42,
      gasType: 'H2',
      gasIntensity: 0.95,
      precipitateName: null,
      precipitateColorHex: null,
      precipitateIntensity: 0,
      flameGlowColor: '#f59e0b',
      observations: [
        'Logam natrium meleleh menjadi bola keperakan dan bergerak cepat di permukaan air.',
        'Gas hidrogen (H₂) dilepaskan dengan cepat disertai percikan nyala kuning khas natrium.',
        'Suhu larutan melonjak drastis (+42 °C) karena reaksi bersifat sangat eksotermik.',
        hasPP
          ? 'Larutan berubah menjadi merah muda-magenta pekat menandakan terbentuknya basa NaOH (pH 13,4).'
          : 'Larutan menjadi sangat basa (pH 13,4) akibat terbentuknya NaOH.',
      ],
      safetyNote: 'Reaksi sangat eksotermik; gunakan potongan Na berukuran sangat kecil dan pelindung wajah.',
    };
  }

  // 2. Golden Rain: KI + Pb(NO3)2 -> PbI2 yellow precipitate
  if (has('ki') && has('pbno3')) {
    return {
      hasReaction: true,
      title: 'Reaksi Pengendapan "Hujan Emas" (PbI₂)',
      equation: '2KI(aq) + Pb(NO₃)₂(aq) → PbI₂(s)↓ + 2KNO₃(aq)',
      reactionType: 'Metatesis / Pengendapan',
      solutionColorHex: burnerOn ? '#fde047' : '#fef08a',
      solutionOpacity: 0.65,
      ph: 6.2,
      temperatureC: baseTemp + 2,
      deltaTempC: 2,
      gasType: burnerOn ? 'Uap Air' : 'None',
      gasIntensity: burnerOn ? 0.45 : 0,
      precipitateName: 'Kristal Timbal(II) Iodida (PbI₂)',
      precipitateColorHex: '#eab308',
      precipitateIntensity: burnerOn ? 0.35 : 0.95,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Kedua larutan jernih langsung membentuk kabut kuning cerah saat bercampur.',
        burnerOn
          ? 'Pemanasan melarutkan sebagian kristal PbI₂; saat didinginkan akan mengkristal sebagai keping emas berkilau.'
          : 'Terbentuk endapan padat kuning cerah PbI₂ yang perlahan mengendap di dasar gelas kimia.',
        isStirring
          ? 'Pengadukan menyebarkan partikel kristal kuning merata ke seluruh kolom cairan.'
          : 'Kristal PbI₂ turun perlahan menyerupai hujan emas.',
      ],
      safetyNote: 'Senyawa timbal bersifat toksik terhadap lingkungan; buang endapan pada wadah limbah logam berat.',
    };
  }

  // 3. Single Displacement: CuSO4 + Fe -> FeSO4 + Cu
  if (has('cuso4') && has('fe')) {
    return {
      hasReaction: true,
      title: 'Reaksi Pergeseran Tunggal Besi & Tembaga(II) Sulfat',
      equation: 'Fe(s) + CuSO₄(aq) → FeSO₄(aq) + Cu(s)↓',
      reactionType: 'Redoks (Pergeseran Tunggal)',
      solutionColorHex: '#6ee7b7',
      solutionOpacity: 0.58,
      ph: 4.8,
      temperatureC: baseTemp + 6,
      deltaTempC: 6,
      gasType: burnerOn ? 'Uap Air' : 'None',
      gasIntensity: burnerOn ? 0.4 : 0,
      precipitateName: 'Endapan Logam Tembaga (Cu)',
      precipitateColorHex: '#b45309',
      precipitateIntensity: 0.85,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Besi (E° = -0,44 V) mereduksi ion Cu²⁺ (E° = +0,34 V) menjadi logam tembaga.',
        'Warna biru pekat larutan CuSO₄ berangsur memudar menjadi hijau pucat khas ion Fe²⁺.',
        'Terbentuk endapan padat merah kecokelatan tembaga murni di dasar wadah dan permukaan serbuk besi.',
      ],
      safetyNote: 'Amati perubahan warna bertahap; aktifkan pengaduk magnetik untuk mempercepat kontak permukaan.',
    };
  }

  // 3.5. Magnesium + Acid (Laju Reaksi SMA Kelas XI)
  if (has('mg') && (has('hcl') || has('ch3cooh'))) {
    const isStrong = has('hcl');
    const rateIntensity = burnerOn ? 0.96 : isStrong ? 0.72 : 0.42;
    return {
      hasReaction: true,
      title: 'Laju Reaksi: Pita Magnesium + Asam',
      equation: isStrong
        ? 'Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)↑'
        : 'Mg(s) + 2CH₃COOH(aq) → Mg(CH₃COO)₂(aq) + H₂(g)↑',
      reactionType: 'Laju Reaksi (Teori Tumbukan)',
      solutionColorHex: has('btb') ? '#eab308' : '#e0f2fe',
      solutionOpacity: has('btb') ? 0.65 : 0.48,
      ph: isStrong ? 1.8 : 3.6,
      temperatureC: baseTemp + (isStrong ? 18 : 9),
      deltaTempC: isStrong ? 18 : 9,
      gasType: 'H2',
      gasIntensity: rateIntensity,
      precipitateName: burnerOn ? null : 'Sisa Pita Magnesium (Mg)',
      precipitateColorHex: '#cbd5e1',
      precipitateIntensity: burnerOn ? 0 : 0.4,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        burnerOn
          ? 'Pemanasan Bunsen menaikkan energi kinetik partikel sehingga frekuensi tumbukan efektif melonjak drastis.'
          : 'Gelembung gas hidrogen (H₂) terbentuk cepat di permukaan pita Mg (aktifkan Bunsen untuk membandingkan laju!).',
        isStrong
          ? 'Konsentrasi H⁺ tinggi dari HCl 1,0 M mempercepat pelarutan magnesium secara eksotermik (+18 °C).'
          : 'Asam lemah CH₃COOH menghasilkan gelembung H₂ lebih lambat dibanding HCl.',
      ],
      safetyNote: 'Gas H₂ mudah terbakar; pada praktikum nyata jauhkan nyala api langsung dari mulut tabung.',
    };
  }

  // 3.6. KMnO4 Redox Reduction (Kimia SMA Kelas XII)
  if (has('kmno4') && has('fe') && (has('hcl') || has('h2o') || has('ch3cooh'))) {
    return {
      hasReaction: true,
      title: 'Titrasi Redoks Kalium Permanganat',
      equation: 'MnO₄⁻(aq) + 5Fe²⁺(aq) + 8H⁺(aq) → Mn²⁺(aq) + 5Fe³⁺(aq) + 4H₂O(l)',
      reactionType: 'Redoks (Permanganometri)',
      solutionColorHex: has('hcl') ? '#fef3c7' : '#d9f99d',
      solutionOpacity: 0.52,
      ph: has('hcl') ? 1.6 : 5.4,
      temperatureC: baseTemp + 5,
      deltaTempC: 5,
      gasType: burnerOn ? 'Uap Air' : 'None',
      gasIntensity: burnerOn ? 0.4 : 0,
      precipitateName: 'Sisa Serbuk Besi',
      precipitateColorHex: '#64748b',
      precipitateIntensity: 0.3,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Warna ungu pekat ion permanganat (MnO₄⁻, biloks Mn = +7) langsung memudar menjadi kuning pucat/jernih (Mn²⁺, biloks +2).',
        'Besi teroksidasi melepaskan elektron sementara ion permanganat bertindak sebagai oksidator kuat dalam suasana asam.',
      ],
      safetyNote: 'KMnO₄ merupakan oksidator kuat yang dapat meninggalkan noda cokelat MnO₂ pada kulit.',
    };
  }

  // 3.7. NH4Cl Endothermic Dissolution & Salt Hydrolysis (Kimia SMA Kelas XI)
  if (has('nh4cl') && (has('h2o') || has('btb')) && !has('naoh')) {
    const hasBtb = has('btb');
    return {
      hasReaction: true,
      title: 'Pelarutan Endotermik & Hidrolisis NH₄Cl',
      equation: 'NH₄Cl(s) + H₂O(l) → NH₄⁺(aq) + Cl⁻(aq)   (NH₄⁺ + H₂O ⇌ NH₃ + H₃O⁺)',
      reactionType: 'Termokimia Endotermik & Hidrolisis',
      solutionColorHex: hasBtb ? '#eab308' : '#e0f2fe',
      solutionOpacity: hasBtb ? 0.68 : 0.46,
      ph: 5.1,
      temperatureC: Math.max(10, baseTemp - 11),
      deltaTempC: -11,
      gasType: burnerOn ? 'Uap Air' : 'None',
      gasIntensity: burnerOn ? 0.4 : 0,
      precipitateName: null,
      precipitateColorHex: null,
      precipitateIntensity: 0,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Pelarutan kristal NH₄Cl menyerap kalor dari lingkungan (ΔH = +14,8 kJ/mol), sehingga suhu termometer turun drastis (-11 °C).',
        hasBtb
          ? 'Ion NH₄⁺ terhidrolisis menghasilkan H₃O⁺ (pH 5,1), mengubah indikator Bromtimol Biru menjadi kuning asam.'
          : 'Hidrolisis kation NH₄⁺ dari basa lemah menjadikan larutan garam bersifat sedikit asam (pH 5,1).',
      ],
      safetyNote: 'Catat suhu awal air sebelum melarutkan padatan NH₄Cl untuk menghitung entalpi ΔH.',
    };
  }

  // 4. CuSO4 + NaOH -> Cu(OH)2 gelatinous blue precipitate
  if (has('cuso4') && has('naoh')) {
    return {
      hasReaction: true,
      title: 'Pengendapan Tembaga(II) Hidroksida',
      equation: 'CuSO₄(aq) + 2NaOH(aq) → Cu(OH)₂(s)↓ + Na₂SO₄(aq)',
      reactionType: 'Pengendapan Basa',
      solutionColorHex: burnerOn ? '#334155' : '#0ea5e9',
      solutionOpacity: 0.78,
      ph: 10.8,
      temperatureC: baseTemp + 4,
      deltaTempC: 4,
      gasType: burnerOn ? 'Uap Air' : 'None',
      gasIntensity: burnerOn ? 0.35 : 0,
      precipitateName: burnerOn ? 'Tembaga(II) Oksida Hitam (CuO)' : 'Tembaga(II) Hidroksida (Cu(OH)₂)',
      precipitateColorHex: burnerOn ? '#1e293b' : '#0284c7',
      precipitateIntensity: 0.9,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        burnerOn
          ? 'Pemanasan mendehidrasi endapan biru Cu(OH)₂ menjadi endapan hitam CuO + H₂O.'
          : 'Terbentuk endapan biru terang berbentuk gelatin Cu(OH)₂ tak larut di dalam gelas kimia.',
        'Larutan menjadi bersifat basa dengan pH sekitar 10,8.',
      ],
      safetyNote: 'Hindari kontak langsung dengan larutan NaOH pekat.',
    };
  }

  // 5. Silver Nitrate + HCl -> AgCl white precipitate
  if (has('agno3') && has('hcl')) {
    return {
      hasReaction: true,
      title: 'Pengendapan Perak Klorida (Uji Halida)',
      equation: 'AgNO₃(aq) + HCl(aq) → AgCl(s)↓ + HNO₃(aq)',
      reactionType: 'Pengendapan Halida',
      solutionColorHex: '#f1f5f9',
      solutionOpacity: 0.78,
      ph: 1.4,
      temperatureC: baseTemp + 3,
      deltaTempC: 3,
      gasType: 'None',
      gasIntensity: 0,
      precipitateName: 'Endapan Putih Perak Klorida (AgCl)',
      precipitateColorHex: '#ffffff',
      precipitateIntensity: 0.92,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Segera terbentuk endapan putih pekat seperti dadih susu dari Perak Klorida (AgCl).',
        'Nilai Ksp AgCl yang sangat kecil (1,8 × 10⁻¹⁰) membuat pengendapan berlangsung spontan.',
        'Larutan tetap sangat asam (pH 1,4) akibat terbentuknya asam nitrat (HNO₃).',
      ],
      safetyNote: 'AgNO₃ dapat meninggalkan noda gelap pada kulit jika terkena cahaya.',
    };
  }

  // 6. Effervescence: Acid (HCl or CH3COOH) + NaHCO3 -> CO2 bubbles
  if (has('nahco3') && (has('hcl') || has('ch3cooh'))) {
    const isHcl = has('hcl');
    return {
      hasReaction: true,
      title: 'Reaksi Efervesensi Asam & Bikarbonat',
      equation: isHcl
        ? 'NaHCO₃(s) + HCl(aq) → NaCl(aq) + H₂O(l) + CO₂(g)↑'
        : 'NaHCO₃(s) + CH₃COOH(aq) → CH₃COONa(aq) + H₂O(l) + CO₂(g)↑',
      reactionType: 'Asam–Karbonat (Endotermik)',
      solutionColorHex: has('phenolphthalein') ? '#fce7f3' : has('btb') ? '#10b981' : '#e0f2fe',
      solutionOpacity: 0.5,
      ph: isHcl ? 6.4 : 6.9,
      temperatureC: Math.max(12, baseTemp - 5),
      deltaTempC: -5,
      gasType: 'CO2',
      gasIntensity: 0.9,
      precipitateName: null,
      precipitateColorHex: null,
      precipitateIntensity: 0,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Terbentuk buih dan gelembung gas karbon dioksida (CO₂) secara deras dari dasar gelas.',
        'Reaksi menyerap kalor dari lingkungan (endotermik), menurunkan suhu larutan sebesar ~5 °C.',
        'pH larutan bergerak mendekati netral saat asam bereaksi dengan ion bikarbonat.',
      ],
      safetyNote: 'Pastikan wadah terbuka agar gas CO₂ dapat keluar bebas tanpa meningkatkan tekanan.',
    };
  }

  // 7. Acid-Base Neutralization: HCl or CH3COOH + NaOH
  if (has('naoh') && (has('hcl') || has('ch3cooh'))) {
    const isStrong = has('hcl');
    const hasPP = has('phenolphthalein');
    const hasBtb = has('btb');
    const netPh = isStrong ? 7.0 : 8.4;
    return {
      hasReaction: true,
      title: 'Reaksi Netralisasi Asam–Basa',
      equation: isStrong
        ? 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)'
        : 'CH₃COOH(aq) + NaOH(aq) → CH₃COONa(aq) + H₂O(l)',
      reactionType: 'Netralisasi Eksotermik',
      solutionColorHex: hasBtb
        ? isStrong
          ? '#10b981'
          : '#2563eb'
        : hasPP && !isStrong
          ? '#f472b6'
          : '#e0f2fe',
      solutionOpacity: (hasPP && !isStrong) || hasBtb ? 0.62 : 0.44,
      ph: netPh,
      temperatureC: baseTemp + 11,
      deltaTempC: 11,
      gasType: burnerOn ? 'Uap Air' : 'None',
      gasIntensity: burnerOn ? 0.4 : 0,
      precipitateName: null,
      precipitateColorHex: null,
      precipitateIntensity: 0,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Ion H⁺ dari asam bergabung dengan ion OH⁻ dari basa membentuk molekul air netral (H₂O).',
        'Suhu larutan meningkat +11 °C akibat entalpi netralisasi eksotermik (ΔH° = -57,3 kJ/mol).',
        hasPP
          ? isStrong
            ? 'Pada titik ekivalen pH 7,0, warna merah muda fenolftalein memudar menjadi jernih.'
            : 'Hidrolisis garam asetat menjaga pH ~8,4 sehingga indikator PP tetap berwarna merah muda lembut.'
          : hasBtb
            ? isStrong
              ? 'Indikator BTB berubah hijau tepat pada titik ekivalen netral (pH 7,0).'
              : 'Hidrolisis parsial basa (pH 8,4) mengubah indikator BTB menjadi biru.'
            : 'Terbentuk larutan garam jernih; tambahkan indikator PP atau BTB untuk mengamati titik ekivalen.',
      ],
      safetyNote: 'Pencampuran asam dan basa kuat menghasilkan panas; aduk perlahan.',
    };
  }

  // 8. Acid + Fe -> FeCl2 + H2 gas
  if (has('fe') && has('hcl')) {
    return {
      hasReaction: true,
      title: 'Korosi Logam Besi oleh Asam Klorida',
      equation: 'Fe(s) + 2HCl(aq) → FeCl₂(aq) + H₂(g)↑',
      reactionType: 'Redoks Logam + Asam',
      solutionColorHex: '#a7f3d0',
      solutionOpacity: 0.55,
      ph: 2.1,
      temperatureC: baseTemp + 7,
      deltaTempC: 7,
      gasType: 'H2',
      gasIntensity: burnerOn ? 0.85 : 0.55,
      precipitateName: 'Sisa Serbuk Besi',
      precipitateColorHex: '#475569',
      precipitateIntensity: 0.35,
      flameGlowColor: burnerOn ? '#38bdf8' : null,
      observations: [
        'Gelembung halus gas hidrogen (H₂) naik dari permukaan serbuk besi.',
        'Larutan berangsur berubah hijau pucat karena terbentuknya ion Fe²⁺.',
        burnerOn ? 'Pemanasan dengan Bunsen mempercepat laju pelepasan gas H₂.' : 'Reaksi berjalan stabil pada suhu ruang.',
      ],
      safetyNote: 'Gas H₂ mudah terbakar; jauhkan api terbuka pada skala laboratorium nyata.',
    };
  }

  // 9. Single reagent or non-reacting mixture (including PP & BTB indicator checks)
  const liquids = unique
    .map((id) => LAB_REAGENTS.find((r) => r.id === id))
    .filter(Boolean);

  const phValues = liquids
    .map((r) => r?.ph)
    .filter((p): p is number => p !== null && p !== undefined);

  const avgPh =
    phValues.length > 0
      ? Number((phValues.reduce((a, b) => a + b, 0) / phValues.length).toFixed(1))
      : 7.0;

  const hasPP = has('phenolphthalein');
  const hasBtb = has('btb');
  const isAlkaline = avgPh >= 8.2;
  const isAcidic = avgPh < 6.0;

  let colorHex = '#dbeafe';
  let opacity = 0.45;
  if (hasBtb) {
    colorHex = isAcidic ? '#eab308' : avgPh > 7.6 ? '#2563eb' : '#10b981';
    opacity = 0.72;
  } else if (hasPP && isAlkaline) {
    colorHex = '#ec4899';
    opacity = 0.72;
  } else if (has('kmno4')) {
    colorHex = '#7e22ce';
    opacity = 0.82;
  } else if (has('cuso4')) {
    colorHex = '#0284c7';
    opacity = 0.72;
  } else if (has('ch3cooh')) {
    colorHex = '#fef9c3';
    opacity = 0.45;
  }

  const solidReagent = liquids.find((r) => r?.state === 'Padatan');

  return {
    hasReaction: false,
    title:
      liquids.length === 1
        ? `Sampel Tunggal: ${liquids[0]?.name}`
        : hasBtb
          ? `Uji Indikator BTB (pH ${avgPh})`
          : 'Campuran Fisika (Belum Ada Reaksi Kimia)',
    equation: liquids.map((l) => l?.formula).join(' + '),
    reactionType: hasBtb
      ? 'Uji Indikator BTB'
      : hasPP && isAlkaline
        ? 'Uji Indikator Basa'
        : 'Campuran Larutan',
    solutionColorHex: colorHex,
    solutionOpacity: opacity,
    ph: avgPh,
    temperatureC: burnerOn ? 96 : 25,
    deltaTempC: burnerOn ? 71 : 0,
    gasType: burnerOn ? 'Uap Air' : 'None',
    gasIntensity: burnerOn ? 0.55 : 0,
    precipitateName: solidReagent ? solidReagent.name : null,
    precipitateColorHex: solidReagent ? solidReagent.colorHex : null,
    precipitateIntensity: solidReagent ? 0.5 : 0,
    flameGlowColor: burnerOn ? '#38bdf8' : null,
    observations: [
      hasBtb
        ? isAcidic
          ? `Indikator Bromtimol Biru berubah kuning cerah menandakan larutan bersifat asam (pH ${avgPh}).`
          : avgPh > 7.6
            ? `Indikator Bromtimol Biru berubah biru menandakan larutan bersifat basa (pH ${avgPh}).`
            : `Indikator Bromtimol Biru berwarna hijau zamrud pada kondisi netral (pH ${avgPh}).`
        : hasPP && isAlkaline
          ? `Indikator fenolftalein berubah menjadi magenta cerah karena larutan bersifat basa (pH ${avgPh}).`
          : 'Campuran berada dalam kesetimbangan fisika tanpa pembentukan produk baru.',
      burnerOn
        ? 'Pembakar Bunsen memanaskan wadah hingga mendekati titik didih (terlihat uap air).'
        : 'Tambahkan pasangan reagen Kimia SMA (mis. Mg + HCl, KMnO₄ + Fe + HCl, atau H₂O + NH₄Cl).',
    ],
    safetyNote: 'Catat pH dan suhu sebelum menambahkan reagen kedua.',
  };
}
