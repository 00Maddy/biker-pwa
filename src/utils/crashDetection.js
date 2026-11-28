// Automated Motorcycle Crash & Impact Detector using DeviceMotionEvent
export class CrashDetector {
  constructor(onCrashDetected) {
    this.onCrashDetected = onCrashDetected;
    this.isActive = false;
    this.lastImpactTime = 0;
    this.currentSpeedKmh = 0;
    this.motionHandler = this.handleMotion.bind(this);
  }

  updateSpeed(speedKmh) {
    this.currentSpeedKmh = speedKmh || 0;
  }

  async requestPermissionAndStart() {
    if (this.isActive) return true;

    // iOS 13+ requires explicit user gesture permission for DeviceMotionEvent
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const response = await DeviceMotionEvent.requestPermission();
        if (response !== 'granted') {
          console.warn('Motion permission not granted for crash detection');
          return false;
        }
      } catch (err) {
        console.warn('Motion permission request error:', err);
        return false;
      }
    }

    if (typeof window !== 'undefined' && 'ondevicemotion' in window) {
      window.addEventListener('devicemotion', this.motionHandler, false);
      this.isActive = true;
      return true;
    }

    return false;
  }

  stop() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('devicemotion', this.motionHandler, false);
    }
    this.isActive = false;
  }

  handleMotion(event) {
    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc) return;

    const x = acc.x || 0;
    const y = acc.y || 0;
    const z = acc.z || 0;

    // Total G-force magnitude (m/s^2)
    const magnitude = Math.sqrt(x * x + y * y + z * z);

    // Normal gravity is ~9.8 m/s^2.
    // Impact threshold: > 32 m/s^2 (~3.2G severe shock/collision)
    const now = Date.now();
    if (magnitude > 32 && (now - this.lastImpactTime > 15000)) {
      this.lastImpactTime = now;
      this.onCrashDetected?.({
        magnitude: magnitude.toFixed(1),
        speed: this.currentSpeedKmh,
        timestamp: new Date().toLocaleTimeString()
      });
    }
  }

  // Safe manual simulator for desk/demo testing
  simulateCrash() {
    this.onCrashDetected?.({
      magnitude: '34.2',
      speed: this.currentSpeedKmh || 45,
      timestamp: new Date().toLocaleTimeString()
    });
  }
}
