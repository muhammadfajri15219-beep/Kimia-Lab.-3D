import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';

export type AppTab = 'home' | 'periodic' | 'reaction' | 'lab' | 'quiz';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenGuide: () => void;
  musicMuted: boolean;
  onToggleMute: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenGuide,
  musicMuted,
  onToggleMute,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if iframe restricts fullscreen API
    }
  };

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'home', label: 'Beranda' },
    { id: 'periodic', label: 'Tabel Periodik' },
    { id: 'reaction', label: 'Simulasi 3D' },
    { id: 'lab', label: 'Laboratorium' },
    { id: 'quiz', label: 'Uji Soal' },
  ];

  const isHome = activeTab === 'home';

  return (
    <header
      className={`shrink-0 z-30 border-b transition-colors ${
        isHome
          ? 'border-slate-800/80 bg-slate-950/95 text-white'
          : 'border-slate-200 bg-white text-slate-900'
      }`}
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 sm:gap-6 px-3 sm:px-5 py-1.5">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
            isHome ? 'text-white' : 'text-slate-900'
          }`}
        >
          KimiaLab 3D
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Navigasi utama" className="flex items-center gap-3 sm:gap-5 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                  active
                    ? isHome
                      ? 'text-sky-400 font-semibold'
                      : 'text-sky-700 font-semibold'
                    : isHome
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-0.5 ${
                      isHome ? 'bg-sky-400' : 'bg-sky-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact action group (Mute + Fullscreen + primary Panduan CTA) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={musicMuted}
            aria-label={musicMuted ? 'Aktifkan suara musik Tarian Elektron' : 'Mute musik Tarian Elektron'}
            title={musicMuted ? 'Unmute Tarian Elektron' : 'Mute Tarian Elektron'}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
              !musicMuted
                ? 'border-emerald-500/70 bg-emerald-600 text-white hover:bg-emerald-500'
                : isHome
                  ? 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {musicMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">
              {musicMuted ? 'Muted' : 'Tarian Elektron'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
            className={`hidden sm:inline-flex items-center justify-center rounded-lg border p-1.5 transition-colors cursor-pointer ${
              isHome
                ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              isHome
                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            Panduan
          </button>
        </div>
      </div>
    </header>
  );
};
