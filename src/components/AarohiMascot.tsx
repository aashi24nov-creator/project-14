import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Leaf, Sparkles, Wheat } from 'lucide-react';

interface AarohiMascotProps {
  onInteract?: () => void;
  excited?: boolean;
  reactionCount?: number;
}

const FRAME_WAVE_A = '/src/assets/images/anime_aarohi_wave_a_1798118064817.jpg';
const FRAME_WAVE_B = '/src/assets/images/anime_aarohi_wave_b_1798118080349.jpg';
const FRAME_BLINK = '/src/assets/images/anime_aarohi_blink_1798118079412.jpg';

const REACTION_POPS = [
  { id: 1, x: -78, y: -96, delay: 0, rotate: -18, kind: 'heart' as const, color: '#FF9BB2' },
  { id: 2, x: 76, y: -88, delay: 0.04, rotate: 16, kind: 'sparkle' as const, color: '#FFE58F' },
  { id: 3, x: -102, y: -40, delay: 0.06, rotate: -28, kind: 'leaf' as const, color: '#7EF0B1' },
  { id: 4, x: 102, y: -36, delay: 0.08, rotate: 24, kind: 'leaf' as const, color: '#F6D379' },
  { id: 5, x: -42, y: -116, delay: 0.03, rotate: 10, kind: 'sparkle' as const, color: '#FFFFFF' },
  { id: 6, x: 46, y: -112, delay: 0.09, rotate: -12, kind: 'heart' as const, color: '#A6F7CB' },
];

