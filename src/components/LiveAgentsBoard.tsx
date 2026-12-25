import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Check,
  Compass,
  Globe,
  ShieldCheck,
  Sparkles,
  Sprout,
  Wheat,
} from 'lucide-react';
import type { AgentTraceStep } from '../shared/types.ts';

export type LiveAgentStatus = 'waiting' | 'working' | 'done' | 'error';

export interface LiveAgentState {
  stepNumber: number;
  status: LiveAgentStatus;
  speech?: string;
  error?: string;
  trace?: AgentTraceStep;
}

interface AgentCastMeta {
  stepNumber: number;
  name: string;
  itemLabel: string;
  image: string;
  itemIcon: React.FC<{ className?: string }>;
}

export const AGENT_CAST: AgentCastMeta[] = [
  {
    stepNumber: 1,
    name: 'Supervisor',
    itemLabel: 'Clipboard & Compass',
    image: '/src/assets/images/anime_agent_supervisor_1798204794225.jpg',
    itemIcon: Compass,
  },
  {
    stepNumber: 2,
    name: 'Residue',
    itemLabel: 'Wheat & Magnifier',
    image: '/src/assets/images/anime_agent_residue_1798204795491.jpg',
    itemIcon: Wheat,
  },
  {
    stepNumber: 3,
    name: 'RAG Search',
    itemLabel: 'Policy Book',
    image: '/src/assets/images/anime_agent_rag_1798204795667.jpg',
    itemIcon: BookOpen,
  },
  {
    stepNumber: 4,
    name: 'Utilisation',
    itemLabel: 'Sprout & Windmill',
    image: '/src/assets/images/anime_agent_utilisation_1798204812410.jpg',
    itemIcon: Sprout,
  },
  {
    stepNumber: 5,
    name: 'Cost & Subsidy',
    itemLabel: 'Abacus & Coins',
    image: '/src/assets/images/anime_agent_cost_1798204814089.jpg',
    itemIcon: Calculator,
  },
  {
    stepNumber: 6,
    name: 'Climate',
    itemLabel: 'Crystal Globe',
    image: '/src/assets/images/anime_agent_climate_1798204814736.jpg',
    itemIcon: Globe,
  },
  {
    stepNumber: 7,
    name: 'Advisory',
    itemLabel: 'Quill & Tablet',
    image: '/src/assets/images/anime_agent_advisory_1798204813861.jpg',
    itemIcon: Sparkles,
  },
  {
    stepNumber: 8,
    name: 'Validator',
    itemLabel: 'Leaf Shield',
    image: '/src/assets/images/anime_agent_validator_1798204815165.jpg',
    itemIcon: ShieldCheck,
  },
];

export function createInitialAgentStates(): Record<number, LiveAgentState> {
  const initial: Record<number, LiveAgentState> = {};
  for (const agent of AGENT_CAST) {
    initial[agent.stepNumber] = { stepNumber: agent.stepNumber, status: 'waiting' };
  }
  return initial;
}

interface LiveAgentsBoardProps {
  states: Record<number, LiveAgentState>;
  isRunning: boolean;
}

