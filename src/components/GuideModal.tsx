import React from 'react';
import { X, Atom, FlaskConical, Table2, ClipboardCheck } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="guide-modal-title" className="font-display text-xl font-bold text-slate-900">
              Panduan Belajar KimiaLab 3D
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Eksplorasi struktur atom, ikatan kimia 3D, praktikum virtual, dan uji pemahaman siswa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm text-slate-700">
          <div className="flex gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 border border-sky-200">
              <Table2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-900">
                1. Tabel Periodik &amp; Orbit Elektron 3D
              </h3>
              <p className="mt-1 leading-relaxed text-slate-600">
                Pilih salah satu dari 118 unsur untuk mengupas sifat fisik, reaktivitas kimia,
                konfigurasi elektron, serta memutar model 3D inti atom dan kulit elektronnya
                dalam mode Bohr 3D, Planar, maupun Orbital.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <Atom className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-900">
                2. Simulasi Reaksi Atom 3D
              </h3>
              <p className="mt-1 leading-relaxed text-slate-600">
                Saksikan bagaimana atom berikatan secara ionik (serah-terima elektron) maupun
                kovalen (berbagi pasangan elektron). Pilih reaksi populer atau pasangkan dua
                unsur apa saja untuk memprediksi ikatan kimianya.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-900">
                3. Laboratorium Kimia Virtual
              </h3>
              <p className="mt-1 leading-relaxed text-slate-600">
                Tuangkan reagen cair, padatan logam, atau indikator ke dalam gelas kimia 3D.
                Nyalakan pembakar Bunsen atau pengaduk magnetik untuk mengamati perubahan warna,
                endapan kristal, gelembung gas, pH larutan, dan suhu secara real-time.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-900">
                4. Uji Kemampuan &amp; Musik Kimia
              </h3>
              <p className="mt-1 leading-relaxed text-slate-600">
                Uji penguasaan materi melalui 10 soal pilihan ganda lengkap dengan petunjuk konsep
                dan pembahasan ilmiah. Anda juga dapat memutar musik ambient kimia di Beranda
                atau bilah bawah untuk suasana belajar yang lebih fokus.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <span className="text-xs font-medium text-slate-600">
            Pengembang: <strong className="font-semibold text-slate-900">Muhammad Fajri Ramadhan</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-600 hover:bg-sky-700 px-5 py-2 text-sm font-semibold text-white transition-colors"
          >
            Mulai Eksplorasi
          </button>
        </div>
      </div>
    </div>
  );
};
