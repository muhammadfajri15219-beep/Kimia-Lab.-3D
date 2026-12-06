const TARIAN_ELEKTRON_SRC = '/assets/aistudio/Tarian_Elektron_1128acfb.mp3';

// Autoplay soundtrack engine for Tarian Elektron with mute-only control.
class ChemistrySoundEngine {
  private audio: HTMLAudioElement | null = null;
  private isMuted = false;
  private unlockAttached = false;
  private listeners = new Set<(muted: boolean) => void>();

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.audio) {
      const el = new Audio(TARIAN_ELEKTRON_SRC);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0.52;
      el.muted = this.isMuted;
      el.addEventListener('volumechange', () => {
        if (this.audio) {
          this.isMuted = this.audio.muted;
          this.notify();
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  private notify(): void {
    for (const cb of this.listeners) {
      cb(this.isMuted);
    }
  }

  public subscribe(cb: (muted: boolean) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public getStatus(): { isMuted: boolean; trackTitle: string } {
    return {
      isMuted: this.isMuted,
      trackTitle: 'Tarian Elektron',
    };
  }

  private attachUnlockListener(): void {
    if (this.unlockAttached || typeof window === 'undefined') return;
    this.unlockAttached = true;

    const unlock = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      this.unlockAttached = false;
      const audio = this.ensureAudio();
      if (audio && audio.paused) {
        audio.muted = this.isMuted;
        void audio.play().catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlock, { capture: true, once: true });
    window.addEventListener('keydown', unlock, { capture: true, once: true });
  }

  public startAutoplay(): void {
    const audio = this.ensureAudio();
    if (!audio) return;
    audio.muted = this.isMuted;
    try {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Browser blocked autoplay before user gesture; resume seamlessly on first interaction
          this.attachUnlockListener();
        });
      }
    } catch {
      this.attachUnlockListener();
    }
  }

  public setMuted(muted: boolean): boolean {
    this.isMuted = muted;
    const audio = this.ensureAudio();
    if (audio) {
      audio.muted = muted;
      if (audio.paused) {
        void audio.play().catch(() => {
          this.attachUnlockListener();
        });
      }
    }
    this.notify();
    return this.isMuted;
  }

  public toggleMute(): boolean {
    return this.setMuted(!this.isMuted);
  }

  public dispose(): void {
    if (this.audio) {
      this.audio.pause();
    }
  }
}

export const chemistrySound = new ChemistrySoundEngine();
