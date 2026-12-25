import type { IndianState } from './types.ts';

export type WeatherConditionKind = 'sunny' | 'partly_cloudy' | 'cloudy' | 'rain' | 'windy' | 'storm';

export interface DistrictOption {
  name: string;
  lat: number;
  lon: number;
}

export const STATE_DISTRICTS: Record<IndianState, DistrictOption[]> = {
  Punjab: [
    { name: 'Ludhiana', lat: 30.901, lon: 75.8573 },
    { name: 'Amritsar', lat: 31.634, lon: 74.8723 },
    { name: 'Patiala', lat: 30.3398, lon: 76.3869 },
    { name: 'Bathinda', lat: 30.211, lon: 74.9455 },
  ],
  Haryana: [
    { name: 'Karnal', lat: 29.6857, lon: 76.9905 },
    { name: 'Hisar', lat: 29.1492, lon: 75.7217 },
    { name: 'Kurukshetra', lat: 29.9695, lon: 76.8783 },
    { name: 'Sirsa', lat: 29.5321, lon: 75.0318 },
  ],
  'Uttar Pradesh': [
    { name: 'Meerut', lat: 28.9845, lon: 77.7064 },
    { name: 'Lucknow', lat: 26.8467, lon: 80.9462 },
    { name: 'Varanasi', lat: 25.3176, lon: 82.9739 },
    { name: 'Bareilly', lat: 28.367, lon: 79.4304 },
  ],
  'Madhya Pradesh': [
    { name: 'Indore', lat: 22.7196, lon: 75.8577 },
    { name: 'Bhopal', lat: 23.2599, lon: 77.4126 },
    { name: 'Jabalpur', lat: 23.1815, lon: 79.9864 },
    { name: 'Ujjain', lat: 23.1765, lon: 75.7885 },
  ],
  Maharashtra: [
    { name: 'Nagpur', lat: 21.1458, lon: 79.0882 },
    { name: 'Nashik', lat: 19.9975, lon: 73.7898 },
    { name: 'Pune', lat: 18.5204, lon: 73.8567 },
    { name: 'Amravati', lat: 20.9374, lon: 77.7796 },
  ],
};

export interface DailyForecastItem {
  date: string;
  dayLabel: string;
  tempMaxC: number;
  tempMinC: number;
  rainProbPct: number;
  windMaxKmh: number;
  kind: WeatherConditionKind;
  conditionLabel: string;
}

export interface FarmingAdvisory {
  tone: 'emerald' | 'amber' | 'sky' | 'orange';
  badge: string;
  guidance: string;
  tip: string;
}

export interface LiveWeatherData {
  state: IndianState;
  district: string;
  fetchedAt: string;
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  rainMm: number;
  weatherCode: number;
  isDay: boolean;
  kind: WeatherConditionKind;
  conditionLabel: string;
  advisory: FarmingAdvisory;
  forecast: DailyForecastItem[];
}

const CACHE_KEY_PREFIX = 'cropcycle_weather_cache_v1_';
const CACHE_TTL_MS = 15 * 60 * 1000;

function decodeWmoCode(code: number, windKmh: number): { kind: WeatherConditionKind; label: string } {
  if (code >= 95) return { kind: 'storm', label: 'Thunderstorm' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { kind: 'rain', label: code >= 80 ? 'Rain Showers' : 'Light Rain' };
  }
  if (code >= 71 && code <= 77) return { kind: 'cloudy', label: 'Cold Mist' };
  if (windKmh >= 24 && code <= 3) return { kind: 'windy', label: 'Breezy / Windy' };
  if (code === 0) return { kind: 'sunny', label: 'Clear Sky' };
  if (code === 1 || code === 2) return { kind: 'partly_cloudy', label: 'Partly Cloudy' };
  if (code === 3 || code === 45 || code === 48) {
    return { kind: 'cloudy', label: code >= 45 ? 'Hazy / Fog' : 'Overcast' };
  }
  return { kind: 'partly_cloudy', label: 'Mild Sky' };
}

