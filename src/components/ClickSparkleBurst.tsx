import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Sparkles } from 'lucide-react';

interface BurstParticle {
  id: number;
  dx: number;
  dy: number;
  rotate: number;
  size: number;
  color: string;
  kind: 'leaf' | 'star' | 'dot';
  duration: number;
  delay: number;
}

interface ClickBurst {
  id: number;
  x: number;
  y: number;
  isLarge: boolean;
  particles: BurstParticle[];
}

const LEAF_COLORS = ['#7EF0B1', '#4ED68A', '#F6D379', '#FFE49E', '#B4F7C7'];
const STAR_COLORS = ['#FFF9D6', '#FFE184', '#FFFFFF', '#A8FFDB'];

let nextBurstId = 1;

function makeParticles(count: number, radiusBase: number): BurstParticle[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const distance = radiusBase * (0.55 + Math.random() * 0.85);
    const roll = i % 5;
    const kind: BurstParticle['kind'] =
      roll === 0 || roll === 3 ? 'leaf' : roll === 1 || roll === 4 ? 'star' : 'dot';

    return {
      id: i,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance - (14 + Math.random() * 20),
      rotate: (Math.random() > 0.5 ? 1 : -1) * (60 + Math.random() * 140),
      size:
        kind === 'leaf'
          ? 12 + Math.random() * 6
          : kind === 'star'
            ? 10 + Math.random() * 6
            : 4 + Math.random() * 4,
      color:
        kind === 'leaf'
          ? LEAF_COLORS[i % LEAF_COLORS.length]
          : STAR_COLORS[i % STAR_COLORS.length],
      kind,
      duration: 0.58 + Math.random() * 0.34,
      delay: Math.random() * 0.06,
    };
  });
}

export function ClickSparkleBurst() {
  const [bursts, setBursts] = useState<ClickBurst[]>([]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const clickable = target.closest('button, [role="button"]') as HTMLElement | null;
      if (!clickable) return;
      if (
        (clickable as HTMLButtonElement).disabled ||
        clickable.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }

      const soundType = clickable.getAttribute('data-sound');
      if (soundType === 'none') return;

      const x = e.clientX || clickable.getBoundingClientRect().left + clickable.offsetWidth / 2;
      const y = e.clientY || clickable.getBoundingClientRect().top + clickable.offsetHeight / 2;
      const isLarge = soundType === 'launch' || soundType === 'jennie';
      const id = nextBurstId++;

      const burst: ClickBurst = {
        id,
        x,
        y,
        isLarge,
        particles: makeParticles(isLarge ? 20 : 13, isLarge ? 92 : 62),
      };

      setBursts((prev) => [...prev.slice(-6), burst]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, 1050);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  if (bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
    >
      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: burst.x, top: burst.y }}
          className="absolute"
        >
          {/* Radiant golden glitter flash ring */}
          <motion.span
            initial={{ scale: 0.2, opacity: 0.9 }}
            animate={{ scale: burst.isLarge ? 2.4 : 1.7, opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 h-12 w-12 rounded-full border-2 border-[#FFE699] shadow-[0_0_20px_rgba(255,228,130,0.85)]"
          />

          {/* Glitter stars, shimmering dust dots & floating leaves */}
          {burst.particles.map((pt) => (
            <motion.span
              key={pt.id}
              initial={{ x: 0, y: 0, scale: 0.25, opacity: 1, rotate: 0 }}
              animate={{
                x: pt.dx,
                y: pt.dy,
                scale: [0.6, 1.3, 0.8, 0],
                opacity: [1, 1, 0.9, 0],
                rotate: pt.rotate,
              }}
              transition={{
                duration: pt.duration,
                delay: pt.delay,
                ease: 'easeOut',
              }}
              style={{
                width: pt.size,
                height: pt.size,
                color: pt.color,
                backgroundColor: pt.kind === 'dot' ? pt.color : undefined,
                boxShadow:
                  pt.kind === 'dot'
                    ? `0 0 10px 2px ${pt.color}`
                    : undefined,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center ${
                pt.kind === 'dot'
                  ? 'rounded-full'
                  : 'drop-shadow-[0_0_8px_rgba(255,232,140,0.9)]'
              }`}
            >
              {pt.kind === 'leaf' && <Leaf className="h-full w-full fill-current" />}
              {pt.kind === 'star' && <Sparkles className="h-full w-full" />}
            </motion.span>
          ))}
        </div>
      ))}
    </div>
  );
}
