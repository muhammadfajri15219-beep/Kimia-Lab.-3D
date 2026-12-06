import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENTS_BY_SYMBOL } from '../data/elements';
import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import {
  analyzeAtomicBond,
  calculateAtomCameraDistance,
  evaluateLabMixture,
  kelvinToCelsius,
  verifyPeriodicTableData,
} from './chemistryEngine';
import { evaluateQuizResults } from './quizEngine';

test('all 118 elements have valid shells summing to atomic number and unique grid positions', () => {
  const result = verifyPeriodicTableData(ELEMENTS);
  assert.equal(result.valid, true, result.errors.join('\n'));
});

test('kelvinToCelsius converts freezing/boiling points accurately', () => {
  assert.equal(kelvinToCelsius(273.15), 0);
  assert.equal(kelvinToCelsius(373.15), 100);
  assert.equal(kelvinToCelsius(null), null);
});

test('analyzeAtomicBond detects ionic bond for Na + Cl and lattice geometry', () => {
  const na = ELEMENTS_BY_SYMBOL['Na'];
  const cl = ELEMENTS_BY_SYMBOL['Cl'];
  const analysis = analyzeAtomicBond(na, cl);
  assert.equal(analysis.bondType, 'Ionik');
  assert.equal(analysis.formula, 'NaCl');
  assert.equal(analysis.electronsTransferredOrShared, 1);
  assert.equal(analysis.molecularShapeKey, 'ionic-lattice');
});

test('analyzeAtomicBond detects covalent polar bond and bent VSEPR geometry (AX2E2) for H + O', () => {
  const h = ELEMENTS_BY_SYMBOL['H'];
  const o = ELEMENTS_BY_SYMBOL['O'];
  const analysis = analyzeAtomicBond(h, o);
  assert.equal(analysis.bondType, 'Kovalen Polar');
  assert.equal(analysis.formula, 'H₂O');
  assert.equal(analysis.molecularShapeKey, 'bent');
  assert.equal(analysis.vseprNotation, 'AX₂E₂');
  assert.equal(analysis.bondingPairs, 2);
  assert.equal(analysis.lonePairsOnCenter, 2);
  assert.equal(analysis.electronDomainGeometry, 'Tetrahedral');
  assert.equal(analysis.bondAngleLabel, '104,5°');
});

test('analyzeAtomicBond computes exact VSEPR domains for BF3 (AX3), NH3 (AX3E), SO2 (AX2E), CO2 (AX2), CH4 (AX4), and inert He + O', () => {
  const b = ELEMENTS_BY_SYMBOL['B'];
  const f = ELEMENTS_BY_SYMBOL['F'];
  const bf3 = analyzeAtomicBond(b, f);
  assert.equal(bf3.formula, 'BF₃');
  assert.equal(bf3.molecularShapeKey, 'trigonal-planar');
  assert.equal(bf3.vseprNotation, 'AX₃');
  assert.equal(bf3.bondingPairs, 3);
  assert.equal(bf3.lonePairsOnCenter, 0);
  assert.equal(bf3.bondAngleLabel, '120°');

  const n = ELEMENTS_BY_SYMBOL['N'];
  const h = ELEMENTS_BY_SYMBOL['H'];
  const nh3 = analyzeAtomicBond(n, h);
  assert.equal(nh3.molecularShapeKey, 'trigonal-pyramidal');
  assert.equal(nh3.vseprNotation, 'AX₃E');
  assert.equal(nh3.bondingPairs, 3);
  assert.equal(nh3.lonePairsOnCenter, 1);
  assert.equal(nh3.bondAngleLabel, '107°');

  const s = ELEMENTS_BY_SYMBOL['S'];
  const o = ELEMENTS_BY_SYMBOL['O'];
  const so2 = analyzeAtomicBond(s, o);
  assert.equal(so2.molecularShapeKey, 'bent-trigonal');
  assert.equal(so2.vseprNotation, 'AX₂E');
  assert.equal(so2.bondingPairs, 2);
  assert.equal(so2.lonePairsOnCenter, 1);
  assert.equal(so2.bondAngleLabel, '~119°');

  const c = ELEMENTS_BY_SYMBOL['C'];
  const co2 = analyzeAtomicBond(c, o);
  assert.equal(co2.molecularShapeKey, 'linear-triatomic');
  assert.equal(co2.vseprNotation, 'AX₂');
  assert.equal(co2.lonePairsOnCenter, 0);
  assert.equal(co2.bondAngleLabel, '180°');

  const ch4 = analyzeAtomicBond(c, h);
  assert.equal(ch4.molecularShapeKey, 'tetrahedral');
  assert.equal(ch4.vseprNotation, 'AX₄');
  assert.equal(ch4.bondAngleLabel, '109,5°');

  const he = ELEMENTS_BY_SYMBOL['He'];
  const inert = analyzeAtomicBond(he, o);
  assert.equal(inert.bondType, 'Tidak Bereaksi');
  assert.equal(inert.electronsTransferredOrShared, 0);
  assert.equal(inert.molecularShapeKey, 'none');
});

