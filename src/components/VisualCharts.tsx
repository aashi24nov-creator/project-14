import React, { useState } from 'react';
import {
  BookOpen,
  Car,
  CloudOff,
  Coins,
  Cpu,
  Flame,
  GitBranch,
  Leaf,
  Package,
  Scale,
  ShieldCheck,
  Sparkles,
  Trees,
  X,
} from 'lucide-react';
import type {
  AgentTraceStep,
  EnvironmentalEquivalents,
  PathwayEvaluation,
} from '../shared/types.ts';
import { formatInr, formatNumber } from './FormatUtils.ts';

const AGENT_ICON_MAP: Record<AgentTraceStep['agentKind'], React.FC<{ className?: string }>> = {
  Orchestrator: GitBranch,
  Calculator: Scale,
  RAG: BookOpen,
  Optimizer: Cpu,
  Economics: Coins,
  Climate: CloudOff,
  LLM: Sparkles,
  Guardrail: ShieldCheck,
};

const AGENT_ACCENT_STYLES: Record<
  AgentTraceStep['agentKind'],
  { iconBg: string; iconColor: string; labelColor: string }
> = {
  Orchestrator: { iconBg: 'bg-[#E8F3EC]', iconColor: 'text-[#15623B]', labelColor: 'text-[#15623B]' },
  Calculator: { iconBg: 'bg-[#EEF2F7]', iconColor: 'text-[#315173]', labelColor: 'text-[#315173]' },
  RAG: { iconBg: 'bg-[#F2EFFA]', iconColor: 'text-[#5A3E9B]', labelColor: 'text-[#5A3E9B]' },
  Optimizer: { iconBg: 'bg-[#E9F5F2]', iconColor: 'text-[#176A5C]', labelColor: 'text-[#176A5C]' },
  Economics: { iconBg: 'bg-[#FCF3E0]', iconColor: 'text-[#9A6A14]', labelColor: 'text-[#9A6A14]' },
  Climate: { iconBg: 'bg-[#E5F6EC]', iconColor: 'text-[#137345]', labelColor: 'text-[#137345]' },
  LLM: { iconBg: 'bg-[#132B1F]', iconColor: 'text-[#6AE09F]', labelColor: 'text-[#13693D]' },
  Guardrail: { iconBg: 'bg-[#FDF0E3]', iconColor: 'text-[#A65A17]', labelColor: 'text-[#A65A17]' },
};

export function DiversionDonutChart({
  percent,
  tonnesSaved,
  totalTonnes,
}: {
  percent: number;
  tonnesSaved: number;
  totalTonnes: number;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 46;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 116 116" className="h-full w-full -rotate-90" aria-label={`${clamped}% residue diverted`}>
          <defs>
            <linearGradient id="divertGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6FE3A4" />
              <stop offset="100%" stopColor="#E4B865" />
            </linearGradient>
          </defs>
          <circle
            cx="58"
            cy="58"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="10"
          />
          <circle
            cx="58"
            cy="58"
            r={r}
            fill="none"
            stroke="url(#divertGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
          <span className="font-mono text-2xl font-bold tabular-nums leading-none">
            {clamped}%
          </span>
          <span className="text-[11px] text-[#AED4BC] mt-1">Diverted</span>
        </div>
      </div>
      <div className="space-y-1 min-w-0">
        <div className="text-xs text-[#9DC2AB]">Zero-Burn Capture</div>
        <div className="font-mono text-xl font-semibold tabular-nums text-white">
          {tonnesSaved} <span className="text-sm font-normal text-[#96B6A2]">/ {totalTonnes} t</span>
        </div>
        <div className="text-xs text-[#8EB09B]">Protected from open fire</div>
      </div>
    </div>
  );
}

