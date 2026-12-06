import React, { useMemo, useState } from 'react';
import { CATEGORY_META, ELEMENTS } from '../data/elements';
import { ChemicalElement, ElementCategory, ElementPhase } from '../types/chemistry';
import { formatNumberId, kelvinToCelsius } from '../utils/chemistryEngine';
import { AtomOrbit3D } from './AtomOrbit3D';
import { Search, ArrowRight, X } from 'lucide-react';

interface PeriodicTableViewProps {
  selectedElement: ChemicalElement;
  onSelectElement: (el: ChemicalElement) => void;
  onSimulateReactionWith: (el: ChemicalElement) => void;
}

type DetailTab = 'orbit' | 'physical' | 'chemical';

const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

export const PeriodicTableView: React.FC<PeriodicTableViewProps> = ({
  selectedElement,
  onSelectElement,
  onSimulateReactionWith,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ElementCategory | 'all'>('all');
  const [phaseFilter, setPhaseFilter] = useState<ElementPhase | 'all'>('all');
  const [detailTab, setDetailTab] = useState<DetailTab>('orbit');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingIds = useMemo(() => {
    const set = new Set<number>();
    for (const el of ELEMENTS) {
      const matchesCategory = categoryFilter === 'all' || el.category === categoryFilter;
      const matchesPhase = phaseFilter === 'all' || el.phase === phaseFilter;
      const matchesSearch =
        normalizedQuery === '' ||
        el.name.toLowerCase().includes(normalizedQuery) ||
        el.symbol.toLowerCase().includes(normalizedQuery) ||
        String(el.atomicNumber) === normalizedQuery ||
        el.latinName.toLowerCase().includes(normalizedQuery);
      if (matchesCategory && matchesPhase && matchesSearch) {
        set.add(el.atomicNumber);
      }
    }
    return set;
  }, [categoryFilter, phaseFilter, normalizedQuery]);

  const isFiltering =
    categoryFilter !== 'all' || phaseFilter !== 'all' || normalizedQuery !== '';

  const categoryMeta = CATEGORY_META[selectedElement.category];
  const meltC = kelvinToCelsius(selectedElement.meltingPointK);
  const boilC = kelvinToCelsius(selectedElement.boilingPointK);

  return (
    <section className="mx-auto h-full max-w-[1600px] px-4 sm:px-5 py-2.5 flex flex-col min-h-0 gap-2">
      {/* Compact Header & Filter Toolbar */}
      <div className="shrink-0 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between border-b border-slate-200 pb-2">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 text-3d-light">
            Tabel Periodik &amp; Atom 3D
          </h1>
          <span className="hidden xl:inline text-xs text-slate-500">
            Klik unsur untuk orbit 3D &amp; sifatnya.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <label htmlFor="element-search" className="sr-only">
              Cari unsur kimia
            </label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              id="element-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, simbol, nomor..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Phase Segmented Control */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            role="group"
            aria-label="Filter wujud unsur"
          >
            {(['all', 'Padat', 'Cair', 'Gas'] as const).map((phase) => (
              <button
                key={phase}
                type="button"
                onClick={() => setPhaseFilter(phase)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  phaseFilter === phase
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {phase === 'all' ? 'Semua Wujud' : phase}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div
        className="shrink-0 flex flex-wrap items-center gap-1"
        role="group"
        aria-label="Filter golongan unsur"
      >
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          Semua (118)
        </button>
        {(Object.keys(CATEGORY_META) as ElementCategory[]).map((catKey) => {
          const meta = CATEGORY_META[catKey];
          const active = categoryFilter === catKey;
          return (
            <button
              key={catKey}
              type="button"
              onClick={() => setCategoryFilter(active ? 'all' : catKey)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-xs"
                style={{ backgroundColor: meta.hex }}
                aria-hidden="true"
              />
              {meta.shortLabel}
            </button>
          );
        })}
        {isFiltering && (
          <span className="ml-2 text-[11px] text-slate-500 tabular-nums">
            {matchingIds.size} dari 118 unsur
          </span>
        )}
      </div>

      {/* Main Split Workspace (1-Screen App Shell) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Left: Compact 18-Column Periodic Table + Quick Trend Bar */}
        <div className="xl:col-span-7 h-full min-h-0 flex flex-col gap-2">
          <div className="flex-1 min-h-0 rounded-xl border border-slate-200 bg-white p-2.5 overflow-x-auto overflow-y-auto xl:overflow-y-hidden flex flex-col justify-center">
            <div
              className="grid gap-0.5 min-w-[680px]"
              style={{
                gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(10, auto)',
              }}
              data-testid="periodic-table-grid"
            >
              <div
                style={{ gridRow: 6, gridColumn: 3 }}
                className="flex flex-col items-center justify-center rounded border border-dashed border-orange-300 bg-orange-50/50 p-0.5 text-center text-[9px] font-medium text-orange-800"
              >
                <span>57–71</span>
                <span className="text-[8px]">La–Lu</span>
              </div>
              <div
                style={{ gridRow: 7, gridColumn: 3 }}
                className="flex flex-col items-center justify-center rounded border border-dashed border-fuchsia-300 bg-fuchsia-50/50 p-0.5 text-center text-[9px] font-medium text-fuchsia-800"
              >
                <span>89–103</span>
                <span className="text-[8px]">Ac–Lr</span>
              </div>

              <div
                style={{ gridRow: 8, gridColumn: '1 / span 18' }}
                className="h-3 flex items-center text-[9px] text-slate-400 pl-1"
              >
                Deret Lantanida &amp; Aktinida
              </div>

              {ELEMENTS.map((el) => {
                const meta = CATEGORY_META[el.category];
                const isSelected = el.atomicNumber === selectedElement.atomicNumber;
                const isMatch = matchingIds.has(el.atomicNumber);

                return (
                  <button
                    key={el.atomicNumber}
                    type="button"
                    onClick={() => onSelectElement(el)}
                    title={`${el.atomicNumber}. ${el.name} (${el.symbol}) — ${el.atomicMass} u`}
                    style={{ gridRow: el.gridRow, gridColumn: el.gridCol }}
                    aria-label={`${el.name} (${el.symbol}), nomor atom ${el.atomicNumber}`}
                    aria-pressed={isSelected}
                    className={`group relative flex flex-col justify-between rounded border border-b-2 px-0.5 py-0.5 text-left transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-sky-600 ${
                      meta.bg
                    } ${meta.border} ${meta.text} ${
                      isSelected
                        ? 'ring-2 ring-slate-900 z-10 scale-[1.08] shadow-md'
                        : ''
                    } ${!isMatch ? 'opacity-20' : 'opacity-100'}`}
                  >
                    <span className="text-[8px] leading-none font-mono tabular-nums opacity-80">
                      {el.atomicNumber}
                    </span>
                    <span className="text-[11px] sm:text-xs font-display font-bold leading-tight text-center">
                      {el.symbol}
                    </span>
                    <span className="text-[7px] leading-none truncate text-center opacity-85">
                      {el.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Highlight Strip */}
          <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
              <span className="block text-[10px] text-slate-500">Massa Atom</span>
              <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-slate-900">
                {selectedElement.atomicMass.toLocaleString('id-ID')} u
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
              <span className="block text-[10px] text-slate-500">Elektron Valensi</span>
              <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-slate-900">
                {selectedElement.valenceElectrons} e⁻
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
              <span className="block text-[10px] text-slate-500">Elektronegativitas</span>
              <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-slate-900">
                {selectedElement.electronegativity !== null
                  ? selectedElement.electronegativity.toFixed(2)
                  : 'Inert'}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
              <span className="block text-[10px] text-slate-500">Titik Leleh</span>
              <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-slate-900">
                {meltC !== null ? `${meltC.toLocaleString('id-ID')} °C` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Selected Element Detail Inspector (Fills 1-Screen Height) */}
        <aside
          className="xl:col-span-5 h-full min-h-0 flex flex-col rounded-xl border border-slate-200 bg-white p-3.5 gap-2.5"
          aria-label="Detail unsur terpilih"
          data-testid="element-detail-panel"
        >
          {/* Header summary */}
          <div className="shrink-0 flex items-center justify-between gap-3 border-b border-slate-200 pb-2.5">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border ${categoryMeta.bg} ${categoryMeta.border} ${categoryMeta.text}`}
              >
                <span className="text-[10px] font-mono tabular-nums leading-none">
                  {selectedElement.atomicNumber}
                </span>
                <span className="font-display text-xl font-extrabold leading-tight">
                  {selectedElement.symbol}
                </span>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 leading-tight">
                  {selectedElement.name}
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-600">
                  <span>{categoryMeta.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>Periode {selectedElement.period}</span>
                  <span aria-hidden="true">·</span>
                  <span>Gol {selectedElement.group}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-800">{selectedElement.phase}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSimulateReactionWith(selectedElement)}
              className="btn-3d inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 border-sky-800 px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Simulasikan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Inspector Sub-Tabs */}
          <div
            className="shrink-0 flex items-center gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200"
            role="tablist"
            aria-label="Detail informasi unsur"
          >
            {(
              [
                ['orbit', 'Orbit Elektron 3D'],
                ['physical', 'Sifat Fisik'],
                ['chemical', 'Sifat Kimia'],
              ] as [DetailTab, string][]
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={detailTab === tabId}
                onClick={() => setDetailTab(tabId)}
                className={`flex-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  detailTab === tabId
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab 1: 3D Electron Orbit Visualization (Fills Remaining Height) */}
          {detailTab === 'orbit' && (
            <div className="flex-1 min-h-0 flex flex-col gap-2">
              <div className="flex-1 min-h-[240px]">
                <AtomOrbit3D element={selectedElement} fillHeight />
              </div>

              <div className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600">Konfigurasi Elektron</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedElement.electronConfiguration}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200">
                  <span className="text-[11px] font-medium text-slate-600 mr-1">
                    Distribusi Kulit:
                  </span>
                  {selectedElement.shells.map((count, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-slate-800"
                    >
                      <span className="font-semibold text-sky-700">
                        {SHELL_NAMES[idx] ?? `n${idx + 1}`}:
                      </span>
                      {count}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Physical Properties */}
          {detailTab === 'physical' && (
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
              <dl className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Massa Atom Relatif</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900">
                    {selectedElement.atomicMass.toLocaleString('id-ID')} u
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Wujud pada Suhu Ruang</dt>
                  <dd className="font-medium text-slate-900">{selectedElement.phase}</dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Titik Leleh</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {selectedElement.meltingPointK !== null
                      ? `${formatNumberId(selectedElement.meltingPointK, 'K')} (${formatNumberId(meltC, '°C')})`
                      : 'Tidak tersedia'}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Titik Didih</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {selectedElement.boilingPointK !== null
                      ? `${formatNumberId(selectedElement.boilingPointK, 'K')} (${formatNumberId(boilC, '°C')})`
                      : 'Tidak tersedia'}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Densitas / Massa Jenis</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {selectedElement.density !== null
                      ? `${selectedElement.density.toLocaleString('id-ID')} ${
                          selectedElement.phase === 'Gas' ? 'g/L' : 'g/cm³'
                        }`
                      : 'Tidak tersedia'}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Jari-Jari Atom</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {formatNumberId(selectedElement.atomicRadiusPm, 'pm')}
                  </dd>
                </div>
              </dl>

              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <h3 className="text-xs font-semibold text-slate-500">Penampilan Fisik</h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-800">{selectedElement.appearance}</p>
              </div>
            </div>
          )}

          {/* Tab 3: Chemical Properties */}
          {detailTab === 'chemical' && (
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
              <dl className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Elektron Valensi</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900">
                    {selectedElement.valenceElectrons} elektron
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Elektronegativitas (Pauling)</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900">
                    {selectedElement.electronegativity !== null
                      ? selectedElement.electronegativity.toFixed(2)
                      : 'Tidak ada / Inert'}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Energi Ionisasi ke-1</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {formatNumberId(selectedElement.ionizationEnergyKjMol, 'kJ/mol')}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Bilangan Oksidasi</dt>
                  <dd className="font-mono font-medium text-slate-900">
                    {selectedElement.oxidationStates}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2 text-xs sm:text-sm">
                  <dt className="text-slate-600">Nama Latin</dt>
                  <dd className="italic text-slate-800">{selectedElement.latinName}</dd>
                </div>
              </dl>

              <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:text-sm">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Reaktivitas Kimia</h3>
                  <p className="mt-1 text-slate-800 leading-relaxed">
                    {selectedElement.reactivityDesc}
                  </p>
                </div>
                <div className="border-t border-slate-200 pt-2">
                  <h3 className="text-xs font-semibold text-slate-500">Aplikasi &amp; Kegunaan</h3>
                  <p className="mt-1 text-slate-800 leading-relaxed">{selectedElement.uses}</p>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
