import React, { useMemo, useState } from 'react';
import { LAB_EXPERIMENT_PRESETS, LAB_REAGENTS } from '../data/labExperiments';
import { LabApparatusType, SmaGradeLevel } from '../types/chemistry';
import { evaluateLabMixture } from '../utils/chemistryEngine';
import { VirtualLab3D } from './VirtualLab3D';
import {
  CheckSquare,
  ClipboardList,
  Droplets,
  Flame,
  RotateCw,
  ShieldAlert,
  Square,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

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

const FREE_MODE_STEPS = [
  'Pilih reagen dari Rak Reagen atau klik langsung botol di meja 3D.',
  'Gunakan Pembakar Bunsen dan Pengaduk Magnetik untuk menguji efek kalor & pengadukan.',
  'Amati perubahan warna, endapan, gelembung gas, pH, dan suhu secara real-time.',
];

export const VirtualLabView: React.FC = () => {
  const [beakerReagents, setBeakerReagents] = useState<string[]>(['h2o']);
  const [burnerOn, setBurnerOn] = useState(false);
  const [isStirring, setIsStirring] = useState(false);
  const [titrationMl, setTitrationMl] = useState(0);
  const [dcPowerOn, setDcPowerOn] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [gradeFilter, setGradeFilter] = useState<SmaGradeLevel | 'all'>('all');
  const [notesOpen, setNotesOpen] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);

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
    setCheckedSteps([]);
  };

  const handleFreeMode = () => {
    setActivePresetId(null);
    setBeakerReagents(['h2o']);
    setBurnerOn(false);
    setIsStirring(false);
    setTitrationMl(0);
    setDcPowerOn(false);
    setCheckedSteps([]);
  };

  const handleResetBeaker = () => {
    setBeakerReagents([]);
    setBurnerOn(false);
    setIsStirring(false);
    setTitrationMl(0);
    setDcPowerOn(false);
    setCheckedSteps([]);
  };

  const handleTitrateStep = () => {
    setTitrationMl((ml) => (ml >= 50 ? 0 : Math.min(50, ml + 5)));
  };

  const handleToggleDcPower = () => {
    setDcPowerOn((prev) => !prev);
  };

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const activeEquipmentList = activePreset?.equipmentLabels ?? [
    'Gelas Kimia 250 mL',
    'Pembakar Bunsen',
    'Pengaduk Magnetik',
    'Meter pH & Termometer',
  ];

  const activeSteps = activePreset?.procedureSteps ?? FREE_MODE_STEPS;

  return (
    <section className="mx-auto h-full max-w-[1600px] px-3 sm:px-5 py-2 flex flex-col min-h-0 gap-2">
      {/* Ultra-Compact 3D Hardware Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 text-3d-light shrink-0">
            Lab Praktikum 3D
          </h1>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 truncate">
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            {APPARATUS_TITLES[activeApparatus]}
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
                className="rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 font-mono text-xs font-extrabold text-slate-800 whitespace-nowrap tabular-nums"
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
            data-testid="btn-lab-observations"
            onClick={() => setNotesOpen((o) => !o)}
            aria-expanded={notesOpen}
            className={`btn-3d inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border cursor-pointer whitespace-nowrap ${
              notesOpen
                ? 'bg-slate-900 border-slate-950 text-white'
                : 'bg-white border-slate-300 border-b-slate-400 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Data Pengamatan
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

      {/* Simulation-First Workspace: ~72% 3D Real-Life Lab Bench + School Guide & Reagents Dock */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-2.5">
        {/* Dominant 3D Lab Stage */}
        <div className="xl:col-span-8 h-full min-h-0 flex flex-col gap-2 relative">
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

            {/* School Practicum Observation Table Drawer */}
            {notesOpen && (
              <div
                data-testid="lab-observation-drawer"
                className="absolute top-16 left-3 z-20 w-[min(430px,92%)] rounded-xl border border-slate-700 bg-slate-950/96 p-4 text-xs text-slate-200 shadow-2xl space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <span className="block text-[10px] font-semibold text-sky-400">
                      Lembar Pengamatan Praktikum
                    </span>
                    <span className="font-display text-sm font-bold text-white">
                      {activePreset ? activePreset.title : reaction.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotesOpen(false)}
                    aria-label="Tutup data pengamatan"
                    className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Lab Measurement Strip */}
                <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-slate-900 p-2 border border-slate-800 text-center">
                  <div>
                    <div className="text-[10px] text-slate-400">pH</div>
                    <div className="font-mono font-bold text-emerald-400 tabular-nums">
                      {beakerReagents.length === 0 ? '—' : reaction.ph.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Suhu</div>
                    <div className="font-mono font-bold text-sky-300 tabular-nums">
                      {reaction.temperatureC.toFixed(0)} °C
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Gas</div>
                    <div className="font-mono font-bold text-amber-300">
                      {reaction.gasType === 'None' ? '—' : reaction.gasType}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Endapan</div>
                    <div className="font-mono font-bold text-purple-300 truncate">
                      {reaction.precipitateName ? 'Ada' : 'Tidak'}
                    </div>
                  </div>
                </div>

                {activePreset && (
                  <div className="rounded-lg border border-sky-900/60 bg-sky-950/35 px-2.5 py-2 text-[11px] text-sky-100">
                    <span className="font-bold text-sky-300">Target Pengamatan: </span>
                    {activePreset.observationTarget}
                  </div>
                )}

                <ul className="space-y-1 text-slate-300">
                  {reaction.observations.map((obs, idx) => (
                    <li key={idx} className="flex gap-1.5 leading-snug">
                      <span className="text-sky-400">•</span>
                      <span>{obs}</span>
                    </li>
                  ))}
                </ul>

                {reaction.precipitateName && (
                  <div className="flex items-center gap-2 pt-0.5 text-amber-300 font-semibold">
                    <span
                      className="inline-block h-3 w-3 rounded-sm border border-white/30 shrink-0"
                      style={{ backgroundColor: reaction.precipitateColorHex ?? '#eab308' }}
                    />
                    Endapan: {reaction.precipitateName}
                  </div>
                )}

                <div className="border-t border-slate-800 pt-2 flex items-start gap-1.5 text-[11px] text-amber-200/90">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{activePreset?.safetyRule ?? reaction.safetyNote}</span>
                </div>
              </div>
            )}
          </div>

          {/* Slim Active Vessel Contents Strip */}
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
                Kosong — klik botol 3D di meja atau pilih dari Rak Reagen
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

        {/* Right Dock: SMA Practicums + Panduan Praktikum Sekolah (LKPD) + Filtered Reagent Rack */}
        <aside className="xl:col-span-4 h-full min-h-0 flex flex-col gap-2">
          {/* 1. Praktikum SMA Quick Selector */}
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

            <div className="max-h-[126px] overflow-y-auto grid grid-cols-2 gap-1 pr-0.5">
              <button
                type="button"
                data-testid="preset-free-mode"
                onClick={handleFreeMode}
                title="Mode Eksperimen Bebas — Tampilkan seluruh 17 reagen"
                className={`btn-3d rounded-lg border px-2 py-1 text-left cursor-pointer col-span-2 flex items-center justify-between ${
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
                    className={`btn-3d rounded-lg border px-2 py-1 text-left cursor-pointer ${
                      isActive
                        ? 'border-sky-600 border-b-sky-800 bg-sky-50 text-sky-950'
                        : 'border-slate-200 border-b-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="block font-mono text-[9px] font-bold text-sky-700">
                      {preset.gradeLevel} · {preset.topic}
                    </span>
                    <span className="block text-[11px] font-bold truncate">
                      {compactPresetLabel(preset.title)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Panduan Praktikum Sekolah (Tujuan, Alat, Langkah Kerja Interaktif, K3) */}
          <div
            data-testid="school-practicum-guide"
            className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 space-y-2 max-h-[255px] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wide text-slate-800">
                Panduan Praktikum Sekolah
              </h2>
              <span className="font-mono text-[10px] font-bold text-sky-700 tabular-nums">
                {checkedSteps.length}/{activeSteps.length} Langkah
              </span>
            </div>

            <div className="text-[11px] text-slate-700 leading-snug">
              <span className="font-bold text-slate-900">Tujuan: </span>
              {activePreset
                ? activePreset.objective
                : 'Menguji pencampuran reagen kimia SMA secara bebas dan mengamati pH, suhu, endapan, serta gas.'}
            </div>

            <div className="text-[11px] text-slate-600 leading-snug">
              <span className="font-bold text-slate-800">Alat: </span>
              <span>{activeEquipmentList.join(' · ')}</span>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-bold text-slate-900">Langkah Kerja:</div>
              <ol className="space-y-1">
                {activeSteps.map((stepText, idx) => {
                  const done = checkedSteps.includes(idx);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => toggleStep(idx)}
                        className={`w-full text-left flex items-start gap-1.5 rounded-md px-1.5 py-1 text-[11px] leading-snug transition-colors cursor-pointer ${
                          done
                            ? 'bg-emerald-50 text-emerald-900 line-through decoration-emerald-600/60'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {done ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <span>
                          <strong className="font-mono text-[10px] text-sky-700 mr-1">
                            {idx + 1}.
                          </strong>
                          {stepText}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="flex items-start gap-1.5 border-t border-slate-100 pt-1.5 text-[10.5px] text-amber-800">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>K3 Lab:</strong>{' '}
                {activePreset?.safetyRule ??
                  'Gunakan jas lab & kacamata pelindung; periksa label molaritas sebelum menuang reagen.'}
              </span>
            </div>
          </div>

          {/* 3. Experiment-Filtered Reagent Rack */}
          <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white p-2.5 flex flex-col gap-1.5">
            <div className="shrink-0 flex items-center justify-between gap-2">
              <h2
                data-testid="reagent-rack-heading"
                className="font-display text-xs font-extrabold uppercase tracking-wide text-slate-800"
              >
                Rak Bahan ({filteredReagents.length})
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

