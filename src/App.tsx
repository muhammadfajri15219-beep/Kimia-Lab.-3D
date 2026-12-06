import { useEffect, useState } from 'react';
import { ELEMENTS_BY_SYMBOL } from './data/elements';
import { ChemicalElement } from './types/chemistry';
import { TopBar, AppTab } from './components/TopBar';
import { LandingPageView } from './components/LandingPageView';
import { PeriodicTableView } from './components/PeriodicTableView';
import { ReactionLabView } from './components/ReactionLabView';
import { VirtualLabView } from './components/VirtualLabView';
import { QuizView } from './components/QuizView';
import { GuideModal } from './components/GuideModal';
import { chemistrySound } from './utils/chemistryAudio';

function getInitialTab(): AppTab {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return 'periodic';
    }
  }
  return 'home';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(getInitialTab);
  const [selectedElement, setSelectedElement] = useState<ChemicalElement>(
    ELEMENTS_BY_SYMBOL['C']
  );
  const [reactionSeedElement, setReactionSeedElement] = useState<ChemicalElement | undefined>(
    undefined
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);

  useEffect(() => {
    const unsubscribe = chemistrySound.subscribe((muted) => {
      setMusicMuted(muted);
    });
    chemistrySound.startAutoplay();
    return () => {
      unsubscribe();
      chemistrySound.dispose();
    };
  }, []);

  const handleToggleMute = () => {
    const nextMuted = chemistrySound.toggleMute();
    setMusicMuted(nextMuted);
  };

  const handleSimulateReactionWith = (el: ChemicalElement) => {
    setReactionSeedElement(el);
    setActiveTab('reaction');
  };

  return (
    <div className="h-dvh w-full overflow-hidden flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'reaction') {
            setReactionSeedElement(undefined);
          }
        }}
        onOpenGuide={() => setGuideOpen(true)}
        musicMuted={musicMuted}
        onToggleMute={handleToggleMute}
      />

      <main className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        <div key={activeTab} className="h-full w-full animate-tab-fade">
          {activeTab === 'home' && (
            <LandingPageView
              onNavigate={setActiveTab}
              musicMuted={musicMuted}
              onToggleMute={handleToggleMute}
            />
          )}

          {activeTab === 'periodic' && (
            <PeriodicTableView
              selectedElement={selectedElement}
              onSelectElement={setSelectedElement}
              onSimulateReactionWith={handleSimulateReactionWith}
            />
          )}

          {activeTab === 'reaction' && (
            <ReactionLabView
              key={reactionSeedElement?.symbol ?? 'default'}
              initialElement={reactionSeedElement}
            />
          )}

          {activeTab === 'lab' && <VirtualLabView />}

          {activeTab === 'quiz' && <QuizView onNavigate={setActiveTab} />}
        </div>
      </main>

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
