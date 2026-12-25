import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronRight,
  CloudSun,
  Compass,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Sprout,
  Workflow,
} from 'lucide-react';
import { JennieMascot } from './AarohiMascot';
import type { NavTab } from './Sidebar';

interface AgentsUsedViewProps {
  onNavigate: (tab: NavTab) => void;
}

interface AgentProfile {
  id: number;
  code: string;
  name: string;
  badge: string;
  shortUse: string;
  jennieNote: string;
  inputText: string;
  outputText: string;
  accentFrom: string;
  accentTo: string;
  ringActive: string;
  badgeTone: string;
  iconBg: string;
  icon: React.FC<{ className?: string }>;
}

const OVERVIEW_LINE =
  'Hi! I’m Jennie, your CropCycle AI guide. Our system uses 8 coordinated AI agents instead of one plain chatbot — tap any card below or hit Next Agent and I’ll explain what each agent does!';

const AGENTS: AgentProfile[] = [
  {
    id: 1,
    code: '01',
    name: 'Supervisor Agent',
    badge: 'Orchestrator',
    shortUse: 'Checks farm inputs, validates edge cases, and dispatches every specialist agent in sequence.',
    jennieNote:
      'Agent 01 is the team captain! It checks your acres, crop, state, and days available first, stops invalid inputs (like 0 acres), and coordinates all 7 specialist agents.',
    inputText: 'Farm form data',
    outputText: 'Validated task plan',
    accentFrom: 'from-[#2BA665]',
    accentTo: 'to-[#15623B]',
    ringActive: 'ring-[#3BC47B] border-[#3BC47B]',
    badgeTone: 'bg-[#E5F6EC] text-[#14653B]',
    iconBg: 'bg-gradient-to-br from-[#3BC47B] to-[#14653B] text-white',
    icon: Compass,
  },
  {
    id: 2,
    code: '02',
    name: 'Residue Assessment Agent',
    badge: 'Biomass Engine',
    shortUse: 'Calculates total crop stubble tonnage, dry matter, moisture level, and open-burn baseline loss.',
    jennieNote:
      'Agent 02 measures how much stubble is actually sitting on your field! Using crop-specific Residue-to-Grain Ratios (RGR), it computes dry biomass tonnes and what gets lost if burned.',
    inputText: 'Crop + acres + yield',
    outputText: 'Tonnes & moisture',
    accentFrom: 'from-[#E5B857]',
    accentTo: 'to-[#B87D1D]',
    ringActive: 'ring-[#E5B857] border-[#D8A032]',
    badgeTone: 'bg-[#FDF4DE] text-[#8F5B0B]',
    iconBg: 'bg-gradient-to-br from-[#F4CD72] to-[#C88622] text-[#2B1A04]',
    icon: Sprout,
  },
  {
    id: 3,
    code: '03',
    name: 'RAG Retrieval Agent',
    badge: 'Policy Search',
    shortUse: 'Searches 7 official ICAR, IARI PUSA, MNRE & SMAM documents using TF-IDF scoring for grounded facts.',
    jennieNote:
      'Agent 03 keeps our advice grounded in real documents! It searches 7 ICAR, PUSA, MNRE, and state subsidy bulletins so every recommendation cites genuine policy guidance.',
    inputText: 'State + crop query',
    outputText: 'Top ranked citations',
    accentFrom: 'from-[#3BB2C9]',
    accentTo: 'to-[#1B7387]',
    ringActive: 'ring-[#3BB2C9] border-[#2C95AA]',
    badgeTone: 'bg-[#E4F7FB] text-[#146173]',
    iconBg: 'bg-gradient-to-br from-[#52D0E8] to-[#1A7185] text-white',
    icon: BookOpen,
  },
  {
    id: 4,
    code: '04',
    name: 'Alternative Utilisation Agent',
    badge: 'Pathway Ranker',
    shortUse: 'Filters out incompatible options and ranks Happy Seeder, baling, composting, biochar & bio-CNG.',
    jennieNote:
      'Agent 04 picks the smartest ways to reuse your residue! It filters out methods that won’t fit your crop or tight sowing window, then ranks the best circular-economy pathways.',
    inputText: 'Biomass + window',
    outputText: 'Ranked eco-options',
    accentFrom: 'from-[#4EC982]',
    accentTo: 'to-[#1E7E4A]',
    ringActive: 'ring-[#4EC982] border-[#2EA866]',
    badgeTone: 'bg-[#E7F8EE] text-[#16663B]',
    iconBg: 'bg-gradient-to-br from-[#6CE0A0] to-[#1E7E4A] text-white',
    icon: Workflow,
  },
  {
    id: 5,
    code: '05',
    name: 'Cost & Subsidy Agent',
    badge: 'Finance & ROI',
    shortUse: 'Computes state CRM subsidies, net cost, buyer straw revenue, payback period, and ROI %.',
    jennieNote:
      'Agent 05 does the money math! It subtracts state CRM machine subsidies, adds potential straw buyer revenue, and shows your exact net cost and expected profit per acre.',
    inputText: 'Option + state CRM',
    outputText: 'Net ₹ + ROI %',
    accentFrom: 'from-[#F0A44D]',
    accentTo: 'to-[#C26C19]',
    ringActive: 'ring-[#F0A44D] border-[#D98229]',
    badgeTone: 'bg-[#FEF1E1] text-[#9A5110]',
    iconBg: 'bg-gradient-to-br from-[#FFC06E] to-[#C26C19] text-[#2A1503]',
    icon: Calculator,
  },
  {
    id: 6,
    code: '06',
    name: 'Environmental Impact Agent',
    badge: 'Climate Math',
    shortUse: 'Quantifies avoided CO₂e greenhouse gases, PM2.5 toxic smoke, soil carbon gain & tree equivalents.',
    jennieNote:
      'Agent 06 measures the clean-air win! It compares open burning vs your chosen circular plan to compute avoided CO₂e, PM2.5 smoke saved, and how many trees match that impact.',
    inputText: 'Diverted tonnage',
    outputText: 'CO₂e · PM2.5 · trees',
    accentFrom: 'from-[#4FD1B8]',
    accentTo: 'to-[#178271]',
    ringActive: 'ring-[#4FD1B8] border-[#2BA894]',
    badgeTone: 'bg-[#E3F9F5] text-[#126658]',
    iconBg: 'bg-gradient-to-br from-[#6DE5CE] to-[#178271] text-white',
    icon: CloudSun,
  },
  {
    id: 7,
    code: '07',
    name: 'Gemini Advisory Agent',
    badge: 'LLM Strategist',
    shortUse: 'Synthesizes all agent outputs into a crisp bilingual English & Hindi verdict and action schedule.',
    jennieNote:
      'Agent 07 is our bilingual AI narrator powered by Gemini! It blends every number, subsidy, and citation into one friendly English & Hindi summary with practical next steps.',
    inputText: 'All specialist data',
    outputText: 'EN + HI action plan',
    accentFrom: 'from-[#8577F0]',
    accentTo: 'to-[#4A3DB3]',
    ringActive: 'ring-[#8577F0] border-[#6A5BD9]',
    badgeTone: 'bg-[#EEEBFF] text-[#4336A3]',
    iconBg: 'bg-gradient-to-br from-[#A69BFA] to-[#4A3DB3] text-white',
    icon: Sparkles,
  },
  {
    id: 8,
    code: '08',
    name: 'Validation & Oversight Agent',
    badge: 'Safety Gate',
    shortUse: 'Runs 6 sanity, budget, turnaround & citation guardrails, then waits for human farmer sign-off.',
    jennieNote:
      'Agent 08 is our safety guardian! It checks 6 quality rules — sanity limits, budget fit, window urgency, and source backing — and always asks the farmer for final approval.',
    inputText: 'Draft final plan',
    outputText: 'Approved / flagged',
    accentFrom: 'from-[#E87A84]',
    accentTo: 'to-[#A83846]',
    ringActive: 'ring-[#E87A84] border-[#CC5662]',
    badgeTone: 'bg-[#FDECEF] text-[#8F2836]',
    iconBg: 'bg-gradient-to-br from-[#F79EA6] to-[#A83846] text-white',
    icon: ShieldCheck,
  },
];

