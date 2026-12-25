import React, { useEffect, useMemo, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  Coins,
  Cpu,
  Flame,
  Leaf,
  Sparkles,
  Sprout,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { JennieMascot } from './AarohiMascot';
import {
  isSoundEnabled,
  playSparkleSound,
  setSoundEnabled,
  subscribeSoundChange,
} from '../shared/soundFx';

interface LandingPageProps {
  onEnterWorkspace: () => void;
}

interface BurstParticle {
  id: number;
  dx: number;
  dy: number;
  rotate: number;
  color: string;
  size: number;
  kind: 'leaf' | 'sparkle';
}

interface CloudSpec {
  id: number;
  top: string;
  width: number;
  height: number;
  duration: number;
  delay: number;
  opacity: number;
  tint: string;
}

type SkyMode = 'day' | 'sunset';

const FEATURE_ITEMS = [
  {
    icon: Cpu,
    label: '8 Coordinated AI Agents',
    detail: 'Supervisor to Validator',
    tone: 'text-[#84EBB2]',
  },
  {
    icon: Flame,
    label: 'Zero Stubble Burning',
    detail: '90–96% Residue Diverted',
    tone: 'text-[#FFD180]',
  },
  {
    icon: Coins,
    label: 'State Subsidy & Value Finder',
    detail: 'ROI + Carbon Impact',
    tone: 'text-[#9DF0C4]',
  },
];

const HUD_STATUS_PILLS = [
  { label: '8 AI Agents Ready', dot: 'bg-[#7EF0B1]', glow: 'hover:border-[#7EF0B1]/70 hover:shadow-[0_0_20px_rgba(126,240,177,0.35)]' },
  { label: 'Smart Subsidy Finder', dot: 'bg-[#F4CD72]', glow: 'hover:border-[#F4CD72]/70 hover:shadow-[0_0_20px_rgba(244,205,114,0.35)]' },
  { label: 'Zero-Burn Circular Tech', dot: 'bg-[#7CE8FF]', glow: 'hover:border-[#7CE8FF]/70 hover:shadow-[0_0_20px_rgba(124,232,255,0.35)]' },
];

const JENNIE_TIPS: string[] = [
  'Namaste! Ready to turn harvest stubble into soil value & profit? My 8 AI Agents calculate costs, subsidies & emissions in seconds!',
  'Tip: Happy Seeder & Super SMS let you sow wheat directly through rice mulch — saving water, time, and up to ₹3,000/acre in diesel!',
  'Circular value tip: Baling paddy straw for biomass plants or bio-CNG can earn ₹1,800–₹2,600 per tonne while keeping the sky clean!',
];

const DRIFTING_CLOUDS: CloudSpec[] = [
  { id: 1, top: '5%', width: 280, height: 100, duration: 48, delay: -8, opacity: 0.78, tint: '#FFFDF5' },
  { id: 2, top: '12%', width: 210, height: 78, duration: 36, delay: -22, opacity: 0.65, tint: '#FFF6DE' },
  { id: 3, top: '8%', width: 320, height: 112, duration: 56, delay: -34, opacity: 0.72, tint: '#FFFFFF' },
  { id: 4, top: '22%', width: 175, height: 64, duration: 40, delay: -14, opacity: 0.48, tint: '#FFEEC9' },
  { id: 5, top: '17%', width: 240, height: 84, duration: 44, delay: -29, opacity: 0.56, tint: '#FFF9E8' },
  { id: 6, top: '28%', width: 190, height: 68, duration: 52, delay: -4, opacity: 0.42, tint: '#FFF3D6' },
];

const BUTTERFLIES = [
  { id: 1, startX: '14%', startY: '62%', color: '#FFE082', delay: 0, dur: 11 },
  { id: 2, startX: '52%', startY: '72%', color: '#A6F7CB', delay: 2.4, dur: 13 },
  { id: 3, startX: '76%', startY: '56%', color: '#FFF3CC', delay: 4.1, dur: 10.5 },
];

function PuffyCloudSVG({ tint, skyMode }: { tint: string; skyMode: SkyMode }) {
  const bottomStop = skyMode === 'sunset' ? '#F2B880' : '#D9F0E2';
  const midStop = skyMode === 'sunset' ? '#FFE2B8' : tint;
  return (
    <svg viewBox="0 0 260 96" className="h-full w-full drop-shadow-[0_6px_14px_rgba(255,232,175,0.22)]" aria-hidden="true">
      <defs>
        <linearGradient id={`cloudGrad-${tint.replace('#', '')}-${skyMode}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="66%" stopColor={midStop} stopOpacity="0.88" />
          <stop offset="100%" stopColor={bottomStop} stopOpacity="0.56" />
        </linearGradient>
      </defs>
      <path
        d="M36,78 C16,78 6,66 10,54 C14,42 28,36 42,40 C48,20 72,10 96,18 C110,4 140,2 158,18 C178,12 204,22 208,42 C228,40 248,50 248,64 C248,74 236,78 220,78 Z"
        fill={`url(#cloudGrad-${tint.replace('#', '')}-${skyMode})`}
      />
    </svg>
  );
}

export function LandingPage({ onEnterWorkspace }: LandingPageProps) {
  const [bgFailed, setBgFailed] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [skyMode, setSkyMode] = useState<SkyMode>('sunset');
  const [tipIndex, setTipIndex] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [jennieExcited, setJennieExcited] = useState(false);
  const [reactionCount, setReactionCount] = useState(0);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());

  useEffect(() => subscribeSoundChange(setSoundOn), []);

  // Smooth spring-driven mouse parallax (normalized -1..1)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 75, damping: 22, mass: 0.5 });
  const smoothY = useSpring(mouseY, { stiffness: 75, damping: 22, mass: 0.5 });

  // Depth-separated transforms for sky, clouds, petals, hills/fields, and Jennie
  const bgParallaxX = useTransform(smoothX, [-1, 1], [-10, 10]);
  const bgParallaxY = useTransform(smoothY, [-1, 1], [-7, 7]);
  const cloudParallaxX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const cloudParallaxY = useTransform(smoothY, [-1, 1], [-9, 9]);
  const petalParallaxX = useTransform(smoothX, [-1, 1], [-28, 28]);
  const petalParallaxY = useTransform(smoothY, [-1, 1], [-18, 18]);
  const fieldParallaxX = useTransform(smoothX, [-1, 1], [-34, 34]);
  const fieldParallaxY = useTransform(smoothY, [-1, 1], [-10, 10]);
  const jennieParallaxX = useTransform(smoothX, [-1, 1], [12, -12]);
  const jennieParallaxY = useTransform(smoothY, [-1, 1], [8, -8]);

  // Typewriter text effect for Jennie's speech bubble
  useEffect(() => {
    const fullText = JENNIE_TIPS[tipIndex];
    setTypedText('');
    setIsTyping(true);
    let cursor = 0;

    const interval = window.setInterval(() => {
      cursor += 1;
      setTypedText(fullText.slice(0, cursor));
      if (cursor >= fullText.length) {
        window.clearInterval(interval);
        setIsTyping(false);
      }
    }, 18);

    return () => window.clearInterval(interval);
  }, [tipIndex]);

  const fireflies = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 17) % 88)}%`,
        top: `${16 + ((i * 23) % 72)}%`,
        size: 3 + (i % 4) * 1.6,
        delay: `${(i * 0.48).toFixed(2)}s`,
        duration: `${6 + (i % 5) * 1.3}s`,
        gold: i % 3 !== 0,
      })),
    []
  );

  const driftingLeaves = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        id: i,
        top: `${8 + ((i * 11) % 38)}%`,
        delay: `${-i * 2.2}s`,
        duration: `${13 + (i % 4) * 2.8}s`,
        color: i % 2 === 0 ? '#95F4BD' : '#F6D379',
        size: 10 + (i % 3) * 4,
      })),
    []
  );

  const burstParticles: BurstParticle[] = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 22;
        const distance = 76 + (i % 3) * 42;
        return {
          id: i,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance,
          rotate: (i % 2 === 0 ? 1 : -1) * (45 + i * 14),
          color: i % 3 === 0 ? '#F4C96B' : i % 3 === 1 ? '#6FE8A5' : '#FFFDF0',
          size: i % 2 === 0 ? 13 : 10,
          kind: i % 3 === 2 ? 'sparkle' : 'leaf',
        };
      }),
    []
  );

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    mouseX.set(nx);
    mouseY.set(ny);
  }

  function handlePointerLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  function handleLaunchClick() {
    if (bursting) return;
    setBursting(true);
    window.setTimeout(() => {
      onEnterWorkspace();
    }, 460);
  }

  function handleJennieTap() {
    setTipIndex((prev) => (prev + 1) % JENNIE_TIPS.length);
    setReactionCount((prev) => prev + 1);
    setJennieExcited(true);
    window.setTimeout(() => setJennieExcited(false), 1800);
  }

  const isDay = skyMode === 'day';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -32, scale: 1.015 }}
      transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between bg-[#0B1E14] text-white"
    >
      {/* Layer 1: Full-bleed anime landscape with parallax depth + Day/Golden-Hour lighting shift */}
      <motion.div
        style={{ x: bgParallaxX, y: bgParallaxY }}
        className="absolute -inset-6 pointer-events-none"
      >
        {!bgFailed ? (
          <img
            src="/src/assets/images/anime_ghibli_landscape_1798117527579.jpg"
            alt="Sunlit golden wheat and emerald paddy fields stretching toward distant mountains"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className={`animate-ken-burns h-full w-full object-cover object-center select-none transition-[filter] duration-700 ${
              isDay
                ? 'brightness-110 saturate-105 hue-rotate-[10deg]'
                : 'brightness-98 saturate-118 contrast-103'
            }`}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#1E5C8A] via-[#5EA68C] to-[#1A3F25]" />
        )}
      </motion.div>

      {/* Layer 2: Smooth Day / Golden-Hour atmospheric scrim */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{
          background: isDay
            ? 'linear-gradient(180deg, rgba(24, 118, 152, 0.28) 0%, rgba(45, 148, 108, 0.14) 44%, rgba(10, 44, 24, 0.68) 100%)'
            : 'linear-gradient(180deg, rgba(24, 18, 44, 0.42) 0%, rgba(180, 96, 36, 0.16) 44%, rgba(7, 24, 15, 0.80) 100%)',
        }}
      />

      {/* Layer 3: Shimmering Sunbeams (God Rays) reacting to Day / Golden-Hour */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="animate-sunbeam absolute -top-24 -right-24 h-[78vh] w-[52vw] rounded-full transition-all duration-700"
          style={{
            background: isDay
              ? 'conic-gradient(from 195deg at 88% 58%, rgba(255,255,235,0) 0deg, rgba(255,255,220,0.45) 14deg, rgba(255,255,235,0) 28deg, rgba(210,255,232,0.34) 44deg, rgba(255,255,235,0) 62deg, rgba(255,250,210,0.3) 78deg, rgba(255,255,235,0) 96deg)'
              : 'conic-gradient(from 195deg at 88% 58%, rgba(255,214,120,0) 0deg, rgba(255,200,98,0.48) 14deg, rgba(255,214,120,0) 28deg, rgba(255,234,170,0.38) 44deg, rgba(255,214,120,0) 62deg, rgba(255,180,90,0.34) 78deg, rgba(255,214,120,0) 96deg)',
            filter: 'blur(8px)',
          }}
        />
      </div>

      {/* Layer 4: Live Parallax Volumetric Drifting Clouds */}
      <motion.div
        style={{ x: cloudParallaxX, y: cloudParallaxY }}
        className="absolute -inset-x-6 top-0 h-[44vh] pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {DRIFTING_CLOUDS.map((c) => (
          <div
            key={c.id}
            style={{
              top: c.top,
              width: `${c.width}px`,
              height: `${c.height}px`,
              opacity: isDay ? Math.min(0.92, c.opacity + 0.1) : c.opacity,
              animationDuration: `${c.duration}s`,
              animationDelay: `${c.delay}s`,
            }}
            className="animate-cloud-across absolute left-0 transition-opacity duration-700"
          >
            <PuffyCloudSVG tint={c.tint} skyMode={skyMode} />
          </div>
        ))}
      </motion.div>

      {/* Layer 5: Soaring distant birds gliding across the sky */}
      <motion.div
        style={{ x: cloudParallaxX, y: cloudParallaxY }}
        className="absolute inset-x-0 top-0 h-[40vh] pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {[
          { top: '16%', delay: -2, dur: 24, scale: 1 },
          { top: '20%', delay: -2.8, dur: 24, scale: 0.78 },
          { top: '14%', delay: -14, dur: 28, scale: 0.85 },
          { top: '24%', delay: -14.7, dur: 28, scale: 0.65 },
          { top: '18%', delay: -15.4, dur: 28, scale: 0.72 },
        ].map((b, i) => (
          <div
            key={i}
            style={{
              top: b.top,
              animationDuration: `${b.dur}s`,
              animationDelay: `${b.delay}s`,
              transform: `scale(${b.scale})`,
            }}
            className="animate-bird-glide absolute left-0"
          >
            <svg width="26" height="12" viewBox="0 0 26 12" fill="none">
              <path
                d="M2,9 Q7,1 13,7 Q19,1 24,9"
                stroke="#182D28"
                strokeWidth="2"
                strokeLinecap="round"
                className="animate-wing-flap"
              />
            </svg>
          </div>
        ))}
      </motion.div>

      {/* Layer 6: Animated wind streaks */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[18, 36, 58, 74].map((topPct, idx) => (
          <div
            key={topPct}
            style={{
              top: `${topPct}%`,
              animationDelay: `${idx * 2.1}s`,
              animationDuration: `${8.5 + idx * 1.4}s`,
            }}
            className="animate-wind-streak absolute left-0 h-[1.5px] w-72 bg-gradient-to-r from-transparent via-[#FFF4C8]/80 to-transparent rounded-full"
          />
        ))}
      </div>

      {/* Layer 7: Drifting sunlit leaves/petals riding the breeze with deeper parallax */}
      <motion.div
        style={{ x: petalParallaxX, y: petalParallaxY }}
        className="absolute -inset-6 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {driftingLeaves.map((leaf) => (
          <div
            key={leaf.id}
            style={{
              top: leaf.top,
              left: 0,
              color: leaf.color,
              width: leaf.size,
              height: leaf.size,
              animationDuration: leaf.duration,
              animationDelay: leaf.delay,
            }}
            className="animate-leaf-float absolute"
          >
            <Leaf className="w-full h-full fill-current opacity-85 drop-shadow-[0_0_6px_rgba(255,230,140,0.6)]" />
          </div>
        ))}
      </motion.div>

      {/* Layer 8: Floating golden sunlight particles & fireflies */}
      <motion.div
        style={{ x: petalParallaxX, y: petalParallaxY }}
        className="absolute -inset-6 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {fireflies.map((p) => (
          <span
            key={p.id}
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
              backgroundColor: isDay ? (p.gold ? '#FFF5B8' : '#A8FFD1') : (p.gold ? '#FFE082' : '#95F4BD'),
              boxShadow: p.gold
                ? '0 0 12px 3px rgba(255, 214, 102, 0.78)'
                : '0 0 12px 3px rgba(127, 230, 173, 0.72)',
            }}
            className="animate-firefly absolute rounded-full"
          />
        ))}
      </motion.div>

      {/* Layer 9: Fluttering Anime Butterflies */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {BUTTERFLIES.map((bf) => (
          <motion.div
            key={bf.id}
            style={{ left: bf.startX, top: bf.startY }}
            className="absolute"
            animate={{
              x: [0, 56, 108, 42, -24, 0],
              y: [0, -28, 12, -38, -14, 0],
              rotate: [0, 8, -6, 10, -4, 0],
            }}
            transition={{
              duration: bf.dur,
              delay: bf.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <svg width="20" height="16" viewBox="0 0 20 16" className="animate-wing-flap drop-shadow-[0_0_8px_rgba(255,240,170,0.85)]">
              <ellipse cx="6" cy="6" rx="5" ry="4.5" transform="rotate(-25 6 6)" fill={bf.color} opacity="0.92" />
              <ellipse cx="14" cy="6" rx="5" ry="4.5" transform="rotate(25 14 6)" fill={bf.color} opacity="0.92" />
              <ellipse cx="7" cy="11" rx="3.2" ry="2.8" fill={bf.color} opacity="0.82" />
              <ellipse cx="13" cy="11" rx="3.2" ry="2.8" fill={bf.color} opacity="0.82" />
              <rect x="9.3" y="4" width="1.4" height="8" rx="1" fill="#3B2514" />
            </svg>
          </motion.div>
        ))}
      </div>

      {/* Layer 10: Dual out-of-phase swaying wheat & paddy foreground rows with strongest parallax */}
      <motion.div
        style={{ x: fieldParallaxX, y: fieldParallaxY }}
        className="absolute -inset-x-10 -bottom-2 h-32 sm:h-40 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 160"
          className="absolute inset-0 w-full h-full animate-wheat-sway-alt opacity-55"
          preserveAspectRatio="none"
        >
          <path
            d="M0,160 L0,110 Q210,82 420,108 T860,94 T1240,110 T1440,92 L1440,160 Z"
            fill={isDay ? '#1D5E38' : '#143D24'}
          />
          {Array.from({ length: 28 }, (_, i) => {
            const x = i * 54 + 20;
            const h = 52 + (i % 3) * 16;
            const lean = (i % 2 === 0 ? -1 : 1) * 12;
            return (
              <path
                key={i}
                d={`M ${x} 160 Q ${x + lean * 0.5} ${160 - h * 0.55} ${x + lean} ${160 - h}`}
                stroke={isDay ? '#9EF0B6' : '#85D99F'}
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                opacity="0.48"
              />
            );
          })}
        </svg>

        <svg
          viewBox="0 0 1440 160"
          className="relative w-full h-full animate-wheat-sway opacity-80"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="fieldGradFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDay ? '#22693D' : '#1B4F30'} stopOpacity="0.65" />
              <stop offset="100%" stopColor="#07150D" stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id="stalkGold" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#164226" />
              <stop offset="100%" stopColor={isDay ? '#D8F296' : '#F2C867'} />
            </linearGradient>
          </defs>
          <path
            d="M0,160 L0,118 Q180,92 380,116 T780,104 T1180,118 T1440,98 L1440,160 Z"
            fill="url(#fieldGradFront)"
          />
          {Array.from({ length: 34 }, (_, i) => {
            const x = i * 44 + 12;
            const h = 44 + (i % 4) * 14;
            const lean = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 4);
            return (
              <g key={i} opacity={i % 2 === 0 ? 0.68 : 0.48}>
                <path
                  d={`M ${x} 160 Q ${x + lean * 0.6} ${160 - h * 0.55} ${x + lean} ${160 - h}`}
                  stroke="url(#stalkGold)"
                  strokeWidth={i % 3 === 0 ? '2.4' : '1.6'}
                  fill="none"
                  strokeLinecap="round"
                />
                <ellipse
                  cx={x + lean}
                  cy={160 - h}
                  rx="3"
                  ry="8"
                  transform={`rotate(${lean * 1.4} ${x + lean} ${160 - h})`}
                  fill={i % 3 === 0 ? '#F4CD72' : '#73D99F'}
                />
              </g>
            );
          })}
        </svg>
      </motion.div>

      {/* Top Glass Header with Day / Golden-Hour Sky Toggle */}
      <header className="relative z-20 px-6 sm:px-10 pt-5 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#3BC47B] to-[#136038] shadow-lg shadow-black/25 ring-1 ring-white/25">
            <Sprout className="h-4.5 w-4.5 text-white" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white drop-shadow-sm whitespace-nowrap">
            CropCycle AI
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-sound="mute"
            onClick={() => {
              const next = !soundOn;
              setSoundEnabled(next);
              if (next) playSparkleSound(true);
            }}
            aria-label={soundOn ? 'Mute click sparkle sounds' : 'Enable click sparkle sounds'}
            title={soundOn ? 'Sound On' : 'Sound Muted'}
            className="inline-flex items-center justify-center h-9 w-9 text-white bg-white/14 hover:bg-white/24 backdrop-blur-md border border-white/25 hover:border-[#7EF0B1]/60 rounded-lg transition-all cursor-pointer"
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4 text-[#8CF0B8]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#CBD8CE]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSkyMode((m) => (m === 'day' ? 'sunset' : 'day'))}
            aria-label={`Switch to ${isDay ? 'Golden Hour Sunset' : 'Morning Day'} sky`}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-white/14 hover:bg-white/24 backdrop-blur-md border border-white/25 hover:border-[#F4CD72]/60 rounded-lg transition-all cursor-pointer whitespace-nowrap"
          >
            {isDay ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#FFF099]" />
                <span className="hidden sm:inline">Morning</span>
              </>
            ) : (
              <>
                <Sunset className="h-3.5 w-3.5 text-[#FFD180]" />
                <span className="hidden sm:inline">Golden Hour</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-sound="launch"
            onClick={handleLaunchClick}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-white/12 hover:bg-white/22 backdrop-blur-md border border-white/25 rounded-lg transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Open Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main Centered Hero Content */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-5 sm:px-10 py-8 sm:py-10">
        <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left 7 Cols: Title, Tagline, Feature Highlights, Glowing Launch CTA & HUD Status Pills */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0A1F14]/55 backdrop-blur-md border border-[#9CF0BF]/35 text-xs font-medium text-[#A9F5C9] shadow-sm">
                <Leaf className="h-3.5 w-3.5 text-[#F4CD72]" />
                <span>Topic 14 Agentic AI Capstone</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-[1.06] text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)] text-balance">
                CropCycle{' '}
                <span className="bg-gradient-to-r from-[#7EF0B1] via-[#F7DC88] to-[#F3B958] bg-clip-text text-transparent">
                  AI
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#EEF6F0] font-medium leading-relaxed max-w-2xl mx-auto lg:mx-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
                AI-Based Crop Residue Circular Economy &amp; Stubble Burning Reduction System
              </p>
            </motion.div>

            {/* 3 Glassmorphic Animated Feature Highlights */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto lg:mx-0"
            >
              {FEATURE_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.label}
                    whileHover={{ y: -4, scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                    className="rounded-xl bg-[#0A1E13]/58 backdrop-blur-md border border-white/22 hover:border-[#F4CD72]/55 px-3.5 py-3 text-left shadow-lg shadow-black/20"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className={`h-4 w-4 shrink-0 ${item.tone}`} />
                      <span className="font-mono text-[10px] text-[#B9D4C2]">
                        0{idx + 1}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white leading-snug">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#CBE0D2] mt-0.5">
                      {item.detail}
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Prominent Glowing Launch Button with Cinematic Golden Leaf & Sparkle Burst */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="pt-2 space-y-4"
            >
              <div className="flex items-center justify-center lg:justify-start">
                <div className="relative inline-flex items-center justify-center">
                  {bursting && (
                    <div
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      aria-hidden="true"
                    >
                      {/* Radiant golden shockwave ring */}
                      <motion.span
                        initial={{ scale: 0.4, opacity: 0.95 }}
                        animate={{ scale: 3.1, opacity: 0 }}
                        transition={{ duration: 0.52, ease: 'easeOut' }}
                        className="absolute h-20 w-44 rounded-full border-2 border-[#F4CD72] shadow-[0_0_24px_rgba(244,205,114,0.85)]"
                      />
                      {/* Golden leaf & star sparkle burst particles */}
                      {burstParticles.map((pt) => (
                        <motion.span
                          key={pt.id}
                          initial={{ x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0 }}
                          animate={{
                            x: pt.dx,
                            y: pt.dy,
                            scale: [0.9, 1.4, 0],
                            opacity: [1, 1, 0],
                            rotate: pt.rotate,
                          }}
                          transition={{ duration: 0.52, ease: 'easeOut' }}
                          style={{
                            width: pt.size,
                            height: pt.size,
                            color: pt.color,
                          }}
                          className="absolute flex items-center justify-center drop-shadow-[0_0_8px_rgba(255,224,130,0.9)]"
                        >
                          {pt.kind === 'sparkle' ? (
                            <Sparkles className="w-full h-full" />
                          ) : (
                            <Leaf className="w-full h-full fill-current" />
                          )}
                        </motion.span>
                      ))}
                    </div>
                  )}

                  <motion.button
                    type="button"
                    data-sound="launch"
                    onClick={handleLaunchClick}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                    className="animate-cta-aura relative z-10 inline-flex items-center gap-2.5 h-13 px-8 text-base font-bold text-[#091A11] bg-gradient-to-r from-[#7EF0B1] via-[#C6F2A6] to-[#F4C96B] hover:brightness-105 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <span>Open CropCycle AI</span>
                    <ArrowRight className="h-5 w-5" />
                  </motion.button>
                </div>
              </div>

              {/* 3 Sleek Translucent Anime HUD System Status Pills */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                {HUD_STATUS_PILLS.map((pill) => (
                  <motion.div
                    key={pill.label}
                    whileHover={{ y: -2, scale: 1.03 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 22 }}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0A1F14]/52 backdrop-blur-md border border-white/20 text-[11px] font-semibold tracking-wide text-[#E7F7EE] transition-all duration-200 ${pill.glow}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${pill.dot} shadow-[0_0_8px_currentColor]`} />
                    <span>{pill.label}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right 5 Cols: Interactive Waving Jennie Mascot + Typewriter Speech Bubble */}
          <motion.div
            style={{ x: jennieParallaxX, y: jennieParallaxY }}
            initial={{ opacity: 0, y: 26, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col items-center lg:items-end gap-4"
          >
            <div className="animate-float-slow flex flex-col items-center max-w-xs w-full">
              {/* Interactive Typewriter Speech Bubble */}
              <div
                onClick={handleJennieTap}
                role="button"
                tabIndex={0}
                data-sound="jennie"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleJennieTap();
                  }
                }}
                aria-label="Click to see next agri-tech tip from Jennie"
                className="relative mb-4 w-full rounded-2xl bg-[#FFFDF6]/95 backdrop-blur-md border border-[#F2D58E] px-4 py-3 text-[#12261A] shadow-xl shadow-black/25 min-h-[96px] flex flex-col justify-between cursor-pointer hover:border-[#35A86B] transition-colors"
              >
                <p className="text-xs sm:text-[13px] font-medium leading-relaxed">
                  “{typedText}
                  {isTyping ? (
                    <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#14653B] animate-pulse" />
                  ) : (
                    '”'
                  )}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-[#3C6A50]">
                  <span>Tip {tipIndex + 1} / {JENNIE_TIPS.length}</span>
                  <span>Tap Jennie for next tip</span>
                </div>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-4 w-4 rotate-45 bg-[#FFFDF6] border-r border-b border-[#F2D58E]"
                />
              </div>

              {/* Animated Waving Anime Character Card (Jennie) */}
              <JennieMascot
                onInteract={handleJennieTap}
                excited={jennieExcited}
                reactionCount={reactionCount}
              />
            </div>
          </motion.div>
        </div>
      </main>

      {/* Quiet bottom footer */}
      <footer className="relative z-20 px-6 sm:px-10 pb-5 flex items-center justify-center sm:justify-between text-[11px] text-[#CBE0D2]/90">
        <span className="drop-shadow-sm">
          Circular Economy · In-Situ &amp; Ex-Situ Planning
        </span>
        <span className="hidden sm:inline font-mono drop-shadow-sm">
          EN · हिंदी · Python &amp; Web
        </span>
      </footer>
    </motion.div>
  );
}
