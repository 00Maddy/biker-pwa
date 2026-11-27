// Web Battery API reader
export async function getBatteryStatus() {
  if ('getBattery' in navigator) {
    try {
      const battery = await navigator.getBattery();
      return {
        level: Math.round(battery.level * 100),
        charging: battery.charging
      };
    } catch (e) {
      console.warn('Battery fetch error:', e);
    }
  }
  return { level: 90, charging: false };
}