export function AgentsUsedView({ onNavigate }: AgentsUsedViewProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [jennieExcited, setJennieExcited] = useState(false);
  const [reactionCount, setReactionCount] = useState(0);
  const [autoTour, setAutoTour] = useState(false);

  const activeAgent = selectedIdx !== null ? AGENTS[selectedIdx] : null;
  const currentMessage = activeAgent ? activeAgent.jennieNote : OVERVIEW_LINE;

  // Typewriter speech animation whenever Jennie switches topic
  useEffect(() => {
    setTypedText('');
    setIsTyping(true);
    let cursor = 0;

    const timer = window.setInterval(() => {
      cursor += 1;
      setTypedText(currentMessage.slice(0, cursor));
      if (cursor >= currentMessage.length) {
        window.clearInterval(timer);
        setIsTyping(false);
      }
    }, 16);

    return () => window.clearInterval(timer);
  }, [currentMessage]);

  // Optional auto tour for effortless presentation demo
  useEffect(() => {
    if (!autoTour) return;
    const tourTimer = window.setInterval(() => {
      setSelectedIdx((prev) => {
        if (prev === null) return 0;
        return (prev + 1) % AGENTS.length;
      });
      setReactionCount((c) => c + 1);
      setJennieExcited(true);
      window.setTimeout(() => setJennieExcited(false), 1200);
    }, 5200);
    return () => window.clearInterval(tourTimer);
  }, [autoTour]);

  function triggerJennieReaction() {
    setReactionCount((c) => c + 1);
    setJennieExcited(true);
    window.setTimeout(() => setJennieExcited(false), 1300);
  }

  function handleSelectAgent(index: number) {
    setAutoTour(false);
    setSelectedIdx(index);
    triggerJennieReaction();
  }

  function handleNextAgent() {
    setAutoTour(false);
    setSelectedIdx((prev) => (prev === null ? 0 : (prev + 1) % AGENTS.length));
    triggerJennieReaction();
  }

  function handlePrevAgent() {
    setAutoTour(false);
    setSelectedIdx((prev) =>
      prev === null ? AGENTS.length - 1 : (prev - 1 + AGENTS.length) % AGENTS.length
    );
    triggerJennieReaction();
  }

  function handleToggleTour() {
    setAutoTour((prev) => {
      const next = !prev;
      if (next && selectedIdx === null) {
        setSelectedIdx(0);
        triggerJennieReaction();
      }
      return next;
    });
  }

  return (
    <div className="space-y-6 animate-rise">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122017]">
            Agents Used
          </h1>
          <p className="text-sm text-[#56685C] mt-0.5">
            Meet all 8 AI agents powering CropCycle AI — guided by Jennie.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full bg-[#E5F4EB] border border-[#BBDCC7] font-mono text-xs font-semibold text-[#14653B]">
          <span className="h-2 w-2 rounded-full bg-[#24A663] animate-pulse" />
          8 Coordinated Agents
        </span>
      </div>

      {/* Anime Showcase Banner featuring Live Waving Jennie + Interactive Speech Bubble */}
      <section className="relative overflow-hidden rounded-3xl border border-[#2C563E] shadow-xl shadow-[#0A2014]/20">
        {/* Background Ghibli landscape with deep botanical contrast scrim */}
        <img
          src="/src/assets/images/anime_ghibli_landscape_1798117527579.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55 select-none pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B2115]/92 via-[#102E1D]/82 to-[#0A1F14]/90 pointer-events-none"
        />

        {/* Soft ambient anime golden particles inside banner */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          {[
            { l: '8%', t: '18%', d: '0s', g: true },
            { l: '26%', t: '76%', d: '1.2s', g: false },
            { l: '48%', t: '14%', d: '2.1s', g: true },
            { l: '64%', t: '82%', d: '0.7s', g: false },
            { l: '88%', t: '24%', d: '1.8s', g: true },
          ].map((pt, i) => (
            <span
              key={i}
              style={{
                left: pt.l,
                top: pt.t,
                animationDelay: pt.d,
                backgroundColor: pt.g ? '#FFE082' : '#8CF0B8',
                boxShadow: pt.g
                  ? '0 0 10px 2px rgba(255,214,102,0.7)'
                  : '0 0 10px 2px rgba(126,240,177,0.65)',
              }}
              className="animate-firefly absolute h-2 w-2 rounded-full"
            />
          ))}
        </div>

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row items-center gap-8">
          {/* Jennie Live Mascot */}
          <div className="shrink-0 flex flex-col items-center">
            <JennieMascot
              onInteract={handleNextAgent}
              excited={jennieExcited}
              reactionCount={reactionCount}
            />
          </div>

          {/* Speech Bubble + Interactive Tour Controls */}
          <div className="flex-1 w-full space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-[#F7DC88]">
                <Sparkles className="h-3.5 w-3.5" />
                {activeAgent
                  ? `Agent ${activeAgent.code} · ${activeAgent.badge}`
                  : 'Squad Overview'}
              </span>
              {activeAgent && (
                <button
                  type="button"
                  onClick={() => {
                    setAutoTour(false);
                    setSelectedIdx(null);
                    triggerJennieReaction();
                  }}
                  className="text-[11px] font-medium text-[#C5E4D2] hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  Show overview
                </button>
              )}
            </div>

            {/* Warm anime speech bubble */}
            <div className="relative rounded-2xl bg-[#FFFDF6]/96 backdrop-blur-md border border-[#F2D58E] px-5 py-4 text-[#12261A] shadow-xl shadow-black/25 min-h-[118px] flex flex-col justify-between">
              <p className="text-sm sm:text-[15px] font-medium leading-relaxed">
                “{typedText}
                {isTyping ? (
                  <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-[#14653B] animate-pulse" />
                ) : (
                  '”'
                )}
              </p>

              {activeAgent && (
                <div className="mt-3 pt-2.5 border-t border-[#ECE2C8] flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#14653B]">Flow:</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#EEF5EF] text-[#284231] font-mono text-[11px]">
                    {activeAgent.inputText}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#7A9081]" />
                  <span className="px-2 py-0.5 rounded-md bg-[#FDF3D7] text-[#7D4F09] font-mono text-[11px]">
                    {activeAgent.outputText}
                  </span>
                </div>
              )}
            </div>

            {/* Interactive Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrevAgent}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/22 backdrop-blur-md border border-white/20 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>

              <button
                type="button"
                onClick={handleNextAgent}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-[#091A11] bg-gradient-to-r from-[#7EF0B1] via-[#C6F2A6] to-[#F4C96B] hover:brightness-105 rounded-lg shadow-sm transition-all cursor-pointer"
              >
                <span>{selectedIdx === null ? 'Start Walkthrough' : 'Next Agent'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleToggleTour}
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold backdrop-blur-md border rounded-lg transition-colors cursor-pointer ${
                  autoTour
                    ? 'bg-[#F4CD72]/25 border-[#F4CD72]/70 text-[#FFF0BE]'
                    : 'bg-white/10 hover:bg-white/20 border-white/20 text-[#E0F3E8]'
                }`}
              >
                {autoTour ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    <span>Stop Tour</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" />
                    <span>Auto Tour</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Anime Squad Grid: All 8 AI Agents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {AGENTS.map((agent, idx) => {
          const Icon = agent.icon;
          const isSelected = selectedIdx === idx;
          return (
            <motion.button
              key={agent.code}
              type="button"
              onClick={() => handleSelectAgent(idx)}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`group relative overflow-hidden rounded-2xl text-left bg-white/95 border transition-all p-5 flex flex-col justify-between gap-4 cursor-pointer shadow-sm hover:shadow-lg ${
                isSelected
                  ? `ring-2 ${agent.ringActive} shadow-md bg-[#FCFDFB]`
                  : 'border-[#D4DFD3] hover:border-[#9EC3AC]'
              }`}
            >
              {/* Top glowing accent bar */}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${agent.accentFrom} ${agent.accentTo}`}
              />

              <div className="space-y-3 pt-1">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm shrink-0 ${agent.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="text-right">
                    <div className="font-mono text-[10px] font-semibold tracking-wider text-[#6A7F72]">
                      AGENT {agent.code}
                    </div>
                    <span
                      className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${agent.badgeTone}`}
                    >
                      {agent.badge}
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#122017] leading-snug">
                    {agent.name}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#4C5F53] leading-relaxed">
                    {agent.shortUse}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E6EFE6] flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-[#5B7062] truncate">
                  {agent.outputText}
                </span>
                <span
                  className={`font-semibold whitespace-nowrap ${
                    isSelected ? 'text-[#14653B]' : 'text-[#6A8273] group-hover:text-[#14653B]'
                  }`}
                >
                  {isSelected ? 'Explaining' : 'Ask Jennie →'}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Quick Execution Flow Strip + Jump Links */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {AGENTS.map((a, idx) => (
            <React.Fragment key={a.code}>
              <button
                type="button"
                onClick={() => handleSelectAgent(idx)}
                className={`shrink-0 px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                  selectedIdx === idx
                    ? 'bg-[#15623B] text-white'
                    : 'bg-[#EEF4EE] text-[#284734] hover:bg-[#DCEADC]'
                }`}
                title={a.name}
              >
                {a.code}
              </button>
              {idx < AGENTS.length - 1 && (
                <ChevronRight className="h-3 w-3 text-[#9BB0A1] shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('architecture')}
            className="h-8 px-3 text-xs font-semibold text-[#15623B] bg-[#E8F4EC] hover:bg-[#D7ECDE] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            View Diagram
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analysis')}
            className="h-8 px-3.5 text-xs font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Run Pipeline
          </button>
        </div>
      </div>
    </div>
  );
}
