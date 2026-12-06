import React, { useMemo, useState } from 'react';
import { LAB_EXPERIMENT_PRESETS, LAB_REAGENTS } from '../data/labExperiments';
import { LabApparatusType, SmaGradeLevel } from '../types/chemistry';
import { evaluateLabMixture } from '../utils/chemistryEngine';
import { VirtualLab3D } from './VirtualLab3D';
import { Droplets, Flame, Info, RotateCw, Trash2, Wrench, X, Zap } from 'lucide-react';

function compactReagentLabel(name: string): string {
  return name.replace(/\s*\(.*?\)/g, '').trim();
}

function compactPresetLabel(title: string): string {
  return title
    .replace(/^Reaktivitas Logam Alkali\s*/i, '')
    .replace(/^Pengendapan\s*/i, '')
    .replace(/^Titrasi & Netralisasi\s*/i, 'Titrasi ')
    .replace(/^Titrasi Redoks\s*/i, 'Redoks ')
    .replace(/^Uji Trayek pH\s*/i, '')
    .replace(/^Kalorimetri:\s*Pelarutan Endotermik\s*/i, 'Kalorimetri ')
    .replace(/^Pelarutan Endotermik\s*/i, 'Endotermik ')
    .replace(/^Efervesensi\s*/i, '')
    .replace(/^Hasil Kali Kelarutan \(Ksp\):\s*/i, 'Ksp ')
    .replace(/^Redoks Permanganometri\s*/i, 'Redoks ')
    .replace(/^Elektrolisis Larutan\s*/i, 'Elektrolisis ')
    .replace(/^Deret Volta:\s*/i, 'Volta ')
    .replace(/^Laju Reaksi:\s*/i, 'Laju ')
    .trim();
}

const APPARATUS_TITLES: Record<LabApparatusType, string> = {
  beaker: 'Gelas Kimia & Bunsen',
  titration: 'Buret & Labu Erlenmeyer',
  electrolysis: 'Sel Elektrolisis 6V DC',
  calorimeter: 'Kalorimeter Terisolasi',
};

