import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Heart,
  Leaf,
  MessageSquare,
  Play,
  ShieldCheck,
  Sparkles,
  Sprout,
  Square,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { JennieMascot } from './AarohiMascot';
import type { NavTab } from './Sidebar';

interface AppGuideViewProps {
  onNavigate: (tab: NavTab) => void;
}

type GuideTopicId = 'tells' | 'important' | 'advantages' | 'how';

interface GuideTopic {
  id: GuideTopicId;
  tabLabel: string;
  badge: string;
  jennieSpeech: string;
  accentFrom: string;
  accentTo: string;
}

const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: 'tells',
    tabLabel: 'What It Tells',
    badge: 'Core Insights',
    jennieSpeech:
      'CropCycle AI tells you how much stubble your field produces, which eco-friendly reuse method fits best, exact state subsidies, your net cost & ROI, and how much smoke and CO₂ you save!',
    accentFrom: 'from-[#2BA665]',
    accentTo: 'to-[#15623B]',
  },
  {
    id: 'important',
    tabLabel: 'Why Important',
    badge: 'Real-World Impact',
    jennieSpeech:
      'Burning crop stubble chokes air quality with PM2.5 smoke and destroys soil nutrients. This app gives farmers practical, profitable alternatives right inside the tight harvest-to-sowing window!',
    accentFrom: 'from-[#E5B857]',
    accentTo: 'to-[#B87D1D]',
  },
  {
    id: 'advantages',
    tabLabel: 'Advantages',
    badge: 'Why It Stands Out',
    jennieSpeech:
      'Unlike a normal chatbot, CropCycle AI uses 8 specialized agents, official ICAR & MNRE policy citations, safety guardrails with farmer sign-off, bilingual English & Hindi output, plus a full Python version!',
    accentFrom: 'from-[#3BB2C9]',
    accentTo: 'to-[#1B7387]',
  },
  {
    id: 'how',
    tabLabel: 'How to Use',
    badge: '4 Easy Steps',
    jennieSpeech:
      'Super simple! Enter your crop, state, and acres (or tap a preset), run the 8-agent analysis, review your visual verdict & subsidies, sign off, and ask follow-up questions in Advisor Chat!',
    accentFrom: 'from-[#8577F0]',
    accentTo: 'to-[#4A3DB3]',
  },
];

const WHAT_IT_TELLS = [
  {
    icon: Sprout,
    title: 'Residue Quantity',
    detail: 'Dry biomass tonnes, moisture level & burning baseline loss.',
    tone: 'bg-[#E5F6EC] text-[#14653B]',
  },
  {
    icon: Compass,
    title: 'Best Reuse Pathways',
    detail: 'Ranks Happy Seeder, baling, composting, biochar & bio-CNG.',
    tone: 'bg-[#E4F7FB] text-[#146173]',
  },
  {
    icon: TrendingUp,
    title: 'Costs, Subsidies & ROI',
    detail: 'Applies state CRM schemes, buyer revenue & payback period.',
    tone: 'bg-[#FDF4DE] text-[#8F5B0B]',
  },
  {
    icon: Wind,
    title: 'Climate & Clean-Air Savings',
    detail: 'Shows avoided CO₂e, PM2.5 smoke & tree equivalents.',
    tone: 'bg-[#EEEBFF] text-[#4336A3]',
  },
];

const WHY_IMPORTANT = [
  {
    title: 'Stops Toxic Stubble Smoke',
    detail: 'Directly reduces seasonal PM2.5 smog and greenhouse gas emissions across farming belts.',
  },
  {
    title: 'Protects Soil Health',
    detail: 'In-situ mulching locks in moisture, preserves microbes, and boosts organic carbon.',
  },
  {
    title: 'Saves Tight Sowing Time',
    detail: 'Helps farmers clear or sow through residue inside short 7–15 day turnaround windows.',
  },
  {
    title: 'Turns Waste Into Income',
    detail: 'Matches leftover straw with buyers for biomass power, pellets, and bio-CNG plants.',
  },
];