export function JennieMascot({
  onInteract,
  excited = false,
  reactionCount = 0,
}: AarohiMascotProps) {
  const [hovered, setHovered] = useState(false);
  const [waveRight, setWaveRight] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [smileShift, setSmileShift] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const fastWave = hovered || excited;

  // Authentic crisp 2-keyframe Japanese anime hand-wave cycle
  useEffect(() => {
    const intervalMs = fastWave ? 240 : 520;
    const timer = window.setInterval(() => {
      setWaveRight((prev) => !prev);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [fastWave]);

  // Natural periodic eye blink (independent of hand wave position)
  useEffect(() => {
    let blinkTimeout: number | undefined;
    let openTimeout: number | undefined;

    const scheduleBlink = () => {
      const waitMs = 2600 + Math.random() * 2400;
      blinkTimeout = window.setTimeout(() => {
        setBlinking(true);
        openTimeout = window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 160);
      }, waitMs);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
      if (openTimeout) window.clearTimeout(openTimeout);
    };
  }, []);

  // Cute joyful closed-eye smile expression shift whenever Jennie is clicked
  useEffect(() => {
    if (reactionCount === 0) return;
    setSmileShift(true);
    const t = window.setTimeout(() => setSmileShift(false), 950);
    return () => window.clearTimeout(t);
  }, [reactionCount]);

  const showClosedEyes = blinking || smileShift;

  return (
    <motion.div
      role="button"
      tabIndex={0}
      data-sound="jennie"
      aria-label="Jennie waving hello — click for a helpful tip"
      onClick={onInteract}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onInteract?.();
        }
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      animate={
        reactionCount > 0 && excited
          ? { y: [0, -10, 0, -4, 0], rotate: [0, -1.5, 1.5, 0] }
          : { y: 0, rotate: 0 }
      }
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="relative cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4CD72] rounded-3xl"
    >
      {/* Sparkle & Heart-Leaf Pop Burst on click */}
      <AnimatePresence>
        {reactionCount > 0 && (
          <div
            key={reactionCount}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
          >
            {REACTION_POPS.map((pop) => (
              <motion.span
                key={pop.id}
                initial={{ opacity: 0, scale: 0.2, x: 0, y: -12, rotate: 0 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  scale: [0.3, 1.25, 1, 0.5],
                  x: pop.x,
                  y: pop.y,
                  rotate: pop.rotate,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.85, delay: pop.delay, ease: 'easeOut' }}
                style={{ color: pop.color }}
                className="absolute drop-shadow-[0_0_8px_rgba(255,240,180,0.85)]"
              >
                {pop.kind === 'heart' ? (
                  <Heart className="h-5 w-5 fill-current" />
                ) : pop.kind === 'leaf' ? (
                  <Leaf className="h-5 w-5 fill-current" />
                ) : (
                  <Sparkles className="h-5 w-5" />
                )}
              </motion.span>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Golden-emerald outer portrait frame */}
      <div
        className={`relative rounded-3xl p-1.5 bg-gradient-to-br from-[#7EF0B1] via-[#F4CD72] to-[#23995B] shadow-2xl transition-shadow duration-300 ${
          excited
            ? 'shadow-[0_0_32px_rgba(244,205,114,0.65)]'
            : 'shadow-black/45'
        }`}
      >
        <div className="relative h-64 w-64 sm:h-72 sm:w-72 rounded-[20px] overflow-hidden bg-[#163623]">
          {!imgFailed ? (
            <>
              {/* Subtle breathing zoom container */}
              <motion.div
                className="relative h-full w-full"
                animate={{
                  scale: [1, 1.022, 1],
                  y: [0, -2, 0],
                }}
                transition={{
                  duration: 3.6,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                {/* Frame A: Open palm waving left */}
                <img
                  src={FRAME_WAVE_A}
                  alt="Anime agri-tech guide Jennie waving hello with a glowing leaf tablet"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />

                {/* Frame B: Same exact anime painting, hand tilted right */}
                <img
                  src={FRAME_WAVE_B}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-center"
                  style={{ opacity: waveRight ? 1 : 0 }}
                />

                {/* Blink / Happy Smile Expression Shift Layer masked softly to her eyes */}
                <img
                  src={FRAME_BLINK}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-center pointer-events-none"
                  style={{
                    opacity: showClosedEyes ? 1 : 0,
                    transition: smileShift ? 'opacity 140ms ease-out' : 'none',
                    maskImage:
                      'radial-gradient(ellipse 20% 10% at 52.5% 33.5%, black 60%, transparent 100%)',
                    WebkitMaskImage:
                      'radial-gradient(ellipse 20% 10% at 52.5% 33.5%, black 60%, transparent 100%)',
                  }}
                />
              </motion.div>

              {/* Soft rosy cheek glow during excited smile reaction */}
              <AnimatePresence>
                {smileShift && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 46% 42%, rgba(255,155,178,0.22) 0%, transparent 18%), radial-gradient(circle at 60% 40%, rgba(255,155,178,0.22) 0%, transparent 18%)',
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Soft pulsing glow over the holographic leaf tablet */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute left-[18%] bottom-[10%] h-[22%] w-[36%] rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(94, 247, 255, 0.34) 0%, rgba(126, 240, 177, 0.14) 50%, transparent 78%)',
                }}
                animate={{ opacity: [0.35, 0.9, 0.35], scale: [0.94, 1.08, 0.94] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Expressive anime twinkle & motion lines near her waving hand */}
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 64 64"
                className="pointer-events-none absolute left-[3%] top-[30%] h-14 w-14"
                animate={{ opacity: waveRight ? 0.95 : 0.25, rotate: waveRight ? 6 : -8 }}
                transition={{ duration: fastWave ? 0.2 : 0.35 }}
              >
                <path
                  d="M16,22 Q8,30 14,42"
                  stroke="#FFF3B0"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M10,16 Q0,30 8,48"
                  stroke="#9DF5C4"
                  strokeWidth="1.8"
                  fill="none"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              </motion.svg>

              {/* Tiny floating sunlight sparkles inside portrait */}
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute right-[16%] top-[24%] h-1.5 w-1.5 rounded-full bg-[#FFF5B8] shadow-[0_0_8px_2px_rgba(255,230,130,0.9)]"
                animate={{ y: [0, -14, 0], opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute left-[12%] top-[22%] h-1.5 w-1.5 rounded-full bg-[#B4FFD3] shadow-[0_0_8px_2px_rgba(126,240,177,0.85)]"
                animate={{ y: [0, -18, 0], opacity: [0.25, 0.95, 0.25] }}
                transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
              />
            </>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1B5736] to-[#0D2417] text-[#CBE7D5] p-4 text-center">
              <Wheat className="h-12 w-12 text-[#F4CD72] mb-2" />
              <span className="text-xs font-semibold">CropCycle Guide</span>
            </div>
          )}
        </div>

        {/* Bottom nameplate */}
        <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-3.5 py-1 rounded-full bg-[#0C2015]/95 border border-[#7EF0B1]/55 text-[11px] font-semibold text-[#DDF7E8] shadow-md flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7EF0B1] animate-pulse" />
          <span>Jennie · Agri-Tech Guide</span>
        </div>
      </div>
    </motion.div>
  );
}
