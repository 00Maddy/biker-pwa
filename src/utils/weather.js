// Free Open-Meteo Weather API client (No API key needed!)
export async function fetchCurrentWeather(lat, lng) {
  if (lat == null || lng == null) return null;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(
      4
    )}&current=temperature_2m,precipitation,weather_code,wind_speed_10m&hourly=precipitation_probability&forecast_days=1`;

    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const current = data.current;
    const rainChance = data.hourly?.precipitation_probability?.[new Date().getHours()] || 0;

    // Interpret WMO weather code
    const code = current?.weather_code || 0;
    let condition = 'Clear';
    let icon = '☀️';

    if (code >= 1 && code <= 3) {
      condition = 'Partly Cloudy';
      icon = '⛅';
    } else if (code >= 45 && code <= 48) {
      condition = 'Foggy / Mist';
      icon = '🌫️';
    } else if (code >= 51 && code <= 67) {
      condition = 'Rain Showers';
      icon = '🌧️';
    } else if (code >= 80 && code <= 99) {
      condition = 'Heavy Thunderstorm';
      icon = '⛈️';
    }

    return {
      tempC: Math.round(current?.temperature_2m || 0),
      condition,
      icon,
      windKmh: Math.round(current?.wind_speed_10m || 0),
      rainChance,
      isRainWarning: rainChance > 40 || code >= 51
    };
  } catch (err) {
    console.warn('Weather fetch error:', err);
    return null;
  }
}