const ADVANTAGES = [
  {
    icon: Sparkles,
    title: '8 Coordinated AI Agents',
    detail: 'Structured multi-agent teamwork instead of one unverified prompt.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe & Grounded',
    detail: 'Uses 7 official ICAR, PUSA & MNRE bulletins plus 6 validation checks.',
  },
  {
    icon: Award,
    title: 'Human Farmer Sign-Off',
    detail: 'Final decisions pause for review so recommendations stay trustworthy.',
  },
  {
    icon: Heart,
    title: 'Bilingual & Dual Stack',
    detail: 'Delivers English & Hindi guidance, live web UI, and Python/Streamlit code.',
  },
];

const HOW_STEPS = [
  {
    step: '01',
    title: 'Enter Farm Details',
    detail: 'Select state, crop, acres, days left, and budget — or click a ready preset.',
  },
  {
    step: '02',
    title: 'Run 8-Agent Analysis',
    detail: 'All agents estimate biomass, subsidies, emissions, and draft your plan.',
  },
  {
    step: '03',
    title: 'Review & Sign Off',
    detail: 'Compare charts, costs, and emission savings, then approve or revise.',
  },
  {
    step: '04',
    title: 'Ask Follow-Up Questions',
    detail: 'Open Advisor Chat to ask anything in English or Hindi about your plan.',
  },
];

