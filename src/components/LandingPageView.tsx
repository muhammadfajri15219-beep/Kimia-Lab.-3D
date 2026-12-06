import React, { useState } from 'react';
import { LEARNING_OBJECTIVES } from '../data/quizQuestions';
import { AppTab } from './TopBar';
import {
  ArrowRight,
  Atom,
  BookOpen,
  ClipboardCheck,
  FlaskConical,
  Music,
  Table2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface LandingPageViewProps {
  onNavigate: (tab: AppTab) => void;
  musicMuted: boolean;
  onToggleMute: () => void;
}

const ANIME_STUDENTS_LAB_BG_SRC = '/src/assets/images/anime_students_lab_1796568327977.jpg';

export const LandingPageView: React.FC<LandingPageViewProps> = ({
  onNavigate,
  musicMuted,
  onToggleMute,
}) => {
  const [bgError, setBgError] = useState(false);
  const [objectivesOpen, setObjectivesOpen] = useState(false);

  return (
    <section className="relative h-full w-full overflow-hidden bg-slate-950 text-white">
      {/* Full-Screen AI-Generated Anime/Cartoon Background: Siswa SMA Praktikum Kimia */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950"
        aria-hidden="true"
      >
        {!bgError && (
          <img
            src={ANIME_STUDENTS_LAB_BG_SRC}
            alt="Ilustrasi anime siswa SMA Indonesia sedang melakukan praktikum kimia di laboratorium sekolah"
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="h-full w-full object-cover object-center"
          />
        )}
        {/* Measured scrim: preserves bright anime lab details while ensuring high text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/38 to-slate-950/28" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/82 via-slate-950/28 to-transparent" />
      </div>

      {/* Foreground Content: 4D Title + Autoplay Mute Button + Main App Menu */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-between px-4 sm:px-6 py-5 sm:py-7">
        {/* Top/Middle Hero Invitation */}
        <div className="max-w-2xl space-y-3.5 pt-1 sm:pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-300">
            <span>Kimia SMA Interaktif</span>
            <span aria-hidden="true">·</span>
            <span>Anime 3D &amp; 4D Lab</span>
            <span aria-hidden="true">·</span>
            <span>118 Unsur IUPAC</span>
          </div>

          <h1
            className="font-display font-extrabold tracking-tight text-white leading-[1.08] text-balance text-3d-hero"
            style={{ fontSize: 'clamp(2.1rem, 4.1vw, 3.6rem)' }}
          >
            Eksplorasi Kimia Nyata dalam Dunia 4D
          </h1>

          <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-lg font-medium drop-shadow">
            Praktikum langsung di lab anime 4D, tumbukan partikel &amp; bentuk molekul senyawa, hingga orbit elektron.
          </p>

          {/* Autoplay Music Mute/Unmute + Learning Objectives Trigger */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={musicMuted}
              className={`btn-3d inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                !musicMuted
                  ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-800 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-950 text-slate-200'
              }`}
            >
              {musicMuted ? (
                <VolumeX className="w-4 h-4 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {musicMuted ? 'Unmute: Tarian Elektron' : 'Mute Musik: Tarian Elektron'}
              </span>
              <Music className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setObjectivesOpen(true)}
              className="btn-3d inline-flex items-center gap-1.5 rounded-xl border border-white/25 border-b-[3px] border-b-slate-800 bg-slate-900/90 hover:bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-100 transition-all cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              Tujuan Pembelajaran
            </button>
          </div>
        </div>

        {/* Bottom Dock: Menu Utama Aplikasi (4 Tactile 3D Cards) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span className="font-display font-bold tracking-wide text-white text-3d-subtle">
              Menu Utama Aplikasi
            </span>
            <span className="font-medium text-sky-200/95 drop-shadow">
              Pengembang: <strong className="font-semibold text-white">Muhammad Fajri Ramadhan</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('periodic')}
              className="tile-3d group rounded-xl border border-white/15 border-b-[4px] border-b-sky-700/80 bg-slate-950/90 hover:bg-slate-900 hover:border-sky-400 p-4 text-left cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                  <Table2 className="w-4 h-4" />
                  <span>01 · Unsur &amp; Orbit</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-white text-3d-subtle">
                  Tabel Periodik 3D
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  118 unsur IUPAC &amp; orbit elektron interaktif.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('reaction')}
              className="tile-3d group rounded-xl border border-white/15 border-b-[4px] border-b-amber-600/80 bg-slate-950/90 hover:bg-slate-900 hover:border-amber-400 p-4 text-left cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Atom className="w-4 h-4" />
                  <span>02 · Ikatan Atom</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-white text-3d-subtle">
                  Simulasi Reaksi 3D
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  Transfer &amp; ikatan elektron valensi secara nyata.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('lab')}
              className="tile-3d group rounded-xl border border-white/15 border-b-[4px] border-b-emerald-600/80 bg-slate-950/90 hover:bg-slate-900 hover:border-emerald-400 p-4 text-left cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <FlaskConical className="w-4 h-4" />
                  <span>03 · Praktikum Nyata</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-white text-3d-subtle">
                  Laboratorium 3D SMA
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  Meja praktikum 3D interaktif Kelas X–XII.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="tile-3d group rounded-xl border border-white/15 border-b-[4px] border-b-indigo-600/80 bg-slate-950/90 hover:bg-slate-900 hover:border-indigo-400 p-4 text-left cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-400">
                  <ClipboardCheck className="w-4 h-4" />
                  <span>04 · Evaluasi</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-white text-3d-subtle">
                  Uji Kemampuan Siswa
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  10 soal kimia interaktif &amp; pembahasan ilmiah.
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Optional On-Demand Modal for Tujuan Pembelajaran */}
      {objectivesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="objectives-modal-title"
        >
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-5 sm:p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-semibold text-sky-400">Peta Kompetensi Kimia SMA</span>
                <h2 id="objectives-modal-title" className="font-display text-xl font-bold mt-0.5">
                  Tujuan Pembelajaran
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setObjectivesOpen(false)}
                aria-label="Tutup tujuan pembelajaran"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEARNING_OBJECTIVES.map((obj) => (
                <article
                  key={obj.code}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono font-semibold text-sky-400">
                      Kompetensi {obj.code}
                    </span>
                    <span>{obj.topic}</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-white">{obj.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{obj.description}</p>
                  <div className="border-t border-slate-800 pt-2 text-[11px] text-slate-300">
                    <span className="font-semibold text-sky-300">Capaian: </span>
                    {obj.targetSkill}
                  </div>
                </article>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setObjectivesOpen(false)}
                className="rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
