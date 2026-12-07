export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'halogen'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export type ElementPhase = 'Padat' | 'Cair' | 'Gas';

export interface ChemicalElement {
  atomicNumber: number;
  symbol: string;
  name: string;
  latinName: string;
  atomicMass: number;
  category: ElementCategory;
  period: number;
  group: number;
  gridRow: number;
  gridCol: number;
  phase: ElementPhase;
  meltingPointK: number | null;
  boilingPointK: number | null;
  density: number | null; // g/cm^3 (or g/L for gases at STP)
  atomicRadiusPm: number | null;
  shells: number[];
  electronConfiguration: string;
  valenceElectrons: number;
  electronegativity: number | null;
  ionizationEnergyKjMol: number | null;
  oxidationStates: string;
  appearance: string;
  reactivityDesc: string;
  uses: string;
  cpkColor: string;
}

export type BondType =
  | 'Ionik'
  | 'Kovalen Polar'
  | 'Kovalen Nonpolar'
  | 'Ikatan Logam'
  | 'Tidak Bereaksi';

export type MolecularShapeKey =
  | 'ionic-lattice'
  | 'linear-diatomic'
  | 'linear-triatomic'
  | 'bent'
  | 'bent-trigonal'
  | 'trigonal-planar'
  | 'trigonal-pyramidal'
  | 'tetrahedral'
  | 'trigonal-bipyramidal'
  | 'octahedral'
  | 'metallic-grid'
  | 'none';

export interface AtomicBondAnalysis {
  elementA: ChemicalElement;
  elementB: ChemicalElement;
  bondType: BondType;
  electronegativityDiff: number | null;
  formula: string;
  equation: string;
  countA: number;
  countB: number;
  electronsTransferredOrShared: number;
  enthalpyLabel: string;
  isExothermic: boolean;
  molecularShapeKey: MolecularShapeKey;
  vseprNotation: string;
  bondingPairs: number;
  lonePairsOnCenter: number;
  electronDomainGeometry: string;
  molecularGeometryName: string;
  bondAngleLabel: string;
  hybridization: string;
  summary: string;
  steps: string[];
}

export interface AtomicReactionPreset {
  id: string;
  title: string;
  formula: string;
  equation: string;
  bondType: BondType;
  elementASymbol: string;
  elementBSymbol: string;
  countA: number;
  countB: number;
  electronsInvolved: number;
  enthalpyKj: number;
  vseprOverride?: {
    molecularShapeKey: MolecularShapeKey;
    vseprNotation: string;
    bondingPairs: number;
    lonePairsOnCenter: number;
    electronDomainGeometry: string;
    molecularGeometryName: string;
    bondAngleLabel: string;
    hybridization: string;
  };
  description: string;
  steps: string[];
}

export type ReagentState = 'Cairan' | 'Padatan' | 'Indikator';

export interface LabReagent {
  id: string;
  name: string;
  formula: string;
  state: ReagentState;
  colorHex: string;
  opacity: number;
  ph: number | null;
  molarity: string;
  description: string;
}

export type SmaGradeLevel = 'Kelas X' | 'Kelas XI' | 'Kelas XII';

export type LabApparatusType = 'beaker' | 'titration' | 'electrolysis' | 'calorimeter';

export interface LabExperimentPreset {
  id: string;
  title: string;
  gradeLevel: SmaGradeLevel;
  topic: string;
  apparatus: LabApparatusType;
  equipmentLabels: string[];
  reagentIds: string[];
  recommendedHeat: boolean;
  recommendedStir: boolean;
  objective: string;
  procedureSteps: string[];
  safetyRule: string;
  observationTarget: string;
}

export interface LabReactionResult {
  hasReaction: boolean;
  title: string;
  equation: string;
  reactionType: string;
  solutionColorHex: string;
  solutionOpacity: number;
  ph: number;
  temperatureC: number;
  deltaTempC: number;
  gasType: 'H2' | 'CO2' | 'Uap Air' | 'None';
  gasIntensity: number; // 0 to 1
  precipitateName: string | null;
  precipitateColorHex: string | null;
  precipitateIntensity: number; // 0 to 1
  flameGlowColor: string | null;
  observations: string[];
  safetyNote: string;
}
