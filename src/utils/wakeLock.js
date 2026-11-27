// Manages the Screen Wake Lock API to prevent phone screen from going black on bike handlebar mount
class ScreenWakeLock {
  constructor() {
    this.wakeLock = null;
    this.isSupported = 'wakeLock' in navigator;
  }

  async request() {
    if (!this.isSupported) return false;
    try {
      this.wakeLock = await navigator.wakeLock.request('screen');
      this.wakeLock.addEventListener('release', () => {
        this.wakeLock = null;
      });
      return true;
    } catch (err) {
      console.warn('Wake Lock request error:', err);
      return false;
    }
  }

  async release() {
    if (this.wakeLock) {
      try {
        await this.wakeLock.release();
        this.wakeLock = null;
      } catch (e) {
        console.warn('Wake Lock release error:', e);
      }
    }
  }

  isActive() {
    return this.wakeLock !== null;
  }
}

export const wakeLockManager = new ScreenWakeLock();
