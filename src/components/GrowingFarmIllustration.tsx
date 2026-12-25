import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface GrowingFarmIllustrationProps {
  isGreen: boolean;
}

const SPROUTS = [
  { x: 34, h: 24, delay: 0.05 },
  { x: 64, h: 30, delay: 0.12 },
  { x: 96, h: 26, delay: 0.18 },
  { x: 128, h: 34, delay: 0.24 },
  { x: 162, h: 28, delay: 0.3 },
  { x: 196, h: 35, delay: 0.36 },
  { x: 230, h: 27, delay: 0.42 },
  { x: 262, h: 32, delay: 0.48 },
  { x: 294, h: 25, delay: 0.54 },
];

export function GrowingFarmIllustration({ isGreen }: GrowingFarmIllustrationProps) {
  const prefersReduced = useReducedMotion();
  const transitionDur = prefersReduced ? 0 : 0.9;

  return (
    <div
      aria-label={
        isGreen
          ? 'Illustration of a thriving green farm after approving a no-burn plan'
          : 'Illustration of a smoky farm field awaiting no-burn plan approval'
      }
      className={`relative rounded-xl border overflow-hidden transition-colors duration-700 ${
        isGreen
          ? 'border-[#A7DFBE] bg-[#EBF7F0]'
          : 'border-[#D8D0C2] bg-[#F2EFEA]'
      }`}
    >
      <svg
        viewBox="0 0 328 112"
        className="w-full h-24 sm:h-28 block"
        preserveAspectRatio="xMidYMid slice"
        role="img"
      >
        <defs>
          <linearGradient id="farmSkySmoky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8A8E91" />
            <stop offset="65%" stopColor="#C4BDB1" />
            <stop offset="100%" stopColor="#DFD2BC" />
          </linearGradient>
          <linearGradient id="farmSkyGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#58B7EA" />
            <stop offset="60%" stopColor="#B6E8F6" />
            <stop offset="100%" stopColor="#E9F9E6" />
          </linearGradient>
          <linearGradient id="soilSmoky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8E7963" />
            <stop offset="100%" stopColor="#635140" />
          </linearGradient>
          <linearGradient id="soilGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38AE64" />
            <stop offset="100%" stopColor="#1B6D3C" />
          </linearGradient>
        </defs>

        {/* Sky Layers */}
        <rect width="328" height="112" fill="url(#farmSkySmoky)" />
        <motion.rect
          width="328"
          height="112"
          fill="url(#farmSkyGreen)"
          initial={false}
          animate={{ opacity: isGreen ? 1 : 0 }}
          transition={{ duration: transitionDur }}
        />

        {/* Sun (dim behind haze → radiant golden when green) */}
        <motion.g
          initial={false}
          animate={{
            opacity: isGreen ? 1 : 0.45,
            scale: isGreen ? 1.08 : 0.9,
          }}
          transition={{ duration: transitionDur }}
          style={{ transformOrigin: '274px 28px' }}
        >
          <circle cx="274" cy="28" r="18" fill={isGreen ? '#FFE88A' : '#E2D8C5'} opacity="0.35" />
          <circle cx="274" cy="28" r="10.5" fill={isGreen ? '#FBBF24' : '#CFC6B4'} />
        </motion.g>

        {/* Distant hills */}
        <path
          d="M0,74 Q74,46 158,68 T328,58 L328,112 L0,112 Z"
          fill={isGreen ? '#5CB57B' : '#9E9689'}
          className="transition-colors duration-700"
        />

        {/* Soft puffy clean cloud (visible after approval) */}
        <motion.g
          initial={false}
          animate={{
            opacity: isGreen ? 0.92 : 0,
            x: isGreen && !prefersReduced ? [0, 8, 0] : 0,
          }}
          transition={{
            opacity: { duration: transitionDur },
            x: { duration: 7, repeat: Infinity, ease: 'easeInOut' },
          }}
        >
          <path
            d="M42,30 C34,30 30,24 34,19 C38,14 46,14 50,18 C54,12 64,12 68,18 C74,17 80,21 80,26 C80,29 76,30 72,30 Z"
            fill="#FFFFFF"
          />
        </motion.g>

        {/* Smoke wisps (fade away smoothly once no-burn plan approved) */}
        <motion.g
          initial={false}
          animate={{ opacity: isGreen ? 0 : 0.78 }}
          transition={{ duration: transitionDur }}
        >
          {[
            { cx: 78, cy: 62, rx: 22, ry: 9, delay: 0 },
            { cx: 144, cy: 52, rx: 28, ry: 11, delay: 0.4 },
            { cx: 218, cy: 60, rx: 24, ry: 10, delay: 0.8 },
          ].map((s, idx) => (
            <motion.ellipse
              key={idx}
              cx={s.cx}
              cy={s.cy}
              rx={s.rx}
              ry={s.ry}
              fill="#7A7671"
              animate={
                !isGreen && !prefersReduced
                  ? { y: [0, -10, -18], opacity: [0.65, 0.42, 0.1] }
                  : { y: 0, opacity: 0.5 }
              }
              transition={
                !isGreen && !prefersReduced
                  ? { duration: 3.6, delay: s.delay, repeat: Infinity, ease: 'easeOut' }
                  : { duration: 0.2 }
              }
            />
          ))}
        </motion.g>

        {/* Foreground soil/field base */}
        <path
          d="M0,84 Q88,72 174,84 T328,78 L328,112 L0,112 Z"
          fill="url(#soilSmoky)"
        />
        <motion.path
          d="M0,84 Q88,72 174,84 T328,78 L328,112 L0,112 Z"
          fill="url(#soilGreen)"
          initial={false}
          animate={{ opacity: isGreen ? 1 : 0 }}
          transition={{ duration: transitionDur }}
        />

        {/* Dry stubble lines when smoky */}
        <motion.g
          initial={false}
          animate={{ opacity: isGreen ? 0 : 0.7 }}
          transition={{ duration: transitionDur }}
        >
          {SPROUTS.map((sp) => (
            <line
              key={sp.x}
              x1={sp.x}
              y1="92"
              x2={sp.x + (sp.x % 2 === 0 ? 4 : -4)}
              y2="84"
              stroke="#5A4736"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
        </motion.g>

        {/* Growing lush green crop sprouts (bloom upward after approval) */}
        <g>
          {SPROUTS.map((sp, i) => (
            <motion.g
              key={sp.x}
              initial={false}
              animate={{
                scaleY: isGreen ? 1 : 0,
                opacity: isGreen ? 1 : 0,
              }}
              transition={{
                duration: prefersReduced ? 0 : 0.65,
                delay: prefersReduced ? 0 : isGreen ? sp.delay : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ transformOrigin: `${sp.x}px 96px` }}
            >
              <path
                d={`M ${sp.x} 96 Q ${sp.x + (i % 2 === 0 ? 5 : -5)} ${96 - sp.h * 0.55} ${sp.x + (i % 2 === 0 ? 3 : -3)} ${96 - sp.h}`}
                stroke="#0F5A2E"
                strokeWidth="2.3"
                fill="none"
                strokeLinecap="round"
              />
              <ellipse
                cx={sp.x - 5}
                cy={96 - sp.h * 0.62}
                rx="5"
                ry="2.6"
                transform={`rotate(-28 ${sp.x - 5} ${96 - sp.h * 0.62})`}
                fill="#7EF0B1"
              />
              <ellipse
                cx={sp.x + 5}
                cy={96 - sp.h * 0.78}
                rx="5"
                ry="2.6"
                transform={`rotate(28 ${sp.x + 5} ${96 - sp.h * 0.78})`}
                fill="#F4CD72"
              />
            </motion.g>
          ))}
        </g>

        {/* Tiny cheerful blossoms when thriving green */}
        <motion.g
          initial={false}
          animate={{ opacity: isGreen ? 1 : 0 }}
          transition={{ duration: transitionDur, delay: prefersReduced ? 0 : 0.45 }}
        >
          <circle cx="48" cy="96" r="2.2" fill="#FFF3B0" />
          <circle cx="146" cy="98" r="2.5" fill="#FFFFFF" />
          <circle cx="246" cy="95" r="2.2" fill="#FFE082" />
        </motion.g>

        {/* Small gentle golden dot fluttering above green crops */}
        {isGreen && !prefersReduced && (
          <motion.circle
            cx="164"
            cy="46"
            r="2.4"
            fill="#FFE082"
            animate={{ x: [-12, 18, -12], y: [0, -8, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
      </svg>

      {/* Compact single-line caption bar */}
      <div
        className={`px-3 py-1.5 flex items-center justify-between text-[10.5px] font-semibold border-t transition-colors duration-700 ${
          isGreen
            ? 'bg-[#E1F4E9] border-[#B4E2C6] text-[#115E37]'
            : 'bg-[#ECE8E0] border-[#D8D0C2] text-[#5C5348]'
        }`}
      >
        <span>{isGreen ? 'Growing Green Farm' : 'Smoky Baseline Field'}</span>
        <span className="font-mono text-[10px] opacity-85">
          {isGreen ? 'No-burn approved' : 'Approve to clear sky'}
        </span>
      </div>
    </div>
  );
}