export function LiveAgentsBoard({ states, isRunning }: LiveAgentsBoardProps) {
  const completedCount = AGENT_CAST.filter((a) => states[a.stepNumber]?.status === 'done').length;
  const errorCount = AGENT_CAST.filter((a) => states[a.stepNumber]?.status === 'error').length;

  return (
    <section
      aria-label="Live anime 8-agent progress"
      className="relative overflow-hidden rounded-3xl border border-[#BBD6C4] bg-gradient-to-br from-[#F4FAF5] via-[#FFFDF7] to-[#EAF5EC] p-5 sm:p-6 shadow-md"
    >
      {/* Subtle decorative corner glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#F4CD72]/18 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[#3BC47B]/15 blur-2xl"
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#122017] flex items-center gap-2">
            <span>{isRunning ? '8-Agent Squad Working Live' : '8-Agent Squad Run Summary'}</span>
            {isRunning && (
              <span className="h-2.5 w-2.5 rounded-full bg-[#20A360] animate-pulse" />
            )}
          </h2>
          <p className="text-xs text-[#54675B]">
            Updates in real time as each agent starts and finishes — no fake timers.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-[#E5F6EC] text-[#14653B] border border-[#B2E1C4]">
            {completedCount}/8 done
          </span>
          {errorCount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]">
              {errorCount} alert
            </span>
          )}
        </div>
      </div>

      {/* Responsive 8 Anime Character Grid */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 pt-2">
        {AGENT_CAST.map((agent) => {
          const st = states[agent.stepNumber] ?? {
            stepNumber: agent.stepNumber,
            status: 'waiting' as LiveAgentStatus,
          };
          const ItemIcon = agent.itemIcon;

          const isWorking = st.status === 'working';
          const isDone = st.status === 'done';
          const isError = st.status === 'error';

          return (
            <motion.div
              key={agent.stepNumber}
              animate={
                isWorking
                  ? { y: [0, -7, 0] }
                  : isDone
                    ? { scale: [0.96, 1.03, 1], y: 0 }
                    : isError
                      ? { x: [0, -4, 4, -3, 3, 0] }
                      : { y: 0 }
              }
              transition={
                isWorking
                  ? { duration: 1.0, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }
              }
              className={`relative rounded-2xl border p-3 flex flex-col items-center text-center transition-all ${
                isWorking
                  ? 'bg-[#FFFDF5] border-[#F0BC42] ring-2 ring-[#F4CD72]/55 shadow-lg shadow-[#D99B26]/15'
                  : isDone
                    ? 'bg-white border-[#4BC283] shadow-sm'
                    : isError
                      ? 'bg-[#FFF7F7] border-[#E06C75] ring-2 ring-[#F5A3A8]/55 shadow-sm'
                      : 'bg-white/75 border-[#D6E0D6]'
              }`}
            >
              {/* Live Speech Bubble when Working */}
              {isWorking && (
                <div className="absolute -top-9 inset-x-1 z-20 flex justify-center pointer-events-none">
                  <div className="relative rounded-xl bg-[#0F2A1C] text-[#F5FFF9] text-[10px] font-medium leading-tight px-2.5 py-1.5 shadow-lg max-w-full truncate">
                    {st.speech || 'Working…'}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 bg-[#0F2A1C]"
                    />
                  </div>
                </div>
              )}

              {/* Character Portrait Circle */}
              <div className="relative mt-1">
                <div
                  className={`h-20 w-20 sm:h-22 sm:w-22 rounded-full overflow-hidden border-[3px] transition-all ${
                    isWorking
                      ? 'border-[#F4CD72] shadow-[0_0_16px_rgba(244,205,114,0.55)]'
                      : isDone
                        ? 'border-[#25A562]'
                        : isError
                          ? 'border-[#DC4C57]'
                          : 'border-[#CBD6CB]'
                  }`}
                >
                  <img
                    src={agent.image}
                    alt={`${agent.name} anime agent`}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover object-top transition-all duration-300 ${
                      st.status === 'waiting'
                        ? 'opacity-60 grayscale-[35%]'
                        : isError
                          ? 'saturate-75 brightness-95'
                          : 'opacity-100'
                    }`}
                  />
                </div>

                {/* Status Badge floating on bottom-right corner */}
                {isDone && (
                  <span
                    title="Completed"
                    className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#1C9E5A] text-white ring-2 ring-white shadow-md"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                  </span>
                )}

                {isWorking && (
                  <span
                    title="Working"
                    className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#F4C14A] text-[#2B1B03] ring-2 ring-white shadow-md"
                  >
                    <Sparkles className="h-3.5 w-3.5 animate-spin" />
                  </span>
                )}

                {isError && (
                  <span
                    title="Needs attention"
                    className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#DC4C57] text-white ring-2 ring-white shadow-md"
                  >
                    <AlertCircle className="h-4 w-4" />
                  </span>
                )}

                {/* Cute anime worried sweat drop badge when error */}
                {isError && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="absolute -top-1 -left-1 h-6 w-6 drop-shadow-sm"
                  >
                    <path
                      d="M12 2 C12 2 6 10 6 15 A6 6 0 0 0 18 15 C18 10 12 2 12 2 Z"
                      fill="#7DD3FC"
                      stroke="#0369A1"
                      strokeWidth="1.6"
                    />
                    <circle cx="10" cy="14" r="1.4" fill="#FFFFFF" opacity="0.85" />
                  </svg>
                )}

                {/* Small Agent Number tag */}
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-[#10291B] text-[#E6F8EE] font-mono text-[9px] font-bold">
                  0{agent.stepNumber}
                </span>
              </div>

              {/* Name & Signature Job Item */}
              <div className="mt-2.5 w-full space-y-1">
                <div className="font-display text-xs sm:text-[13px] font-bold text-[#122017] truncate">
                  {agent.name}
                </div>
                <div className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-full bg-[#EEF5EF] text-[#355240] text-[10px] font-medium max-w-full">
                  <ItemIcon className="h-3 w-3 shrink-0 text-[#15623B]" />
                  <span className="truncate">{agent.itemLabel}</span>
                </div>
              </div>

              {/* Real status / error line */}
              <div className="mt-2 text-[10.5px] leading-snug min-h-[26px] flex items-center justify-center">
                {st.status === 'waiting' && (
                  <span className="text-[#78897E]">Waiting…</span>
                )}
                {isWorking && (
                  <span className="font-semibold text-[#9A630E]">Working now…</span>
                )}
                {isDone && (
                  <span className="font-semibold text-[#14653B]">
                    {st.trace?.headlineMetric || 'Done!'}
                  </span>
                )}
                {isError && (
                  <span className="font-semibold text-[#B4232E] line-clamp-2" title={st.error}>
                    {st.error || 'Encountered an issue'}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