export const VirtualLabView: React.FC = () => {
  const [beakerReagents, setBeakerReagents] = useState<string[]>(['h2o']);
  const [burnerOn, setBurnerOn] = useState(false);
  const [isStirring, setIsStirring] = useState(false);
  const [titrationMl, setTitrationMl] = useState(0);
  const [dcPowerOn, setDcPowerOn] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [gradeFilter, setGradeFilter] = useState<SmaGradeLevel | 'all'>('all');
  const [notesOpen, setNotesOpen] = useState(false);

  const activePreset = useMemo(
    () => LAB_EXPERIMENT_PRESETS.find((p) => p.id === activePresetId) ?? null,
    [activePresetId]
  );

  const activeApparatus: LabApparatusType = activePreset?.apparatus ?? 'beaker';
  const allowedReagentIds: string[] | null = activePreset ? activePreset.reagentIds : null;

  const filteredReagents = useMemo(() => {
    if (allowedReagentIds === null) return LAB_REAGENTS;
    return LAB_REAGENTS.filter((r) => allowedReagentIds.includes(r.id));
  }, [allowedReagentIds]);

  const reaction = useMemo(
    () =>
      evaluateLabMixture(beakerReagents, burnerOn, isStirring, {
        apparatus: activeApparatus,
        titrationMl,
        dcPowerOn,
      }),
    [beakerReagents, burnerOn, isStirring, activeApparatus, titrationMl, dcPowerOn]
  );

  const visiblePresets = useMemo(() => {
    if (gradeFilter === 'all') return LAB_EXPERIMENT_PRESETS;
    return LAB_EXPERIMENT_PRESETS.filter((p) => p.gradeLevel === gradeFilter);
  }, [gradeFilter]);

  const handleToggleReagent = (id: string) => {
    setBeakerReagents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = LAB_EXPERIMENT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    setBeakerReagents(preset.reagentIds);
    setBurnerOn(preset.recommendedHeat);
    setIsStirring(preset.recommendedStir);
    setTitrationMl(0);
    setDcPowerOn(preset.apparatus === 'electrolysis');
  };

  const handleFreeMode = () => {
    setActivePresetId(null);
    setBeakerReagents(['h2o']);
    setBurnerOn(false);
    setIsStirring(false);
    setTitrationMl(0);
    setDcPowerOn(false);
  };

  const handleResetBeaker = () => {
    setBeakerReagents([]);
    setBurnerOn(false);
    setIsStirring(false);
    setTitrationMl(0);
    setDcPowerOn(false);
  };

  const handleTitrateStep = () => {
    setTitrationMl((ml) => (ml >= 50 ? 0 : Math.min(50, ml + 5)));
  };

  const handleToggleDcPower = () => {
    setDcPowerOn((prev) => !prev);
  };

  const activeEquipmentList = activePreset?.equipmentLabels ?? [
    'Gelas Kimia 250 mL',
    'Pembakar Bunsen',
    'Pengaduk Magnetik',
    'Meter pH & Termometer',
  ];

  return (
    <section className="mx-auto h-full max-w-[1600px] px-3 sm:px-5 py-2 flex flex-col min-h-0 gap-2">
      {/* Ultra-Compact 3D Hardware Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 text-3d-light shrink-0">
            Lab Praktikum 3D
          </h1>
          <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800 truncate">
            <Wrench className="w-3 h-3 shrink-0" />
            {APPARATUS_TITLES[activeApparatus]}
          </span>
          <span className="hidden lg:inline text-xs font-medium text-slate-500 truncate">
            Klik botol atau alat langsung di meja 3D
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {activeApparatus === 'beaker' && (
            <button
              type="button"
              onClick={() => setBurnerOn((b) => !b)}
              aria-pressed={burnerOn}
              className={`btn-3d inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border cursor-pointer whitespace-nowrap ${
                burnerOn
                  ? 'bg-amber-500 border-amber-700 text-white hover:bg-amber-600'
                  : 'bg-white border-slate-300 border-b-slate-400 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Bunsen {burnerOn ? 'ON' : 'OFF'}
            </button>
          )}

          {activeApparatus === 'titration' && (
            <>
              <button
                type="button"
                data-testid="btn-titrate-step"
                onClick={handleTitrateStep}
                className="btn-3d inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border border-sky-700 bg-sky-600 text-white hover:bg-sky-500 cursor-pointer whitespace-nowrap"
              >
                <Droplets className="w-3.5 h-3.5" />
                {titrationMl >= 50 ? 'Isi Ulang Buret' : 'Teteskan Buret (+5 mL)'}
              </button>
              <span
                data-testid="titration-volume-badge"
                className="rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 font-mono text-xs font-extrabold text-slate-800 whitespace-nowrap"
              >
                {titrationMl.toFixed(1)} / 50 mL
              </span>
            </>
          )}

          {activeApparatus === 'electrolysis' && (
            <button
              type="button"
              data-testid="btn-dc-power"
              onClick={handleToggleDcPower}
              aria-pressed={dcPowerOn}
              className={`btn-3d inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border cursor-pointer whitespace-nowrap ${
                dcPowerOn
                  ? 'bg-emerald-600 border-emerald-800 text-white hover:bg-emerald-500'
                  : 'bg-white border-slate-300 border-b-slate-400 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Catu Daya DC {dcPowerOn ? 'ON' : 'OFF'}
            </button>
          )}

          {(activeApparatus === 'beaker' ||
            activeApparatus === 'titration' ||
            activeApparatus === 'calorimeter') && (
            <button
              type="button"
              onClick={() => setIsStirring((s) => !s)}
              aria-pressed={isStirring}
              className={`btn-3d inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border cursor-pointer whitespace-nowrap ${
                isStirring
                  ? 'bg-sky-600 border-sky-800 text-white hover:bg-sky-500'
                  : 'bg-white border-slate-300 border-b-slate-400 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              {activeApparatus === 'calorimeter' ? 'Pengaduk Kalorimeter' : 'Pengaduk'}{' '}
              {isStirring ? 'ON' : 'OFF'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setNotesOpen((o) => !o)}
            aria-expanded={notesOpen}
            className={`btn-3d inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border cursor-pointer whitespace-nowrap ${
              notesOpen
                ? 'bg-slate-900 border-slate-950 text-white'
                : 'bg-white border-slate-300 border-b-slate-400 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            Catatan
          </button>

          <button
            type="button"
            onClick={handleResetBeaker}
            className="btn-3d inline-flex items-center gap-1.5 rounded-lg border border-slate-300 border-b-slate-400 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Simulation-First Workspace: ~75% 3D Lab Bench + Slim Visual Dock */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-2.5">
        {/* Dominant 3D Lab Stage */}
        <div className="xl:col-span-9 h-full min-h-0 flex flex-col gap-2 relative">
          <div className="flex-1 min-h-[300px] relative">
            <VirtualLab3D
              reaction={reaction}
              apparatus={activeApparatus}
              allowedReagentIds={allowedReagentIds}
              beakerReagents={beakerReagents}
              burnerOn={burnerOn}
              isStirring={isStirring}
              titrationMl={titrationMl}
              dcPowerOn={dcPowerOn}
              onToggleReagent={handleToggleReagent}
              onToggleBurner={() => setBurnerOn((b) => !b)}
              onToggleStir={() => setIsStirring((s) => !s)}
              onTitrateStep={handleTitrateStep}
              onToggleDcPower={handleToggleDcPower}
              fillHeight
            />

            {/* Optional On-Demand Catatan Drawer (hidden by default to minimize text) */}
            {notesOpen && (
              <div className="absolute top-16 left-3 z-20 w-[min(390px,90%)] rounded-xl border border-slate-700 bg-slate-950/95 p-3.5 text-xs text-slate-200 shadow-2xl space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span className="font-display font-bold text-sky-400">
                    {reaction.reactionType}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotesOpen(false)}
                    aria-label="Tutup catatan reaksi"
                    className="rounded p-0.5 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <ul className="space-y-1 text-slate-300">
                  {reaction.observations.map((obs, idx) => (
                    <li key={idx} className="flex gap-1.5">
                      <span className="text-sky-400">•</span>
                      <span>{obs}</span>
                    </li>
                  ))}
                </ul>
                {reaction.precipitateName && (
                  <div className="flex items-center gap-2 pt-1 text-amber-300 font-semibold">
                    <span
                      className="inline-block h-3 w-3 rounded-sm border border-white/30"
                      style={{ backgroundColor: reaction.precipitateColorHex ?? '#eab308' }}
                    />
                    Endapan: {reaction.precipitateName}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Slim Active Vessel Contents Strip (Minimal 1-row interactive chips) */}
          <div className="shrink-0 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 min-h-[38px]">
            <span className="text-[11px] font-bold text-slate-600 mr-1">
              {activeApparatus === 'titration'
                ? 'Isi Erlenmeyer:'
                : activeApparatus === 'electrolysis'
                  ? 'Elektrolit Sel:'
                  : activeApparatus === 'calorimeter'
                    ? 'Isi Kalorimeter:'
                    : 'Isi Gelas:'}
            </span>
            {beakerReagents.length === 0 ? (
              <span className="text-[11px] text-slate-400">
                Kosong — klik botol 3D di rak atau pilih reagen
              </span>
            ) : (
              beakerReagents.map((id) => {
                const reagent = LAB_REAGENTS.find((r) => r.id === id);
                if (!reagent) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleToggleReagent(id)}
                    title={`Keluarkan ${reagent.name}`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-rose-50 hover:border-rose-300 px-2 py-0.5 text-[11px] font-bold text-slate-800 cursor-pointer"
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-full border border-slate-400/50"
                      style={{ backgroundColor: reagent.colorHex }}
                    />
                    <span className="font-mono text-sky-700">{reagent.formula}</span>
                    <X className="w-3 h-3 text-slate-500" />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Slim Visual Right Dock: SMA Practicums + Active Equipment + Filtered Reagent Rack */}
        <aside className="xl:col-span-3 h-full min-h-0 flex flex-col gap-2">
          {/* Praktikum SMA Quick Selector */}
          <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wide text-slate-800">
                Praktikum SMA
              </h2>
              <div className="inline-flex rounded-md bg-slate-100 p-0.5 border border-slate-200">
                {(
                  [
                    ['all', 'Semua'],
                    ['Kelas X', 'X'],
                    ['Kelas XI', 'XI'],
                    ['Kelas XII', 'XII'],
                  ] as [SmaGradeLevel | 'all', string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGradeFilter(key)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                      gradeFilter === key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[148px] overflow-y-auto grid grid-cols-2 gap-1 pr-0.5">
              <button
                type="button"
                data-testid="preset-free-mode"
                onClick={handleFreeMode}
                title="Mode Eksperimen Bebas — Tampilkan seluruh 17 reagen"
                className={`btn-3d rounded-lg border px-2 py-1.5 text-left cursor-pointer col-span-2 flex items-center justify-between ${
                  activePresetId === null
                    ? 'border-sky-600 border-b-sky-800 bg-sky-50 text-sky-950'
                    : 'border-slate-200 border-b-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'
                }`}
              >
                <span className="text-[11px] font-extrabold">Eksperimen Bebas</span>
                <span className="font-mono text-[9px] font-bold text-sky-700">17 Bahan</span>
              </button>

              {visiblePresets.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`preset-item-${preset.id}`}
                    onClick={() => handleLoadPreset(preset.id)}
                    title={`${preset.gradeLevel}: ${preset.title}`}
                    className={`btn-3d rounded-lg border px-2 py-1.5 text-left cursor-pointer ${
                      isActive
                        ? 'border-sky-600 border-b-sky-800 bg-sky-50 text-sky-950'
                        : 'border-slate-200 border-b-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="block font-mono text-[9px] font-bold text-sky-700">
                      {preset.gradeLevel}
                    </span>
                    <span className="block text-[11px] font-bold truncate">
                      {compactPresetLabel(preset.title)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Apparatus Instruments Strip */}
          <div className="shrink-0 rounded-xl border border-slate-200 bg-white px-2.5 py-2 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-display text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
                Alat Praktikum Aktif
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {activeEquipmentList.map((item) => (
                <span
                  key={item}
                  className="inline-block rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Experiment-Filtered Reagent Rack */}
          <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white p-2.5 flex flex-col gap-1.5">
            <div className="shrink-0 flex items-center justify-between gap-2">
              <h2
                data-testid="reagent-rack-heading"
                className="font-display text-xs font-extrabold uppercase tracking-wide text-slate-800"
              >
                Rak Reagen ({filteredReagents.length})
              </h2>
              <span className="text-[10px] font-bold text-sky-700">
                {allowedReagentIds !== null ? 'Sesuai Percobaan' : 'Semua Bahan'}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 gap-1.5 pr-0.5 content-start">
              {filteredReagents.map((reagent) => {
                const inBeaker = beakerReagents.includes(reagent.id);
                return (
                  <button
                    key={reagent.id}
                    type="button"
                    data-testid={`reagent-chip-${reagent.id}`}
                    onClick={() => handleToggleReagent(reagent.id)}
                    title={`${reagent.name} (${reagent.formula}) · ${reagent.state} · ${reagent.molarity}`}
                    className={`btn-3d rounded-lg border px-2 py-1.5 text-left cursor-pointer flex items-center gap-2 ${
                      inBeaker
                        ? 'border-emerald-600 border-b-emerald-800 bg-emerald-50 text-emerald-950'
                        : 'border-slate-200 border-b-slate-300 bg-white hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-slate-400/60 shrink-0 shadow-xs"
                      style={{ backgroundColor: reagent.colorHex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[11px] font-extrabold text-sky-700 truncate">
                        {reagent.formula}
                      </div>
                      <div className="text-[10px] font-medium text-slate-600 truncate">
                        {compactReagentLabel(reagent.name)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};