export function computeFarmingAdvisory(
  kind: WeatherConditionKind,
  tempC: number,
  humidityPct: number,
  windKmh: number,
  rainMm: number,
  tomorrowRainProb: number
): FarmingAdvisory {
  if (kind === 'storm' || kind === 'rain' || rainMm >= 1 || tomorrowRainProb >= 60) {
    return {
      tone: 'sky',
      badge: 'Rain Expected – Delay Field Operations',
      guidance:
        'Hold off on baling and dry straw stacking until moisture drops below 18% to avoid spoilage.',
      tip: 'Use this moisture window for PUSA Bio-Decomposer spraying once heavy rain stops.',
    };
  }
  if (windKmh >= 20 || kind === 'windy') {
    return {
      tone: 'amber',
      badge: 'High Wind – Avoid Residue Burning',
      guidance:
        'Elevated wind speeds rapidly spread smoke plumes and sparks across neighboring plots.',
      tip: 'Prefer in-situ Happy Seeder mulching or wait for calm morning winds before spraying.',
    };
  }
  if (tempC >= 38) {
    return {
      tone: 'orange',
      badge: 'Peak Heat – Work Early Morning',
      guidance:
        'High afternoon heat dries soil rapidly and strains tractor operators during harvest.',
      tip: 'Run straw reapers or Super Seeders between 6 AM–10 AM to preserve soil moisture.',
    };
  }
  if (humidityPct >= 82) {
    return {
      tone: 'amber',
      badge: 'High Moisture – Dry Straw Before Baling',
      guidance:
        'Damp straw heats up in storage bales and reduces calorific value for biomass plants.',
      tip: 'Turn loose residue for 1 day of sun curing or switch to direct in-situ decomposition.',
    };
  }
  return {
    tone: 'emerald',
    badge: 'Optimal for Harvesting & Mulching',
    guidance:
      'Calm winds, low rain risk, and balanced humidity create ideal conditions for clean residue work.',
    tip: 'Great window for Happy Seeder direct sowing, raking, or baling for CBG buyers.',
  };
}

function getDayLabel(isoDate: string, idx: number): string {
  if (idx === 0) return 'Today';
  if (idx === 1) return 'Tomorrow';
  try {
    const dt = new Date(`${isoDate}T12:00:00`);
    return dt.toLocaleDateString('en-IN', { weekday: 'short' });
  } catch {
    return isoDate.slice(5);
  }
}

function readCachedWeather(state: IndianState, district: string): LiveWeatherData | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${state}_${district}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveWeatherData;
    const age = Date.now() - new Date(parsed.fetchedAt).getTime();
    if (Number.isFinite(age) && age < CACHE_TTL_MS) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchLiveWeather(
  state: IndianState,
  districtName: string,
  forceRefresh = false
): Promise<LiveWeatherData> {
  const options = STATE_DISTRICTS[state];
  const district = options.find((d) => d.name === districtName) ?? options[0];

  if (!forceRefresh) {
    const cached = readCachedWeather(state, district.name);
    if (cached) return cached;
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${district.lat}&longitude=${district.lon}` +
    `&current=temperature_2m,relative_humidity_2m,rain,weather_code,wind_speed_10m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=Asia%2FKolkata&forecast_days=4`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather service unavailable (${response.status})`);
  }

  const json = await response.json();
  const current = json.current;
  const daily = json.daily;

  const tempC = Math.round(Number(current.temperature_2m ?? 0) * 10) / 10;
  const humidityPct = Math.round(Number(current.relative_humidity_2m ?? 0));
  const windKmh = Math.round(Number(current.wind_speed_10m ?? 0) * 10) / 10;
  const rainMm = Math.round(Number(current.rain ?? 0) * 10) / 10;
  const weatherCode = Number(current.weather_code ?? 0);
  const isDay = Number(current.is_day ?? 1) === 1;

  const decoded = decodeWmoCode(weatherCode, windKmh);

  const forecast: DailyForecastItem[] = (daily?.time ?? [])
    .slice(0, 4)
    .map((dateStr: string, idx: number) => {
      const code = Number(daily.weather_code?.[idx] ?? 0);
      const maxWind = Math.round(Number(daily.wind_speed_10m_max?.[idx] ?? 0));
      const d = decodeWmoCode(code, maxWind);
      return {
        date: dateStr,
        dayLabel: getDayLabel(dateStr, idx),
        tempMaxC: Math.round(Number(daily.temperature_2m_max?.[idx] ?? tempC)),
        tempMinC: Math.round(Number(daily.temperature_2m_min?.[idx] ?? tempC - 6)),
        rainProbPct: Math.round(Number(daily.precipitation_probability_max?.[idx] ?? 0)),
        windMaxKmh: maxWind,
        kind: d.kind,
        conditionLabel: d.label,
      };
    });

  const tomorrowRainProb = Math.max(
    forecast[0]?.rainProbPct ?? 0,
    forecast[1]?.rainProbPct ?? 0
  );

  const data: LiveWeatherData = {
    state,
    district: district.name,
    fetchedAt: new Date().toISOString(),
    temperatureC: tempC,
    humidityPct,
    windSpeedKmh: windKmh,
    rainMm,
    weatherCode,
    isDay,
    kind: decoded.kind,
    conditionLabel: decoded.label,
    advisory: computeFarmingAdvisory(
      decoded.kind,
      tempC,
      humidityPct,
      windKmh,
      rainMm,
      tomorrowRainProb
    ),
    forecast,
  };

  try {
    localStorage.setItem(`${CACHE_KEY_PREFIX}${state}_${district.name}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }

  return data;
}
