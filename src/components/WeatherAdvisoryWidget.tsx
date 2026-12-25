import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Droplets,
  Leaf,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import type { IndianState } from '../shared/types.ts';
import {
  STATE_DISTRICTS,
  fetchLiveWeather,
  type LiveWeatherData,
  type WeatherConditionKind,
} from '../shared/weatherService.ts';

const STORAGE_KEY_LOCATION = 'cropcycle_weather_location_v1';
const STATES: IndianState[] = [
  'Punjab',
  'Haryana',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Maharashtra',
];

interface WeatherAdvisoryWidgetProps {
  preferredState?: IndianState;
}

function loadSavedLocation(fallbackState: IndianState): { state: IndianState; district: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOCATION);
    if (raw) {
      const parsed = JSON.parse(raw) as { state: IndianState; district: string };
      if (parsed?.state && STATE_DISTRICTS[parsed.state]) {
        const valid = STATE_DISTRICTS[parsed.state].some((d) => d.name === parsed.district);
        return {
          state: parsed.state,
          district: valid ? parsed.district : STATE_DISTRICTS[parsed.state][0].name,
        };
      }
    }
  } catch {
    // Ignore storage issues
  }
  return {
    state: fallbackState,
    district: STATE_DISTRICTS[fallbackState][0].name,
  };
}

/** Compact live animated SVG weather glyph for the top header bar & forecast strip */
function AnimatedWeatherGlyph({
  kind,
  size = 22,
}: {
  kind: WeatherConditionKind;
  size?: number;
}) {
  if (kind === 'sunny') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="overflow-visible">
        <g className="animate-weather-spin" style={{ transformOrigin: '14px 14px' }}>
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i * 45 * Math.PI) / 180;
            const x1 = 14 + Math.cos(angle) * 8.5;
            const y1 = 14 + Math.sin(angle) * 8.5;
            const x2 = 14 + Math.cos(angle) * 11.8;
            const y2 = 14 + Math.sin(angle) * 11.8;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#F59E0B"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            );
          })}
        </g>
        <circle cx="14" cy="14" r="5.5" fill="#FBBF24" />
      </svg>
    );
  }

  if (kind === 'rain' || kind === 'storm') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="overflow-hidden">
        <g className="animate-weather-cloud">
          <path
            d="M7,16 C4.5,16 3,14.3 3.5,12.2 C4,10.2 6,9 8,9.5 C9,6.5 12.2,5 15.2,6 C17.8,6.8 19,9 19,10.2 C21.5,10 23.8,11.8 23.8,13.8 C23.8,15.3 22.5,16 20.5,16 Z"
            fill={kind === 'storm' ? '#475569' : '#64748B'}
          />
        </g>
        {[8, 13.5, 19].map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1="17"
            x2={x - 2}
            y2="22"
            stroke={kind === 'storm' ? '#FACC15' : '#0EA5E9'}
            strokeWidth="1.9"
            strokeLinecap="round"
            style={{
              animationDelay: `${idx * 0.28}s`,
            }}
            className="animate-weather-rain"
          />
        ))}
      </svg>
    );
  }

  if (kind === 'windy') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path
          d="M4,11 H18 C20.5,11 21,7.5 18.2,7.5"
          stroke="#15803D"
          strokeWidth="2.1"
          fill="none"
          strokeLinecap="round"
          className="animate-weather-cloud"
        />
        <path
          d="M3,16 H22 C24.5,16 24.5,20 21.5,20"
          stroke="#0EA5E9"
          strokeWidth="2.1"
          fill="none"
          strokeLinecap="round"
          style={{ animationDelay: '0.4s' }}
          className="animate-weather-cloud"
        />
        <path
          d="M7,21 H14"
          stroke="#10B981"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === 'partly_cloudy') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="overflow-visible">
        <g className="animate-weather-spin" style={{ transformOrigin: '10px 10px' }}>
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={10 + Math.cos(rad) * 5.8}
                y1={10 + Math.sin(rad) * 5.8}
                x2={10 + Math.cos(rad) * 8}
                y2={10 + Math.sin(rad) * 8}
                stroke="#F59E0B"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            );
          })}
        </g>
        <circle cx="10" cy="10" r="4.2" fill="#FBBF24" />
        <g className="animate-weather-cloud">
          <path
            d="M9,21 C6.8,21 5.5,19.6 6,17.8 C6.4,16 8,15 9.8,15.4 C10.8,12.8 13.6,11.6 16.4,12.6 C18.4,13.3 19.6,15 19.6,16.2 C21.8,16 23.6,17.4 23.6,19 C23.6,20.3 22.4,21 20.8,21 Z"
            fill="#94A3B8"
          />
        </g>
      </svg>
    );
  }

  // cloudy / hazy
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <g className="animate-weather-cloud">
        <path
          d="M7,19 C4.5,19 3,17.4 3.5,15.4 C4,13.4 6,12.2 8,12.6 C9.2,9.4 12.6,8 15.8,9.2 C18.2,10 19.5,12.2 19.5,13.4 C22,13.2 24.2,14.8 24.2,16.8 C24.2,18.2 22.8,19 21,19 Z"
          fill="#64748B"
        />
      </g>
    </svg>
  );
}

