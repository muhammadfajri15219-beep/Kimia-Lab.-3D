import React, { useMemo, useState } from 'react';
import { ELEMENTS, ELEMENTS_BY_SYMBOL } from '../data/elements';
import { ATOMIC_REACTION_PRESETS } from '../data/reactions';
import { AtomicBondAnalysis, ChemicalElement } from '../types/chemistry';
import { analyzeAtomicBond } from '../utils/chemistryEngine';
import { ReactionSimulator3D, ReactionViewMode } from './ReactionSimulator3D';
import { Atom, Shapes } from 'lucide-react';

interface ReactionLabViewProps {
  initialElement?: ChemicalElement;
}

export const ReactionLabView: React.FC<ReactionLabViewProps> = ({ initialElement }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(
    initialElement ? null : 'nacl'
  );
  const [symbolA, setSymbolA] = useState<string>(initialElement?.symbol ?? 'Na');
  const [symbolB, setSymbolB] = useState<string>(
    initialElement?.symbol === 'Cl' ? 'Na' : 'Cl'
  );
  const [progress, setProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ReactionViewMode>('reaction');

  const elementA = ELEMENTS_BY_SYMBOL[symbolA] ?? ELEMENTS_BY_SYMBOL['Na'];
  const elementB = ELEMENTS_BY_SYMBOL[symbolB] ?? ELEMENTS_BY_SYMBOL['Cl'];

  const activePreset = useMemo(
    () => ATOMIC_REACTION_PRESETS.find((p) => p.id === selectedPresetId) ?? null,
    [selectedPresetId]
  );

  const analysis: AtomicBondAnalysis = useMemo(() => {
    if (activePreset) {
      const base = analyzeAtomicBond(
        ELEMENTS_BY_SYMBOL[activePreset.elementASymbol],
        ELEMENTS_BY_SYMBOL[activePreset.elementBSymbol]
      );
      return {
        ...base,
        bondType: activePreset.bondType,
        formula: activePreset.formula,
        equation: activePreset.equation,
        countA: activePreset.countA,
        countB: activePreset.countB,
        electronsTransferredOrShared: activePreset.electronsInvolved,
        enthalpyLabel: `ΔH° = ${activePreset.enthalpyKj} kJ/mol`,
        isExothermic: activePreset.enthalpyKj < 0,
        ...(activePreset.vseprOverride ?? {}),
        summary: activePreset.description,
        steps: activePreset.steps,
      };
    }
    return analyzeAtomicBond(elementA, elementB);
  }, [activePreset, elementA, elementB]);

  const handleSelectPreset = (presetId: string) => {
    const preset = ATOMIC_REACTION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(presetId);
    setSymbolA(preset.elementASymbol);
    setSymbolB(preset.elementBSymbol);
    setProgress(viewMode === 'geometry' ? 1 : 0);
    setIsPlaying(viewMode === 'reaction');
  };

  const handleCustomChange = (nextA: string, nextB: string) => {
    setSelectedPresetId(null);
    setSymbolA(nextA);
    setSymbolB(nextB);
    setProgress(viewMode === 'geometry' ? 1 : 0);
    setIsPlaying(viewMode === 'reaction');
  };

  const handleTogglePlay = () => {
    if (!isPlaying && progress >= 0.99) {
      setProgress(0);
    }
    setIsPlaying((p) => !p);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setProgress(0);
  };

  const handleModeChange = (nextMode: ReactionViewMode) => {
    setViewMode(nextMode);
    if (nextMode === 'geometry') {
      setIsPlaying(false);
    }
  };

  const activeStepIndex = Math.min(
    analysis.steps.length - 1,
    Math.floor(progress * analysis.steps.length)
  );

  return (
    <section className="mx-auto h-full max-w-[1600px] px-4 sm:px-5 py-2.5 flex flex-col min-h-0 gap-2.5">
      {/* Compact Header Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 text-3d-light">
            Studio Reaksi &amp; Geometri VSEPR 4D
          </h1>

          <div
            role="group"
            aria-label="Mode tampilan simulasi atom dan geometri VSEPR"
            className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200"
          >
            <button
              type="button"
              onClick={() => handleModeChange('reaction')}
              aria-pressed={viewMode === 'reaction'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'reaction'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Atom className="w-3.5 h-3.5" />
              Simulasi Reaksi
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('geometry')}
              aria-pressed={viewMode === 'geometry'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'geometry'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shapes className="w-3.5 h-3.5" />
              Visualize Molecular Geometry
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 font-mono">
          <span className="font-semibold text-sky-700">{analysis.equation}</span>
          <span aria-hidden="true">·</span>
          <span>{analysis.bondType}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-purple-700">
            VSEPR {analysis.vseprNotation}: {analysis.molecularGeometryName} ({analysis.bondAngleLabel})
          </span>
        </div>
      </div>

      {/* Main 1-Screen Split Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Left: 3D Stage (fills height) + Compact 4-Step Mechanism Strip */}
        <div className="xl:col-span-8 h-full min-h-0 flex flex-col gap-2.5">
          <div className="flex-1 min-h-[280px]">
            <ReactionSimulator3D
              analysis={analysis}
              progress={progress}
              isPlaying={isPlaying}
              viewMode={viewMode}
              onViewModeChange={handleModeChange}
              onProgressChange={setProgress}
              onTogglePlay={handleTogglePlay}
              onReset={handleReset}
              fillHeight
            />
          </div>

          {/* Compact Step-by-step Mechanism & VSEPR Strip */}
          <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Mekanisme &amp; Teori VSEPR {analysis.formula}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                <span className="text-purple-700 font-semibold">
                  Notasi: {analysis.vseprNotation}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-sky-700 font-semibold">
                  Domain: {analysis.electronDomainGeometry}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-emerald-700 font-semibold">
                  PEI: {analysis.bondingPairs}
                </span>
                <span className="text-slate-400">·</span>
                <span
                  className={
                    analysis.lonePairsOnCenter > 0
                      ? 'text-amber-700 font-semibold'
                      : 'text-slate-600'
                  }
                >
                  PEB: {analysis.lonePairsOnCenter}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-700">Sudut: {analysis.bondAngleLabel}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-700">Hibridisasi: {analysis.hybridization}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600">
                  ΔEN:{' '}
                  {analysis.electronegativityDiff !== null
                    ? analysis.electronegativityDiff.toFixed(2)
                    : '—'}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-snug line-clamp-2">{analysis.summary}</p>

            <ol className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {analysis.steps.map((stepText, idx) => {
                const isCurrent = idx === activeStepIndex;
                return (
                  <li
                    key={idx}
                    className={`rounded-lg border p-2 text-[11px] leading-snug transition-colors ${
                      isCurrent
                        ? 'border-sky-500 bg-sky-50/70 text-slate-900'
                        : 'border-slate-200 bg-slate-50/50 text-slate-600'
                    }`}
                  >
                    <span className="font-mono font-semibold text-sky-700 mr-1">0{idx + 1}.</span>
                    {stepText}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Right: Reaction Presets & Custom Element Pair Builder */}
        <aside className="xl:col-span-4 h-full min-h-0 flex flex-col gap-2">
          {/* 2x4 VSEPR & Bond Presets Grid */}
          <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Reaksi &amp; Geometri VSEPR
              </h2>
              <span className="text-[10px] font-mono text-slate-500">
                {ATOMIC_REACTION_PRESETS.length} Model
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ATOMIC_REACTION_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`btn-3d rounded-lg border p-1.5 text-left cursor-pointer ${
                      active
                        ? 'border-sky-600 border-b-sky-800 bg-sky-50'
                        : 'border-slate-200 border-b-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-slate-900 truncate">
                      {preset.title}
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <span className="font-mono text-[10px] text-slate-600 truncate">
                        {preset.formula}
                        {preset.vseprOverride ? ` · ${preset.vseprOverride.vseprNotation}` : ''}
                      </span>
                      <span className="text-[10px] font-medium text-sky-700 whitespace-nowrap">
                        {preset.bondType}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Pair Builder */}
          <div className="flex-1 min-h-0 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 flex flex-col justify-between gap-2">
            <div className="space-y-2">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Uji Pasangan Atom Bebas
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Pilih dua unsur untuk memprediksi ikatan &amp; geometri VSEPR 3D.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                <div>
                  <label
                    htmlFor="atom-a-select"
                    className="block text-[11px] font-semibold text-slate-700 mb-0.5"
                  >
                    Atom Pertama (Reaktan A)
                  </label>
                  <select
                    id="atom-a-select"
                    value={symbolA}
                    onChange={(e) => handleCustomChange(e.target.value, symbolB)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    {ELEMENTS.map((el) => (
                      <option key={el.atomicNumber} value={el.symbol}>
                        {el.atomicNumber}. {el.name} ({el.symbol}) — Valensi {el.valenceElectrons}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="atom-b-select"
                    className="block text-[11px] font-semibold text-slate-700 mb-0.5"
                  >
                    Atom Kedua (Reaktan B)
                  </label>
                  <select
                    id="atom-b-select"
                    value={symbolB}
                    onChange={(e) => handleCustomChange(symbolA, e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    {ELEMENTS.map((el) => (
                      <option key={el.atomicNumber} value={el.symbol}>
                        {el.atomicNumber}. {el.name} ({el.symbol}) — Valensi {el.valenceElectrons}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-700 space-y-1">
              <div className="flex justify-between">
                <span>
                  ΔEN ({elementA.symbol}: {elementA.electronegativity ?? '—'} · {elementB.symbol}:{' '}
                  {elementB.electronegativity ?? '—'})
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {analysis.electronegativityDiff !== null
                    ? analysis.electronegativityDiff.toFixed(2)
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 font-semibold text-slate-900">
                <span>Prediksi Ikatan:</span>
                <span>{analysis.bondType}</span>
              </div>
              <div className="flex justify-between font-semibold text-sky-700">
                <span>Teori VSEPR ({analysis.vseprNotation}):</span>
                <span className="text-right ml-2">
                  {analysis.bondingPairs} PEI · {analysis.lonePairsOnCenter} PEB ({analysis.electronDomainGeometry})
                </span>
              </div>
              <div className="flex justify-between font-semibold text-purple-700">
                <span>Bentuk Molekul:</span>
                <span className="text-right truncate ml-2">
                  {analysis.molecularGeometryName} ({analysis.bondAngleLabel})
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
