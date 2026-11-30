// Intercepts Helmet Bluetooth Headset & Handlebar Media Button clicks using navigator.mediaSession
export class HeadsetButtonManager {
  constructor(onButtonAction) {
    this.onButtonAction = onButtonAction; // ('NEXT' | 'PREV' | 'PLAY_PAUSE') => void
    this.silentAudio = null;
    this.isActive = false;
  }

  activate() {
    if (!('mediaSession' in navigator)) return false;

    // Create a tiny silent audio element to ensure browser keeps MediaSession active
    if (!this.silentAudio) {
      // 0.5s silent wave audio data URI
      this.silentAudio = new Audio(
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'
      );
      this.silentAudio.loop = true;
    }

    this.silentAudio.play().catch(() => {});

    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'BIKERWALA Helmet Remote',
      artist: 'Live Squad Radar',
      album: 'Handlebar Intercom'
    });

    // Intercept Headset / Handlebar buttons
    navigator.mediaSession.setActionHandler('nexttrack', () => {
      this.vibrate();
      this.onButtonAction?.('NEXT'); // e.g., Toggle Mic or Regroup
    });

    navigator.mediaSession.setActionHandler('previoustrack', () => {
      this.vibrate();
      this.onButtonAction?.('PREV'); // e.g., Fuel
    });

    navigator.mediaSession.setActionHandler('play', () => {
      this.vibrate();
      this.onButtonAction?.('PLAY_PAUSE');
    });

    navigator.mediaSession.setActionHandler('pause', () => {
      this.vibrate();
      this.onButtonAction?.('PLAY_PAUSE');
    });

    this.isActive = true;
    return true;
  }

  vibrate() {
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }
  }

  deactivate() {
    if (this.silentAudio) {
      this.silentAudio.pause();
    }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('nexttrack', null);
      navigator.mediaSession.setActionHandler('previoustrack', null);
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
    }
    this.isActive = false;
  }
}