const ADVISORY_STYLES = {
  emerald: {
    pill: 'bg-[#E5F6EC] border-[#A7DFBE] text-[#115E37]',
    dot: 'bg-[#1EA861]',
    icon: CheckCircle2,
  },
  amber: {
    pill: 'bg-[#FEF4DB] border-[#F0CE7D] text-[#8A5409]',
    dot: 'bg-[#D98D1A]',
    icon: AlertTriangle,
  },
  sky: {
    pill: 'bg-[#E2F3FC] border-[#9AD2F2] text-[#0E5278]',
    dot: 'bg-[#0284C7]',
    icon: CloudRain,
  },
  orange: {
    pill: 'bg-[#FEECE1] border-[#F5B993] text-[#9A3A0E]',
    dot: 'bg-[#EA580C]',
    icon: AlertTriangle,
  },
};

export function WeatherAdvisoryWidget({ preferredState }: WeatherAdvisoryWidgetProps) {
  const initialLoc = loadSavedLocation(preferredState ?? 'Punjab');
  const [stateName, setStateName] = useState<IndianState>(initialLoc.state);
  const [district, setDistrict] = useState<string>(initialLoc.district);
  const [open, setOpen] = useState(false);
  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sync automatically if user runs an analysis in a different state
  useEffect(() => {
    if (!preferredState || preferredState === stateName) return;
    setStateName(preferredState);
    setDistrict(STATE_DISTRICTS[preferredState][0].name);
  }, [preferredState]);

  // Persist selected location
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LOCATION, JSON.stringify({ state: stateName, district }));
    } catch {
      // Ignore storage issues
    }
  }, [stateName, district]);

  // Fetch live weather when state/district changes
  async function loadWeather(force = false) {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLiveWeather(stateName, district, force);
      setWeather(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load live weather.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWeather(false);
  }, [stateName, district]);

  // Close popover on click outside or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const kind: WeatherConditionKind = weather?.kind ?? 'partly_cloudy';
  const advStyle = ADVISORY_STYLES[weather?.advisory.tone ?? 'emerald'];
  const AdvIcon = advStyle.icon;

  // Dynamic animated card header backdrop matching real live condition
  const headerGradient =
    kind === 'sunny'
      ? 'from-[#1D6BA6] via-[#2B95B8] to-[#D99B38]'
      : kind === 'rain' || kind === 'storm'
        ? 'from-[#1B2B44] via-[#26425E] to-[#1A3548]'
        : kind === 'windy'
          ? 'from-[#14473A] via-[#1B6B5B] to-[#2E8978]'
          : kind === 'partly_cloudy'
            ? 'from-[#1E5B7D] via-[#3A7D93] to-[#4E8F7B]'
            : 'from-[#334155] via-[#475569] to-[#3A5147]';

  return (
    <div ref={containerRef} className="relative">
      {/* Compact Live Animated Weather Button in Top Header Bar */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Open live weather and farming advisory"
        title={
          weather
            ? `${weather.district}, ${weather.state} · ${weather.temperatureC}°C · ${weather.advisory.badge}`
            : 'Live Weather & Farming Advisory'
        }
        className={`relative inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
          open
            ? 'bg-white border-[#3BC47B] shadow-sm ring-2 ring-[#3BC47B]/25'
            : 'bg-white/85 hover:bg-white border-[#D2DCD1] hover:border-[#8FBCA1]'
        }`}
      >
        <AnimatedWeatherGlyph kind={kind} size={22} />
        <span className="text-xs font-bold text-[#122017] tabular-nums">
          {weather ? `${Math.round(weather.temperatureC)}°C` : loading ? '…' : '--°'}
        </span>
        <span className="hidden md:inline text-[11px] font-medium text-[#526458]">
          {weather ? weather.district : district}
        </span>
        {/* Live advisory dot */}
        <span
          aria-hidden="true"
          className={`absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full ring-2 ring-[#EBF0EA] ${advStyle.dot}`}
        />
      </button>

      {/* Popover Animated Weather & Farming Advisory Card */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 mt-2.5 w-[340px] sm:w-[376px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-[#CEDBCE] shadow-2xl shadow-[#0A1F14]/22 overflow-hidden z-50"
          >
            {/* Animated Live Sky Scene Header */}
            <div className={`relative p-4 text-white bg-gradient-to-br ${headerGradient} overflow-hidden`}>
              {/* Live weather effects inside card */}
              <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
                {kind === 'sunny' && (
                  <>
                    <div
                      className="animate-sunbeam absolute -top-10 -right-10 h-44 w-44 rounded-full"
                      style={{
                        background:
                          'conic-gradient(from 0deg, rgba(255,244,180,0.05) 0deg, rgba(255,244,180,0.45) 18deg, rgba(255,244,180,0.05) 36deg, rgba(255,230,140,0.35) 54deg, rgba(255,244,180,0.05) 72deg)',
                        filter: 'blur(4px)',
                      }}
                    />
                    {[20, 48, 72].map((l, i) => (
                      <span
                        key={l}
                        style={{ left: `${l}%`, top: `${22 + i * 20}%`, animationDelay: `${i * 0.9}s` }}
                        className="animate-firefly absolute h-1.5 w-1.5 rounded-full bg-[#FFF5B8] shadow-[0_0_8px_2px_rgba(255,230,130,0.85)]"
                      />
                    ))}
                  </>
                )}

                {(kind === 'cloudy' || kind === 'partly_cloudy') && (
                  <>
                    <div className="animate-weather-cloud absolute top-2 -right-4 h-12 w-32 rounded-full bg-white/18 blur-[2px]" />
                    <div
                      style={{ animationDelay: '1.2s' }}
                      className="animate-weather-cloud absolute top-9 left-8 h-9 w-24 rounded-full bg-white/14 blur-[2px]"
                    />
                  </>
                )}

                {(kind === 'rain' || kind === 'storm') && (
                  <>
                    {Array.from({ length: 14 }, (_, i) => (
                      <span
                        key={i}
                        style={{
                          left: `${6 + ((i * 7.2) % 90)}%`,
                          top: `${(i * 11) % 30}%`,
                          animationDelay: `${(i * 0.14).toFixed(2)}s`,
                        }}
                        className="animate-weather-rain absolute h-5 w-[1.5px] rounded-full bg-gradient-to-b from-transparent via-[#BAE6FD] to-[#E0F2FE]"
                      />
                    ))}
                  </>
                )}

                {kind === 'windy' && (
                  <>
                    {[20, 46, 72].map((t, i) => (
                      <span
                        key={t}
                        style={{ top: `${t}%`, animationDelay: `${i * 1.4}s`, animationDuration: '4.5s' }}
                        className="animate-wind-streak absolute left-0 h-[1.5px] w-36 rounded-full bg-gradient-to-r from-transparent via-white/75 to-transparent"
                      />
                    ))}
                    <Leaf className="animate-leaf-float absolute top-2 left-0 h-3.5 w-3.5 text-[#A7F3D0]/80 fill-current" />
                  </>
                )}
              </div>

              {/* Header top controls */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-white/95">
                  <MapPin className="h-3.5 w-3.5 text-[#FDE68A]" />
                  <span>
                    {district}, {stateName}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => loadWeather(true)}
                    disabled={loading}
                    aria-label="Refresh weather data"
                    className="p-1.5 rounded-lg bg-white/12 hover:bg-white/24 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close weather card"
                    className="p-1.5 rounded-lg bg-white/12 hover:bg-white/24 transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Main Temperature & Animated Icon */}
              <div className="relative z-10 mt-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-display text-3xl font-bold tracking-tight tabular-nums leading-none">
                    {weather ? `${weather.temperatureC}°C` : loading ? 'Loading…' : '--'}
                  </div>
                  <div className="text-xs text-white/90 mt-1 font-medium">
                    {weather ? weather.conditionLabel : error ? 'Offline / retry' : 'Fetching live sky…'}
                  </div>
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/16 backdrop-blur-sm border border-white/20">
                  <AnimatedWeatherGlyph kind={kind} size={38} />
                </div>
              </div>

              {/* State & District Selectors */}
              <div className="relative z-10 mt-3.5 grid grid-cols-2 gap-2">
                <select
                  aria-label="Select state for weather"
                  value={stateName}
                  onChange={(e) => {
                    const nextState = e.target.value as IndianState;
                    setStateName(nextState);
                    setDistrict(STATE_DISTRICTS[nextState][0].name);
                  }}
                  className="h-8 rounded-lg bg-[#0B1E14]/45 backdrop-blur-sm border border-white/25 px-2 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#FDE68A]"
                >
                  {STATES.map((s) => (
                    <option key={s} value={s} className="text-[#122017]">
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select district for weather"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="h-8 rounded-lg bg-[#0B1E14]/45 backdrop-blur-sm border border-white/25 px-2 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#FDE68A]"
                >
                  {STATE_DISTRICTS[stateName].map((d) => (
                    <option key={d.name} value={d.name} className="text-[#122017]">
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Body: Metrics + Color-Coded Farming Advisory + Short-Term Forecast */}
            <div className="p-4 space-y-3.5">
              {error && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#991B1B]">
                  {error}
                </div>
              )}

              {weather && (
                <>
                  {/* Current Condition Metrics */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#F4F8F4] border border-[#DCE8DD] px-2.5 py-2 text-center">
                      <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#5A6E61] uppercase">
                        <Thermometer className="h-3 w-3 text-[#D97706]" />
                        <span>Temp</span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-[#122017] tabular-nums">
                        {weather.temperatureC}°C
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F4F8F4] border border-[#DCE8DD] px-2.5 py-2 text-center">
                      <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#5A6E61] uppercase">
                        <Droplets className="h-3 w-3 text-[#0284C7]" />
                        <span>Humidity</span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-[#122017] tabular-nums">
                        {weather.humidityPct}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F4F8F4] border border-[#DCE8DD] px-2.5 py-2 text-center">
                      <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#5A6E61] uppercase">
                        <Wind className="h-3 w-3 text-[#15803D]" />
                        <span>Wind</span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-[#122017] tabular-nums">
                        {weather.windSpeedKmh} <span className="text-[10px] font-medium">km/h</span>
                      </div>
                    </div>
                  </div>

                  {/* Color-Coded Farming Suitability Advisory */}
                  <div className={`rounded-xl border p-3 space-y-1.5 ${advStyle.pill}`}>
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <AdvIcon className="h-4 w-4 shrink-0" />
                      <span>{weather.advisory.badge}</span>
                    </div>
                    <p className="text-[11.5px] leading-relaxed opacity-90">
                      {weather.advisory.guidance}
                    </p>
                    <p className="text-[11px] font-medium opacity-85 pt-0.5 border-t border-current/15">
                      Action tip: {weather.advisory.tip}
                    </p>
                  </div>

                  {/* Short-Term Forecast */}
                  <div>
                    <div className="text-[11px] font-semibold text-[#56685C] uppercase tracking-wider mb-2">
                      4-Day Forecast
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {weather.forecast.map((day) => (
                        <div
                          key={day.date}
                          className="rounded-xl bg-[#F7FAF7] border border-[#E0EBE1] px-2 py-2 flex flex-col items-center text-center gap-1"
                        >
                          <span className="text-[10px] font-semibold text-[#3B4F42]">
                            {day.dayLabel}
                          </span>
                          <AnimatedWeatherGlyph kind={day.kind} size={22} />
                          <div className="text-[11px] font-bold text-[#122017] tabular-nums">
                            {day.tempMaxC}°{' '}
                            <span className="text-[#728578] font-medium">{day.tempMinC}°</span>
                          </div>
                          <span className="text-[9.5px] font-mono text-[#0369A1]">
                            {day.rainProbPct}% rain
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