export function BurningVsCleanChart({
  burningCo2Kg,
  avoidedCo2Kg,
  burningPm25Kg,
  avoidedPm25Kg,
  pathwayName,
}: {
  burningCo2Kg: number;
  avoidedCo2Kg: number;
  burningPm25Kg: number;
  avoidedPm25Kg: number;
  pathwayName: string;
}) {
  const remainingCo2 = Math.max(0, burningCo2Kg - avoidedCo2Kg);
  const remainingPm25 = Math.max(0, burningPm25Kg - avoidedPm25Kg);
  const cleanCo2Pct = Math.max(6, Math.round((remainingCo2 / Math.max(1, burningCo2Kg)) * 100));
  const cleanPmPct = Math.max(6, Math.round((remainingPm25 / Math.max(1, burningPm25Kg)) * 100));
  const reductionPct = Math.round((avoidedCo2Kg / Math.max(1, burningCo2Kg)) * 100);

  return (
    <div className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#102016]">
            Burning vs Clean Plan
          </h2>
          <p className="text-xs text-[#5A6B60] mt-0.5 font-mono">
            -{reductionPct}% air emissions with {pathwayName}
          </p>
        </div>
        <div className="h-9 w-9 rounded-lg bg-[#FCECE8] flex items-center justify-center shrink-0">
          <Flame className="h-4 w-4 text-[#C24B34]" />
        </div>
      </div>

      {/* Dual visual vertical bar pairs */}
      <div className="grid grid-cols-2 gap-6 pt-2">
        {/* CO2e Pair */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#23362B] text-center">
            CO₂e Emissions (t)
          </div>
          <div className="h-40 flex items-end justify-center gap-5 px-2 border-b border-[#DCE3DA]">
            <div className="flex flex-col items-center gap-1.5 w-14 h-full justify-end">
              <span className="font-mono text-[11px] tabular-nums font-semibold text-[#B4412B]">
                {formatNumber(burningCo2Kg / 1000, 1)}t
              </span>
              <div
                className="w-full rounded-t-lg bg-gradient-to-t from-[#B8432E] to-[#DF765E]"
                style={{ height: '100%' }}
              />
            </div>
            <div className="flex flex-col items-center gap-1.5 w-14 h-full justify-end">
              <span className="font-mono text-[11px] tabular-nums font-semibold text-[#15623B]">
                {formatNumber(remainingCo2 / 1000, 1)}t
              </span>
              <div
                className="w-full rounded-t-lg bg-gradient-to-t from-[#15623B] to-[#4BC484]"
                style={{ height: `${cleanCo2Pct}%` }}
              />
            </div>
          </div>
          <div className="flex justify-center gap-5 text-[11px] text-[#5B6B60]">
            <span className="w-14 text-center">Burning</span>
            <span className="w-14 text-center font-medium text-[#15623B]">Planned</span>
          </div>
        </div>

        {/* PM2.5 Pair */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#23362B] text-center">
            PM2.5 Smoke (kg)
          </div>
          <div className="h-40 flex items-end justify-center gap-5 px-2 border-b border-[#DCE3DA]">
            <div className="flex flex-col items-center gap-1.5 w-14 h-full justify-end">
              <span className="font-mono text-[11px] tabular-nums font-semibold text-[#B4412B]">
                {formatNumber(burningPm25Kg, 0)}kg
              </span>
              <div
                className="w-full rounded-t-lg bg-gradient-to-t from-[#B8432E] to-[#DF765E]"
                style={{ height: '100%' }}
              />
            </div>
            <div className="flex flex-col items-center gap-1.5 w-14 h-full justify-end">
              <span className="font-mono text-[11px] tabular-nums font-semibold text-[#15623B]">
                {formatNumber(remainingPm25, 1)}kg
              </span>
              <div
                className="w-full rounded-t-lg bg-gradient-to-t from-[#15623B] to-[#4BC484]"
                style={{ height: `${cleanPmPct}%` }}
              />
            </div>
          </div>
          <div className="flex justify-center gap-5 text-[11px] text-[#5B6B60]">
            <span className="w-14 text-center">Burning</span>
            <span className="w-14 text-center font-medium text-[#15623B]">Planned</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ImpactEquivalentsStrip({
  equivalents,
  penaltyAvoidedInr,
}: {
  equivalents: EnvironmentalEquivalents;
  penaltyAvoidedInr: number;
}) {
  const items = [
    {
      label: 'Trees / Year',
      value: equivalents.treesEquivalentPerYear.toLocaleString('en-IN'),
      icon: Trees,
      tone: 'text-[#15623B]',
      bg: 'bg-gradient-to-br from-[#E7F5ED] to-[#D4ECDE]',
    },
    {
      label: 'Car km Avoided',
      value: equivalents.carKmAvoided.toLocaleString('en-IN'),
      icon: Car,
      tone: 'text-[#176A5C]',
      bg: 'bg-gradient-to-br from-[#E6F5F2] to-[#D1EBE5]',
    },
    {
      label: 'Urea Eq. Bags',
      value: equivalents.fertilizerBagsSaved.toFixed(1),
      icon: Package,
      tone: 'text-[#9A6A14]',
      bg: 'bg-gradient-to-br from-[#FCF4E2] to-[#F5E3BD]',
    },
    {
      label: 'Fine Avoided',
      value: formatInr(penaltyAvoidedInr),
      icon: Leaf,
      tone: 'text-[#A65A17]',
      bg: 'bg-gradient-to-br from-[#FDF0E3] to-[#F6DBBF]',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="surface-card surface-card-interactive rounded-2xl px-4 py-4 flex items-center gap-3.5"
          >
            <div className={`h-11 w-11 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
              <Icon className={`h-5 w-5 ${item.tone}`} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#5A6B60] truncate">{item.label}</div>
              <div className="font-mono text-xl font-bold tabular-nums text-[#102016] leading-tight mt-0.5">
                {item.value}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function FinancialBarsChart({
  pathways,
  topPathwayId,
}: {
  pathways: PathwayEvaluation[];
  topPathwayId: string;
}) {
  const maxVal = Math.max(
    2000,
    ...pathways.map((p) =>
      Math.max(Math.abs(p.netReturnInr), p.netCostInr, p.grossRevenueInr)
    )
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-5 text-xs text-[#536358]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-gradient-to-r from-[#15623B] to-[#39A96E]" />
          Net Return
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-gradient-to-r from-[#B8801C] to-[#E3B45A]" />
          Subsidy Saved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#8EA396]" />
          Net Cost
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {pathways.map((p) => {
          const isTop = p.id === topPathwayId;
          const returnPct = Math.max(4, Math.min(100, (Math.abs(p.netReturnInr) / maxVal) * 100));
          const subsidyPct = Math.max(2, Math.min(100, (p.subsidyInr / maxVal) * 100));
          const costPct = Math.max(3, Math.min(100, (p.netCostInr / maxVal) * 100));

          return (
            <div
              key={p.id}
              className={`rounded-xl p-4 border transition-all duration-200 hover:-translate-y-0.5 ${
                isTop
                  ? 'bg-gradient-to-br from-[#EDF7F1] to-[#E1F1E7] border-[#6BB28A] shadow-sm'
                  : 'bg-[#F8FAF7] border-[#D8E1D7] hover:border-[#A4C1AE]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3.5">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#102016] truncate">
                    {p.shortName}
                  </div>
                  <div className="text-[11px] text-[#5B6B60]">
                    {p.methodType} · {p.turnaroundDays}d {isTop ? '· Top Pick' : ''}
                  </div>
                </div>
                <span
                  className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                    p.netReturnInr >= 0 ? 'text-[#15623B]' : 'text-[#B91C1C]'
                  }`}
                >
                  {formatInr(p.netReturnInr)}
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-[#E1E8DF] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        p.netReturnInr >= 0
                          ? 'bg-gradient-to-r from-[#15623B] to-[#39A96E]'
                          : 'bg-[#B91C1C]'
                      }`}
                      style={{ width: `${returnPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[#3E5044] w-14 text-right">
                    {p.roiPct}% ROI
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-[#E1E8DF] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B8801C] to-[#E3B45A]"
                      style={{ width: `${subsidyPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[#6B796F] w-14 text-right">
                    {formatInr(p.subsidyInr)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-[#E1E8DF] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8EA396]"
                      style={{ width: `${costPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[#6B796F] w-14 text-right">
                    {formatInr(p.netCostInr)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AgentPipelineGrid({
  steps,
}: {
  steps: AgentTraceStep[];
}) {
  const [selectedStep, setSelectedStep] = useState<AgentTraceStep | null>(null);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {steps.map((step) => {
          const Icon = AGENT_ICON_MAP[step.agentKind] ?? Cpu;
          const accent = AGENT_ACCENT_STYLES[step.agentKind];
          const isSelected = selectedStep?.stepNumber === step.stepNumber;
          const isWarning = step.status === 'warning';

          return (
            <button
              key={step.stepNumber}
              type="button"
              onClick={() => setSelectedStep(isSelected ? null : step)}
              className={`text-left rounded-xl p-4 border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15623B] ${
                isSelected
                  ? 'bg-gradient-to-br from-[#132C1F] to-[#0B1B13] border-[#3E8E61] text-white shadow-lg'
                  : 'bg-white border-[#D6E0D5] hover:border-[#8DB59D] text-[#102016] shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div
                  className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-white/12 text-[#73E5A7]' : `${accent.iconBg} ${accent.iconColor}`
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    isSelected
                      ? 'text-[#87DFB0]'
                      : isWarning
                        ? 'text-[#B45309]'
                        : accent.labelColor
                  }`}
                >
                  0{step.stepNumber}
                </span>
              </div>
              <div className="text-sm font-semibold truncate">
                {step.shortName}
              </div>
              <div
                className={`font-mono text-xs tabular-nums mt-0.5 truncate ${
                  isSelected ? 'text-[#CBE2D3]' : 'text-[#55665B]'
                }`}
              >
                {step.headlineMetric}
              </div>
            </button>
          );
        })}
      </div>

      {selectedStep && (
        <div className="rounded-xl bg-gradient-to-br from-[#F4F8F4] to-[#ECF2EC] border border-[#C7D7C7] p-4 space-y-2.5 animate-rise">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#102016]">
                0{selectedStep.stepNumber}. {selectedStep.agentName}
              </div>
              <div className="text-xs text-[#55665B] mt-0.5 font-mono">
                {selectedStep.toolCalled} · {selectedStep.durationMs} ms
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStep(null)}
              className="p-1 text-[#5B6B60] hover:text-[#102016] rounded-md cursor-pointer"
              aria-label="Close agent detail"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-[#314539] font-medium">{selectedStep.summary}</p>
          <pre className="p-3 rounded-lg bg-white border border-[#DCE3DA] text-[11px] font-mono text-[#16271C] overflow-x-auto leading-relaxed">
            {JSON.stringify(selectedStep.details, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
