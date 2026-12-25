import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, Download, Leaf, Sparkles } from 'lucide-react';
import type { AnalysisResult, PathwayEvaluation } from '../shared/types.ts';

const JENNIE_CHEERING_IMG = '/src/assets/images/anime_jennie_cheering_1798204793688.jpg';

interface ZeroBurnBadgeCardProps {
  result: AnalysisResult;
  pathway: PathwayEvaluation;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function ZeroBurnBadgeCard({ result, pathway }: ZeroBurnBadgeCardProps) {
  const [downloading, setDownloading] = useState(false);

  const farmerName =
    result.decision?.reviewerName?.trim() ||
    result.input.farmerName?.trim() ||
    'Proud Farmer';

  const approvedDate = result.decision?.decidedAt
    ? new Date(result.decision.decidedAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  const co2Tonnes = (pathway.co2AvoidedKg / 1000).toFixed(2);
  const smokeKg = pathway.pm25AvoidedKg.toFixed(1);

  const fallingLeaves = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${4 + ((i * 7.4) % 92)}%`,
        delay: `${(i * 0.45).toFixed(2)}s`,
        duration: `${4.8 + (i % 4) * 1.1}s`,
        color: i % 3 === 0 ? '#F4CD72' : i % 3 === 1 ? '#7EF0B1' : '#A7F3D0',
        size: 11 + (i % 3) * 4,
      })),
    []
  );

  async function handleDownloadBadge() {
    if (downloading) return;
    setDownloading(true);
    try {
      const width = 1200;
      const height = 720;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Deep emerald botanical gradient background
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#0D2B1D');
      bg.addColorStop(0.5, '#15442D');
      bg.addColorStop(1, '#091F15');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft warm golden radial highlight behind Jennie
      const glow = ctx.createRadialGradient(255, 360, 40, 255, 360, 280);
      glow.addColorStop(0, 'rgba(244, 205, 114, 0.38)');
      glow.addColorStop(1, 'rgba(244, 205, 114, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Double gold ornamental border
      drawRoundedRect(ctx, 26, 26, width - 52, height - 52, 28);
      ctx.strokeStyle = '#E8BE5E';
      ctx.lineWidth = 4;
      ctx.stroke();

      drawRoundedRect(ctx, 42, 42, width - 84, height - 84, 20);
      ctx.strokeStyle = 'rgba(126, 240, 177, 0.48)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Load cheering Jennie portrait
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = JENNIE_CHEERING_IMG;
      });

      // Draw circular golden portrait frame + Jennie
      const cx = 250;
      const cy = 345;
      const radius = 152;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
      const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
      ringGrad.addColorStop(0, '#7EF0B1');
      ringGrad.addColorStop(0.5, '#F4CD72');
      ringGrad.addColorStop(1, '#26A662');
      ctx.fillStyle = ringGrad;
      ctx.fill();
      ctx.restore();

      if (img.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();
      }

      // Caption under portrait
      drawRoundedRect(ctx, cx - 120, cy + radius - 14, 240, 42, 21);
      ctx.fillStyle = '#091B12';
      ctx.fill();
      ctx.strokeStyle = '#7EF0B1';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#DDF7E8';
      ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Jennie · Proud of You!', cx, cy + radius + 13);

      // Right column text content
      const tx = 470;
      ctx.textAlign = 'left';

      // Pledge pill
      drawRoundedRect(ctx, tx, 94, 250, 44, 22);
      ctx.fillStyle = 'rgba(244, 205, 114, 0.2)';
      ctx.fill();
      ctx.strokeStyle = '#F4CD72';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFE499';
      ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('✦  ZERO-BURN PLEDGE', tx + 24, 123);

      // Title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 46px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Zero-Burn Farmer', tx, 204);

      ctx.fillStyle = '#9CEFB9';
      ctx.font = '500 22px "DM Sans", sans-serif';
      ctx.fillText('Awarded for choosing clean, residue-free harvest stewardship', tx, 244);

      // Farmer name
      ctx.fillStyle = '#F7DC88';
      ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(farmerName.slice(0, 28), tx, 318);

      // Chosen method
      ctx.fillStyle = '#CBE4D5';
      ctx.font = '600 18px "DM Sans", sans-serif';
      ctx.fillText('CHOSEN ZERO-BURN METHOD', tx, 366);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(pathway.name.slice(0, 40), tx, 402);

      // Two metric cards: CO2 Avoided & Smoke Avoided
      drawRoundedRect(ctx, tx, 442, 310, 114, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(126, 240, 177, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#A6F4C8';
      ctx.font = '600 16px "DM Sans", sans-serif';
      ctx.fillText('EST. CO₂ AVOIDED', tx + 24, 476);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${co2Tonnes} t`, tx + 24, 526);

      drawRoundedRect(ctx, tx + 332, 442, 310, 114, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 205, 114, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFE499';
      ctx.font = '600 16px "DM Sans", sans-serif';
      ctx.fillText('SMOKE (PM2.5) AVOIDED', tx + 356, 476);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${smokeKg} kg`, tx + 356, 526);

      // Footer date & signature
      ctx.fillStyle = '#A8C9B5';
      ctx.font = '500 19px "DM Sans", sans-serif';
      ctx.fillText(`Pledge Date: ${approvedDate}`, tx, 616);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#7EF0B1';
      ctx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('CropCycle AI · Clean Air Harvest', width - 72, 616);

      const safeName = farmerName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'Farmer';
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Zero-Burn-Pledge-${safeName}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl border-2 border-[#E6BA56] shadow-2xl shadow-[#0A2416]/25 text-white"
      style={{
        background: 'linear-gradient(135deg, #0D2E1E 0%, #16472E 48%, #0B2117 100%)',
      }}
    >
      {/* Animated Falling Emerald & Golden Leaves */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {fallingLeaves.map((leaf) => (
          <motion.span
            key={leaf.id}
            style={{
              left: leaf.left,
              top: '-24px',
              color: leaf.color,
              width: leaf.size,
              height: leaf.size,
            }}
            className="absolute"
            animate={{
              y: ['0px', '380px'],
              x: [0, leaf.id % 2 === 0 ? 22 : -22, leaf.id % 2 === 0 ? -12 : 14],
              rotate: [0, 180, 340],
              opacity: [0, 0.9, 0.85, 0],
            }}
            transition={{
              duration: Number(leaf.duration.replace('s', '')),
              delay: Number(leaf.delay.replace('s', '')),
              repeat: Infinity,
              ease: 'linear',
            }}
          >
            <Leaf className="w-full h-full fill-current drop-shadow-[0_0_6px_rgba(255,230,140,0.65)]" />
          </motion.span>
        ))}
      </div>

      {/* Main Content */}
      <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
        {/* Cheering Jennie Portrait */}
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="relative shrink-0"
        >
          <div className="rounded-full p-1.5 bg-gradient-to-br from-[#7EF0B1] via-[#F4CD72] to-[#24A460] shadow-[0_0_32px_rgba(244,205,114,0.45)]">
            <div className="h-36 w-36 sm:h-44 sm:w-44 rounded-full overflow-hidden bg-[#123322]">
              <img
                src={JENNIE_CHEERING_IMG}
                alt="Jennie cheering joyfully for completing the Zero-Burn Pledge"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#091A11] border border-[#7EF0B1]/60 text-[10.5px] font-bold text-[#DDF7E8] shadow-md">
            <Sparkles className="h-3 w-3 text-[#F4CD72]" />
            <span>Yay! Zero Burn!</span>
          </span>
        </motion.div>

        {/* Pledge Details */}
        <div className="flex-1 text-center md:text-left space-y-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4CD72]/20 border border-[#F4CD72]/70 text-xs font-bold tracking-wide text-[#FFE699] uppercase">
              <Award className="h-3.5 w-3.5" />
              Zero-Burn Pledge
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              Congratulations,{' '}
              <span className="bg-gradient-to-r from-[#7EF0B1] to-[#F7DC88] bg-clip-text text-transparent">
                {farmerName}
              </span>
              !
            </h2>
            <p className="text-xs sm:text-sm text-[#CAE5D5]">
              Approved zero-burning plan:{' '}
              <strong className="text-white">{pathway.name}</strong>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 max-w-lg mx-auto md:mx-0">
            <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-[#7EF0B1]/35 px-3 py-2.5">
              <div className="text-[10px] font-semibold text-[#A5F3C7] uppercase">CO₂ Avoided</div>
              <div className="mt-0.5 font-display text-lg font-bold text-white tabular-nums">
                {co2Tonnes} t
              </div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-[#F4CD72]/35 px-3 py-2.5">
              <div className="text-[10px] font-semibold text-[#FFE499] uppercase">Smoke Avoided</div>
              <div className="mt-0.5 font-display text-lg font-bold text-white tabular-nums">
                {smokeKg} kg
              </div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 px-3 py-2.5">
              <div className="text-[10px] font-semibold text-[#CBE0D2] uppercase">Pledge Date</div>
              <div className="mt-0.5 text-[11px] font-bold text-white leading-tight">
                {approvedDate}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
            <button
              type="button"
              data-sound="launch"
              onClick={handleDownloadBadge}
              disabled={downloading}
              className="inline-flex items-center gap-2 h-10 px-5 text-xs sm:text-sm font-bold text-[#091A11] bg-gradient-to-r from-[#7EF0B1] via-[#C6F2A6] to-[#F4C96B] hover:brightness-105 rounded-xl shadow-lg cursor-pointer transition-all disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>{downloading ? 'Preparing badge…' : 'Download badge'}</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#B7E9CC]">
              <CheckCircle2 className="h-4 w-4 text-[#7EF0B1]" />
              Verified no-burn approval
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