test('evaluateLabMixture produces golden PbI2 precipitate for KI + Pb(NO3)2', () => {
  const res = evaluateLabMixture(['ki', 'pbno3'], false, false);
  assert.equal(res.hasReaction, true);
  assert.match(res.equation, /PbI₂/);
  assert.equal(res.precipitateColorHex, '#eab308');
  assert.ok(res.precipitateIntensity > 0.5);
});

test('evaluateLabMixture produces exothermic H2 gas and alkaline magenta with Na + H2O + PP', () => {
  const res = evaluateLabMixture(['h2o', 'na', 'phenolphthalein'], false, false);
  assert.equal(res.hasReaction, true);
  assert.equal(res.gasType, 'H2');
  assert.ok(res.deltaTempC > 20);
  assert.equal(res.solutionColorHex, '#ec4899');
  assert.ok(res.ph > 12);
});

test('evaluateLabMixture produces endothermic CO2 gas for CH3COOH + NaHCO3', () => {
  const res = evaluateLabMixture(['ch3cooh', 'nahco3'], false, true);
  assert.equal(res.hasReaction, true);
  assert.equal(res.gasType, 'CO2');
  assert.ok(res.deltaTempC < 0);
});

test('calculateAtomCameraDistance scales smoothly with shells', () => {
  assert.ok(calculateAtomCameraDistance(1) < calculateAtomCameraDistance(7));
});

test('all quiz questions have 4 options and valid correctIndex', () => {
  assert.ok(QUIZ_QUESTIONS.length >= 10);
  for (const q of QUIZ_QUESTIONS) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
    assert.ok(q.explanation.length > 10);
  }
});

test('evaluateQuizResults computes exact scorePercent and topic breakdown', () => {
  const allCorrect: Record<string, number> = {};
  for (const q of QUIZ_QUESTIONS) {
    allCorrect[q.id] = q.correctIndex;
  }
  const summary = evaluateQuizResults(QUIZ_QUESTIONS, allCorrect);
  assert.equal(summary.scorePercent, 100);
  assert.equal(summary.correctCount, QUIZ_QUESTIONS.length);
  assert.equal(summary.breakdown.length, 3);
});

test('evaluateLabMixture produces exothermic H2 rate boost with Mg + HCl and Bunsen heat', () => {
  const cool = evaluateLabMixture(['mg', 'hcl'], false, true);
  const hot = evaluateLabMixture(['mg', 'hcl'], true, true);
  assert.equal(cool.hasReaction, true);
  assert.equal(cool.gasType, 'H2');
  assert.ok(hot.gasIntensity > cool.gasIntensity);
});

test('evaluateLabMixture models endothermic dissolution and acidic BTB color for NH4Cl + H2O', () => {
  const res = evaluateLabMixture(['h2o', 'nh4cl', 'btb'], false, true);
  assert.equal(res.hasReaction, true);
  assert.ok(res.deltaTempC < -5);
  assert.ok(res.ph < 6);
  assert.equal(res.solutionColorHex, '#eab308');
});

test('evaluateLabMixture decolorizes purple KMnO4 during Fe + HCl redox titration', () => {
  const res = evaluateLabMixture(['kmno4', 'fe', 'hcl'], false, true);
  assert.equal(res.hasReaction, true);
  assert.match(res.equation, /MnO₄⁻/);
  assert.notEqual(res.solutionColorHex, '#7e22ce');
});

test('evaluateLabMixture models CuSO4 electrolysis and NaOH+PP titration equivalence volume', () => {
  const elecOff = evaluateLabMixture(['cuso4'], false, false, {
    apparatus: 'electrolysis',
    dcPowerOn: false,
  });
  const elecOn = evaluateLabMixture(['cuso4'], false, false, {
    apparatus: 'electrolysis',
    dcPowerOn: true,
  });
  assert.equal(elecOff.hasReaction, false);
  assert.equal(elecOn.hasReaction, true);
  assert.ok(elecOn.precipitateName?.includes('Tembaga'));

  const beforeEq = evaluateLabMixture(['naoh', 'phenolphthalein', 'hcl'], false, true, {
    apparatus: 'titration',
    titrationMl: 10,
  });
  const atEq = evaluateLabMixture(['naoh', 'phenolphthalein', 'hcl'], false, true, {
    apparatus: 'titration',
    titrationMl: 25,
  });
  assert.equal(beforeEq.solutionColorHex, '#ec4899');
  assert.equal(atEq.solutionColorHex, '#e0f2fe');
  assert.equal(atEq.ph, 7.0);
});