export function AppGuideView({ onNavigate }: AppGuideViewProps) {
  const [topicIdx, setTopicIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [jennieExcited, setJennieExcited] = useState(false);
  const [reactionCount, setReactionCount] = useState(0);
  const [autoTour, setAutoTour] = useState(false);

  const activeTopic = GUIDE_TOPICS[topicIdx];

  useEffect(() => {
    setTypedText('');
    setIsTyping(true);
    let cursor = 0;

    const timer = window.setInterval(() => {
      cursor += 1;
      setTypedText(activeTopic.jennieSpeech.slice(0, cursor));
      if (cursor >= activeTopic.jennieSpeech.length) {
        window.clearInterval(timer);
        setIsTyping(false);
      }
    }, 16);

    return () => window.clearInterval(timer);
  }, [activeTopic.jennieSpeech]);

  useEffect(() => {
    if (!autoTour) return;
    const t = window.setInterval(() => {
      setTopicIdx((prev) => (prev + 1) % GUIDE_TOPICS.length);
      triggerReaction();
    }, 5200);
    return () => window.clearInterval(t);
  }, [autoTour]);

  function triggerReaction() {
    setReactionCount((c) => c + 1);
    setJennieExcited(true);
    window.setTimeout(() => setJennieExcited(false), 1300);
  }

  function selectTopic(idx: number) {
    setAutoTour(false);
    setTopicIdx(idx);
    triggerReaction();
  }

  function handleNextTopic() {
    setAutoTour(false);
    setTopicIdx((prev) => (prev + 1) % GUIDE_TOPICS.length);
    triggerReaction();
  }

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122017]">
            What This App Tells &amp; How It’s Used
          </h1>
          <p className="text-sm text-[#56685C] mt-0.5">
            Purpose, importance, key advantages, and quick steps — explained by Jennie.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full bg-[#FDF4DE] border border-[#EED394] font-mono text-xs font-semibold text-[#8A570C]">
          <Leaf className="h-3.5 w-3.5" />
          Project Overview
        </span>
      </div>

      {/* Anime Hero Guide Stage featuring Live Waving Jennie */}
      <section className="relative overflow-hidden rounded-3xl border border-[#2C563E] shadow-xl shadow-[#0A2014]/20">
        <img
          src="/src/assets/images/anime_ghibli_landscape_1798117527579.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55 select-none pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B2115]/92 via-[#102E1D]/84 to-[#0A1F14]/90 pointer-events-none"
        />

        {/* Ambient floating particles */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          {[
            { l: '10%', t: '20%', d: '0s', g: true },
            { l: '32%', t: '78%', d: '1.1s', g: false },
            { l: '58%', t: '16%', d: '1.9s', g: true },
            { l: '86%', t: '28%', d: '0.8s', g: false },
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
          <div className="shrink-0">
            <JennieMascot
              onInteract={handleNextTopic}
              excited={jennieExcited}
              reactionCount={reactionCount}
            />
          </div>

          <div className="flex-1 w-full space-y-4">
            {/* Topic selector pills */}
            <div className="flex flex-wrap items-center gap-2">
              {GUIDE_TOPICS.map((topic, idx) => {
                const isActive = topicIdx === idx;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => selectTopic(idx)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-gradient-to-r from-[#7EF0B1] to-[#F4CD72] text-[#091A11] border-transparent shadow-sm'
                        : 'bg-white/10 hover:bg-white/20 text-[#E0F3E8] border-white/20'
                    }`}
                  >
                    {topic.tabLabel}
                  </button>
                );
              })}
            </div>

            {/* Warm anime speech bubble */}
            <div className="rounded-2xl bg-[#FFFDF6]/96 backdrop-blur-md border border-[#F2D58E] px-5 py-4 text-[#12261A] shadow-xl shadow-black/25 min-h-[112px] flex flex-col justify-between">
              <p className="text-sm sm:text-[15px] font-medium leading-relaxed">
                “{typedText}
                {isTyping ? (
                  <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-[#14653B] animate-pulse" />
                ) : (
                  '”'
                )}
              </p>
              <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-[#3C6A50]">
                <span>{activeTopic.badge}</span>
                <span>Tap Jennie for next point</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleNextTopic}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-[#091A11] bg-gradient-to-r from-[#7EF0B1] via-[#C6F2A6] to-[#F4C96B] hover:brightness-105 rounded-lg shadow-sm cursor-pointer"
              >
                <span>Next Topic</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setAutoTour((v) => !v)}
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

      {/* Block 1: What This App Tells You */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#122017]">
            What This App Tells You
          </h2>
          <button
            type="button"
            onClick={() => selectTopic(0)}
            className="text-xs font-semibold text-[#15623B] hover:underline cursor-pointer"
          >
            Ask Jennie →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {WHAT_IT_TELLS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                whileHover={{ y: -3 }}
                className="surface-card rounded-2xl p-5 space-y-3"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#122017]">{item.title}</h3>
                  <p className="mt-1 text-xs text-[#4F6256] leading-relaxed">{item.detail}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Block 2 & 3 Side-by-Side: Why It's Important + Advantages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Why It Is Important */}
        <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4 border-t-4 border-t-[#E5B857]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#122017]">
              Why It Is Important
            </h2>
            <button
              type="button"
              onClick={() => selectTopic(1)}
              className="text-xs font-semibold text-[#9A630E] hover:underline cursor-pointer"
            >
              Ask Jennie →
            </button>
          </div>
          <div className="space-y-3">
            {WHY_IMPORTANT.map((row) => (
              <div key={row.title} className="flex items-start gap-3">
                <CheckCircle2 className="h-4.5 w-4.5 text-[#D08F22] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-[#122017]">{row.title}</div>
                  <div className="text-xs text-[#4F6256] leading-relaxed mt-0.5">{row.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Key Advantages */}
        <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4 border-t-4 border-t-[#2BA665]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#122017]">
              Key Advantages
            </h2>
            <button
              type="button"
              onClick={() => selectTopic(2)}
              className="text-xs font-semibold text-[#15623B] hover:underline cursor-pointer"
            >
              Ask Jennie →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {ADVANTAGES.map((adv) => {
              const Icon = adv.icon;
              return (
                <div
                  key={adv.title}
                  className="rounded-xl bg-[#F4F8F4] border border-[#DCE8DD] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-[#14653B]">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold text-[#122017]">{adv.title}</span>
                  </div>
                  <p className="text-[11.5px] text-[#4F6256] leading-relaxed">
                    {adv.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Block 4: How to Use It (4 Simple Steps) */}
      <section className="surface-dark rounded-2xl p-6 text-white space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#25593C] text-[#84EBB2]">
              <ClipboardCheck className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">How to Use CropCycle AI</h2>
              <p className="text-xs text-[#A8C4B3]">From farm inputs to clean-air plan in under a minute.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-1.5 h-8.5 px-3 text-xs font-semibold text-[#DDF7E8] bg-white/10 hover:bg-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Advisor Chat</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="inline-flex items-center gap-1.5 h-8.5 px-3.5 text-xs font-bold text-[#091A11] bg-gradient-to-r from-[#7EF0B1] to-[#F4CD72] hover:brightness-105 rounded-lg transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Try Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {HOW_STEPS.map((s) => (
            <div
              key={s.step}
              className="rounded-xl bg-white/8 border border-white/14 p-4 space-y-2"
            >
              <span className="font-mono text-xs font-bold text-[#F4CD72]">
                STEP {s.step}
              </span>
              <div className="text-sm font-bold text-white">{s.title}</div>
              <p className="text-xs text-[#C2D9CB] leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
