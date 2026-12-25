import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Play,
  RefreshCw,
  ShieldCheck,
  Sprout,
  Wheat,
} from 'lucide-react';
import { SAMPLE_PRESETS, STATE_PROFILES } from '../shared/knowledgeBase.ts';
import type {
  AnalysisResult,
  CropType,
  FarmInput,
  HumanDecision,
  IndianState,
  MachineryAccess,
  PathwayEvaluation,
} from '../shared/types.ts';
import { formatInr, formatNumber, formatShortDate } from './FormatUtils.ts';
import {
  AgentPipelineGrid,
  BurningVsCleanChart,
  DiversionDonutChart,
  FinancialBarsChart,
  ImpactEquivalentsStrip,
} from './VisualCharts.tsx';
import {
  LiveAgentsBoard,
  type LiveAgentState,
} from './LiveAgentsBoard.tsx';
import { ZeroBurnBadgeCard } from './ZeroBurnBadgeCard.tsx';
import { GrowingFarmIllustration } from './GrowingFarmIllustration.tsx';

interface AnalysisViewProps {
  activeResult: AnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  liveAgentStates: Record<number, LiveAgentState>;
  onRunAnalysis: (input: FarmInput) => Promise<void>;
  onSaveDecision: (runId: string, decision: HumanDecision) => void;
  onOpenChat: () => void;
}

const CROP_OPTIONS: Array<{ value: CropType; label: string }> = [
  { value: 'wheat', label: 'Wheat (Rabi)' },
  { value: 'paddy', label: 'Paddy (Kharif)' },
  { value: 'sugarcane', label: 'Sugarcane' },
  { value: 'maize', label: 'Maize' },
  { value: 'cotton', label: 'Cotton' },
];

const STATE_OPTIONS = Object.keys(STATE_PROFILES) as IndianState[];

const MACHINERY_OPTIONS: Array<{ value: MachineryAccess; label: string }> = [
  { value: 'rental', label: 'Rental / CHC' },
  { value: 'owned', label: 'Owned Tractor' },
  { value: 'none', label: 'No Machinery' },
];

type SortKey = 'suitabilityScore' | 'netReturnInr' | 'netCostInr' | 'turnaroundDays' | 'co2AvoidedKg';

export function AnalysisView({
  activeResult,
  isLoading,
  error,
  liveAgentStates,
  onRunAnalysis,
  onSaveDecision,
  onOpenChat,
}: AnalysisViewProps) {
  const defaultPreset = SAMPLE_PRESETS[0].input;
  const [form, setForm] = useState<FarmInput>(activeResult?.input ?? defaultPreset);
  const [residueOverrideStr, setResidueOverrideStr] = useState<string>(
    activeResult?.input.residueTonnes ? String(activeResult.input.residueTonnes) : ''
  );

  const [pathwayView, setPathwayView] = useState<'chart' | 'table'>('chart');
  const [sortKey, setSortKey] = useState<SortKey>('suitabilityScore');
  const [sortAsc, setSortAsc] = useState(false);
  const [showHindi, setShowHindi] = useState(false);

  const [selectedPathwayId, setSelectedPathwayId] = useState<string>(
    activeResult?.decision?.selectedPathwayId ?? activeResult?.topPathwayId ?? ''
  );
  const [reviewerName, setReviewerName] = useState<string>(
    activeResult?.decision?.reviewerName ?? activeResult?.input.farmerName ?? ''
  );
  const [decisionNotes, setDecisionNotes] = useState<string>(
    activeResult?.decision?.notes ?? ''
  );

  React.useEffect(() => {
    if (activeResult) {
      setForm(activeResult.input);
      setResidueOverrideStr(
        activeResult.input.residueTonnes ? String(activeResult.input.residueTonnes) : ''
      );
      setSelectedPathwayId(
        activeResult.decision?.selectedPathwayId ?? activeResult.topPathwayId
      );
      setReviewerName(
        activeResult.decision?.reviewerName ?? activeResult.input.farmerName ?? ''
      );
      setDecisionNotes(activeResult.decision?.notes ?? '');
      setShowHindi(activeResult.input.language === 'hi');
    }
  }, [activeResult?.runId]);

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [balingImgFailed, setBalingImgFailed] = useState(false);
  const [compostImgFailed, setCompostImgFailed] = useState(false);

  function applyPreset(presetId: string) {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setForm(preset.input);
    setResidueOverrideStr(
      preset.input.residueTonnes !== null ? String(preset.input.residueTonnes) : ''
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedOverride =
      residueOverrideStr.trim() === '' ? null : Number(residueOverrideStr);
    await onRunAnalysis({
      ...form,
      residueTonnes: Number.isFinite(parsedOverride) ? parsedOverride : null,
    });
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(key === 'netCostInr' || key === 'turnaroundDays');
    }
  }

  const sortedPathways = useMemo(() => {
    if (!activeResult) return [];
    const copy = [...activeResult.pathways];
    copy.sort((a, b) => (sortAsc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]));
    return copy;
  }, [activeResult, sortKey, sortAsc]);

  const topPathway: PathwayEvaluation | null = useMemo(() => {
    if (!activeResult) return null;
    return (
      activeResult.pathways.find((p) => p.id === activeResult.topPathwayId) ??
      activeResult.pathways[0] ??
      null
    );
  }, [activeResult]);

  function submitDecision(status: HumanDecision['status']) {
    if (!activeResult) return;
    const chosen =
      activeResult.pathways.find((p) => p.id === selectedPathwayId) ?? topPathway;
    if (!chosen) return;
    onSaveDecision(activeResult.runId, {
      status,
      selectedPathwayId: chosen.id,
      selectedPathwayName: chosen.name,
      reviewerName: reviewerName.trim() || 'Farmer',
      notes: decisionNotes.trim(),
      decidedAt: new Date().toISOString(),
    });
  }

  const equivalents = activeResult?.environmentalEquivalents ?? {
    treesEquivalentPerYear: topPathway ? Math.max(1, Math.round(topPathway.co2AvoidedKg / 21.7)) : 0,
    carKmAvoided: topPathway ? Math.round(topPathway.co2AvoidedKg / 0.12) : 0,
    fertilizerBagsSaved: 0,
    soilCarbonRetainedKg: 0,
  };

  return (
    <div className="space-y-6">
      {/* Main Split: Intake Form + Hero / Active Verdict */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Sleek Farm Setup Panel */}
        <section className="xl:col-span-4 surface-card rounded-2xl p-5 space-y-4 animate-rise">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#102016]">
              Farm Setup
            </h2>
            <span className="text-xs font-mono text-[#15623B] font-medium">
              8 Agents
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {SAMPLE_PRESETS.map((preset) => {
              const selected =
                form.crop === preset.input.crop &&
                form.state === preset.input.state &&
                form.landAreaAcres === preset.input.landAreaAcres;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`px-2.5 py-2 text-left text-xs rounded-lg border transition-all truncate font-medium cursor-pointer ${
                    selected
                      ? 'bg-[#E6F4EC] border-[#5DAA80] text-[#0E3F26]'
                      : 'bg-[#F4F7F3] border-[#D6E0D5] hover:bg-[#EBF4EE] hover:border-[#9CC3AB] text-[#1D3024]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            <input
              type="text"
              value={form.farmerName ?? ''}
              onChange={(e) => setForm({ ...form, farmerName: e.target.value })}
              placeholder="Farmer or plot name"
              aria-label="Farmer or plot name"
              className="w-full h-9 px-3 text-sm bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                  Crop
                </label>
                <select
                  value={form.crop}
                  onChange={(e) => setForm({ ...form, crop: e.target.value as CropType })}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                >
                  {CROP_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                  State
                </label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value as IndianState })}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                >
                  {STATE_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                  Area (acres)
                </label>
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  required
                  value={form.landAreaAcres}
                  onChange={(e) => setForm({ ...form, landAreaAcres: Number(e.target.value) })}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                  Residue (t, opt.)
                </label>
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  value={residueOverrideStr}
                  onChange={(e) => setResidueOverrideStr(e.target.value)}
                  placeholder="Auto"
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-[#CFD9CE] rounded-lg placeholder:font-sans placeholder:text-[#7B8B80] focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                  Budget (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={form.budgetInr}
                  onChange={(e) => setForm({ ...form, budgetInr: Number(e.target.value) })}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                  Window (days)
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={form.sowingWindowDays}
                  onChange={(e) => setForm({ ...form, sowingWindowDays: Number(e.target.value) })}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                Machinery
              </label>
              <select
                value={form.machineryAccess}
                onChange={(e) => setForm({ ...form, machineryAccess: e.target.value as MachineryAccess })}
                className="w-full h-9 px-2.5 text-sm bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
              >
                {MACHINERY_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-semibold text-white bg-gradient-to-r from-[#135A36] via-[#197044] to-[#218652] hover:from-[#0F4A2C] hover:to-[#197044] disabled:opacity-60 rounded-lg shadow-md shadow-[#15623B]/20 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Running 8 Agents</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Run Analysis</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Right: Hero Visual (Empty) OR Photo-Blended Dark Verdict Card */}
        <div className="xl:col-span-8 space-y-5">
          {!activeResult && !isLoading && (
            <div className="space-y-5 animate-rise-delay">
              {/* Flagship Editorial Hero with 1-click demo CTA & metric strip */}
              <div className="relative overflow-hidden rounded-2xl border border-[#244030] bg-[#0B1912] min-h-[340px] flex flex-col justify-end shadow-xl shadow-[#0E2418]/20">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_wheat_field_1798006885172.jpg"
                    alt="Harvested golden wheat field with sustainable straw mulch rows"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover scale-[1.01]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#1B4A31] to-[#0E1E15] flex items-center justify-center">
                    <Wheat className="h-24 w-24 text-white/15" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07120C]/92 via-[#091810]/45 to-transparent" />

                <div className="relative p-6 sm:p-8 text-white space-y-5">
                  <div className="space-y-2 max-w-xl">
                    <div className="text-xs font-medium text-[#7FE6AD]">
                      CropCycle AI <span aria-hidden="true">·</span> Zero-Burn Intelligence
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.12] text-balance">
                      Turn harvest residue into farm profit.
                    </h1>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => void onRunAnalysis(SAMPLE_PRESETS[0].input)}
                        className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-[#0A1A12] bg-gradient-to-r from-[#7FE6AD] to-[#E9C477] hover:brightness-105 rounded-lg shadow-lg shadow-black/25 transition-all cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Try Punjab Wheat Demo</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Clean horizontal metric row */}
                  <div className="grid grid-cols-4 gap-3 pt-4 border-t border-white/15 max-w-lg">
                    {[
                      { k: '8', l: 'Agents' },
                      { k: '7', l: 'KB Docs' },
                      { k: '5', l: 'Crops' },
                      { k: '6/6', l: 'Tests' },
                    ].map((stat) => (
                      <div key={stat.l}>
                        <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-white leading-none">
                          {stat.k}
                        </div>
                        <div className="text-[11px] text-[#B7CEBF] mt-1">
                          {stat.l}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Magazine-style photo pathway cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => void onRunAnalysis(SAMPLE_PRESETS[0].input)}
                  className="surface-card surface-card-interactive rounded-2xl overflow-hidden group text-left cursor-pointer"
                >
                  <div className="aspect-[16/9] relative overflow-hidden bg-[#DCE4D9]">
                    {!balingImgFailed ? (
                      <img
                        src="/src/assets/images/pathway_baling_1798006884379.jpg"
                        alt="Tractor baling dry crop straw into neat bales"
                        referrerPolicy="no-referrer"
                        onError={() => setBalingImgFailed(true)}
                        className="h-full w-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-[#E4ECE1]">
                        <Sprout className="h-10 w-10 text-[#15623B]/40" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <div className="text-[11px] text-[#BFE5CE]">Ex-Situ · 6 days</div>
                        <div className="text-base font-bold">Baling & Biomass</div>
                      </div>
                      <span className="font-mono text-xs text-[#F2CA78] font-semibold">
                        ~₹2,350/t
                      </span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void onRunAnalysis(SAMPLE_PRESETS[2].input)}
                  className="surface-card surface-card-interactive rounded-2xl overflow-hidden group text-left cursor-pointer"
                >
                  <div className="aspect-[16/9] relative overflow-hidden bg-[#DCE4D9]">
                    {!compostImgFailed ? (
                      <img
                        src="/src/assets/images/pathway_compost_1798006885614.jpg"
                        alt="Dark organic compost mixed with chopped wheat straw"
                        referrerPolicy="no-referrer"
                        onError={() => setCompostImgFailed(true)}
                        className="h-full w-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-[#E4ECE1]">
                        <Sprout className="h-10 w-10 text-[#15623B]/40" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <div className="text-[11px] text-[#BFE5CE]">Soil Carbon · Low Cost</div>
                        <div className="text-base font-bold">Compost & Bio-Spray</div>
                      </div>
                      <span className="font-mono text-xs text-[#7FE6AD] font-semibold">
                        90% NPK
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {isLoading && (
            <LiveAgentsBoard states={liveAgentStates} isRunning={true} />
          )}

          {!isLoading &&
            error &&
            Object.values(liveAgentStates).some((s) => s.status === 'error') && (
              <LiveAgentsBoard states={liveAgentStates} isRunning={false} />
            )}

          {activeResult && !isLoading && topPathway && (
            <div className="space-y-5 animate-rise">
              {/* Photo-Blended Executive Verdict Hero */}
              <section className="relative overflow-hidden surface-dark rounded-2xl p-6 text-white">
                {!heroImgFailed && (
                  <img
                    src="/src/assets/images/hero_wheat_field_1798006885172.jpg"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity pointer-events-none"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-br from-[#0F271B]/95 via-[#0C2016]/92 to-[#09150F]/97 pointer-events-none" />

                <div className="relative space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs text-[#8EE2B2] font-medium">
                        {activeResult.input.farmerName || `${activeResult.input.state} Plot`} ·{' '}
                        {activeResult.residueAssessment.cropLabel} · {activeResult.input.landAreaAcres} ac
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
                        {!topPathway.withinBudget || !topPathway.withinWindow
                          ? 'No option fits your budget and time. Closest option shown below.'
                          : activeResult.geminiAdvisory?.verdictHeadline || topPathway.name}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {activeResult.geminiAdvisory?.hindiSummary && (
                        <div className="inline-flex p-0.5 rounded-lg bg-white/10">
                          <button
                            type="button"
                            onClick={() => setShowHindi(false)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                              !showHindi ? 'bg-white text-[#0E1E15]' : 'text-[#C2D6C8] hover:text-white'
                            }`}
                          >
                            EN
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowHindi(true)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                              showHindi ? 'bg-white text-[#0E1E15]' : 'text-[#C2D6C8] hover:text-white'
                            }`}
                          >
                            हिंदी
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={onOpenChat}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/12 hover:bg-white/22 text-xs font-medium text-white transition-colors cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Ask AI</span>
                      </button>
                    </div>
                  </div>

                  {/* Donut + 3 Key Figures */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pt-1">
                    <div className="md:col-span-5">
                      <DiversionDonutChart
                        percent={topPathway.residueDiversionPct}
                        tonnesSaved={topPathway.residueDivertedTonnes}
                        totalTonnes={activeResult.residueAssessment.estimatedTonnes}
                      />
                    </div>
                    <div className="md:col-span-7 grid grid-cols-3 gap-4 md:border-l md:border-white/15 md:pl-6">
                      <div>
                        <div className="text-xs text-[#A3C2AE]">Net Return</div>
                        <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-[#72E6A6] mt-1">
                          {formatInr(topPathway.netReturnInr)}
                        </div>
                        <div className="font-mono text-[11px] text-[#95B6A0] mt-0.5">
                          {topPathway.roiPct}% ROI
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#A3C2AE]">Net Cost</div>
                        <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-white mt-1">
                          {formatInr(topPathway.netCostInr)}
                        </div>
                        <div className="font-mono text-[11px] text-[#EBC577] mt-0.5">
                          -{formatInr(topPathway.subsidyInr)} sub.
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#A3C2AE]">CO₂e Saved</div>
                        <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-white mt-1">
                          {formatNumber(topPathway.co2AvoidedKg / 1000, 1)} t
                        </div>
                        <div className="font-mono text-[11px] text-[#95B6A0] mt-0.5">
                          {topPathway.turnaroundDays}d ready
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Crisp single-line summary */}
                  {activeResult.geminiAdvisory ? (
                    <div className="pt-4 border-t border-white/12 space-y-2">
                      <p className="text-sm text-[#E0EEE4] leading-relaxed">
                        {showHindi && activeResult.geminiAdvisory.hindiSummary
                          ? activeResult.geminiAdvisory.hindiSummary
                          : activeResult.geminiAdvisory.executiveSummary}
                      </p>
                      {!showHindi && activeResult.geminiAdvisory.consensusBullets?.length > 0 && (
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#9CE0B9]">
                          {activeResult.geminiAdvisory.consensusBullets.map((b, i) => (
                            <span key={i}>• {b}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-4 border-t border-white/12 flex items-center justify-between gap-3 text-xs text-[#FCD34D]">
                      <span className="inline-flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>{activeResult.geminiError || 'AI summary unavailable.'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void onRunAnalysis(activeResult.input)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Retry
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {/* Climate Equivalents Strip */}
              <ImpactEquivalentsStrip
                equivalents={equivalents}
                penaltyAvoidedInr={activeResult.residueAssessment.burningPenaltyExposureInr}
              />
            </div>
          )}
        </div>
      </div>

      {/* Full-width Executive Visual Sections */}
      {activeResult && !isLoading && topPathway && (
        <div className="space-y-6 animate-rise-delay">
          {/* Interactive 8-Agent Pipeline Grid */}
          <section className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#102016]">
                8-Agent Pipeline
              </h2>
              <span className="text-xs text-[#5B6B60]">
                Click any agent to inspect output
              </span>
            </div>
            <AgentPipelineGrid steps={activeResult.agentTrace} />
          </section>

          {/* Dual Visual Charts Row: Burning vs Clean + Pathway Economics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 flex flex-col">
              <BurningVsCleanChart
                burningCo2Kg={activeResult.residueAssessment.burningBaselineCo2Kg}
                avoidedCo2Kg={topPathway.co2AvoidedKg}
                burningPm25Kg={activeResult.residueAssessment.burningBaselinePm25Kg}
                avoidedPm25Kg={topPathway.pm25AvoidedKg}
                pathwayName={topPathway.shortName}
              />
            </div>

            <section className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#102016]">
                  Pathway Economics
                </h2>
                <div className="inline-flex p-1 bg-[#E7EEE7] rounded-lg self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setPathwayView('chart')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      pathwayView === 'chart'
                        ? 'bg-white text-[#102016] shadow-xs'
                        : 'text-[#55665B] hover:text-[#102016]'
                    }`}
                  >
                    Visual Chart
                  </button>
                  <button
                    type="button"
                    onClick={() => setPathwayView('table')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      pathwayView === 'table'
                        ? 'bg-white text-[#102016] shadow-xs'
                        : 'text-[#55665B] hover:text-[#102016]'
                    }`}
                  >
                    Data Table
                  </button>
                </div>
              </div>

              {pathwayView === 'chart' ? (
                <FinancialBarsChart
                  pathways={sortedPathways}
                  topPathwayId={activeResult.topPathwayId}
                />
              ) : (
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#F3F6F2] text-[#4E5E53] border-b border-[#DCE3DA]">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Pathway</th>
                        <th className="py-2.5 px-2 font-medium">Status</th>
                        <th className="py-2.5 px-2 font-medium text-right">
                          <button type="button" onClick={() => handleSort('netCostInr')} className="inline-flex items-center gap-1 hover:text-[#102016]">
                            Cost <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2.5 px-2 font-medium text-right">Sub.</th>
                        <th className="py-2.5 px-2 font-medium text-right">
                          <button type="button" onClick={() => handleSort('netReturnInr')} className="inline-flex items-center gap-1 hover:text-[#102016]">
                            Return <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2.5 px-2 font-medium text-right">
                          <button type="button" onClick={() => handleSort('turnaroundDays')} className="inline-flex items-center gap-1 hover:text-[#102016]">
                            Days <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          <button type="button" onClick={() => handleSort('co2AvoidedKg')} className="inline-flex items-center gap-1 hover:text-[#102016]">
                            CO₂e <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4EBE2]">
                      {sortedPathways.map((p) => (
                        <tr key={p.id} className={p.id === activeResult.topPathwayId ? 'bg-[#ECF6F0]' : 'hover:bg-[#F8FAF7]'}>
                          <td className="py-3 px-3 font-semibold text-[#102016] whitespace-nowrap">{p.shortName}</td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <span className={p.fitStatus === 'Recommended' ? 'text-[#15623B] font-semibold' : p.fitStatus === 'Viable' ? 'text-[#4E5E53]' : 'text-[#B45309] font-medium'}>
                              {p.fitStatus}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums">{formatInr(p.netCostInr)}</td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-[#8A6114]">{formatInr(p.subsidyInr)}</td>
                          <td className={`py-3 px-2 text-right font-mono tabular-nums font-semibold ${p.netReturnInr >= 0 ? 'text-[#15623B]' : 'text-[#B91C1C]'}`}>
                            {formatInr(p.netReturnInr)}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums">{p.turnaroundDays}d</td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">{formatNumber(p.co2AvoidedKg / 1000, 1)} t</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Action Timeline + Guardrails + Sign-Off */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 space-y-6">
              {activeResult.geminiAdvisory?.actionSteps && activeResult.geminiAdvisory.actionSteps.length > 0 && (
                <section className="surface-card rounded-2xl p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#102016]">
                    Action Plan
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {activeResult.geminiAdvisory.actionSteps.map((step, i) => (
                      <div key={i} className="rounded-xl bg-gradient-to-br from-[#F4F8F4] to-[#ECF2EC] border border-[#D4DFD3] p-4 space-y-1.5">
                        <div className="font-mono text-xs font-semibold text-[#15623B]">
                          {step.dayRange}
                        </div>
                        <div className="text-sm font-bold text-[#102016]">
                          {step.phase}
                        </div>
                        <div className="text-xs text-[#4F6055] leading-relaxed">
                          {step.action}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="surface-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#102016]">
                    Validation Checks
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[#15623B] font-semibold">
                    {activeResult.validationChecks.filter((c) => c.status === 'pass').length}/
                    {activeResult.validationChecks.length} pass
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeResult.validationChecks.map((check) => (
                    <div
                      key={check.id}
                      className="rounded-xl border border-[#DCE3DA] bg-[#F8FAF7] px-3.5 py-3 flex items-start gap-2.5"
                    >
                      {check.status === 'pass' ? (
                        <CheckCircle2 className="h-4 w-4 text-[#15623B] shrink-0 mt-0.5" />
                      ) : check.status === 'warning' ? (
                        <AlertTriangle className="h-4 w-4 text-[#C48B28] shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-[#B91C1C] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#102016]">
                          {check.rule}
                        </div>
                        <div className="text-[11px] text-[#56665B] mt-0.5 leading-snug">
                          {check.detail}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Farmer Sign-Off */}
            <section className="lg:col-span-5 surface-card rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#E7F5ED] to-[#D1EBDC] flex items-center justify-center shrink-0">
                    <ShieldCheck className="h-5 w-5 text-[#15623B]" />
                  </div>
                  <h2 className="text-base font-bold text-[#102016]">
                    Farmer Approval
                  </h2>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                    Pathway
                  </label>
                  <select
                    value={selectedPathwayId}
                    onChange={(e) => setSelectedPathwayId(e.target.value)}
                    className="w-full h-9 px-2.5 text-sm bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                  >
                    {activeResult.pathways.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortName} ({formatInr(p.netReturnInr)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                    Reviewer
                  </label>
                  <input
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Farmer or officer name"
                    className="w-full h-9 px-3 text-sm bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#4E5E53] mb-1">
                    Notes (opt.)
                  </label>
                  <input
                    type="text"
                    value={decisionNotes}
                    onChange={(e) => setDecisionNotes(e.target.value)}
                    placeholder="CHC booking or buyer confirmed"
                    className="w-full h-9 px-3 text-sm bg-white border border-[#CFD9CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15623B]/25 focus:border-[#15623B]"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <GrowingFarmIllustration
                  isGreen={Boolean(
                    activeResult.decision?.status === 'approved' &&
                      (() => {
                        const chosen = activeResult.pathways.find(
                          (p) => p.id === activeResult.decision?.selectedPathwayId
                        );
                        return (
                          chosen &&
                          chosen.residueDiversionPct >= 80 &&
                          !chosen.name.toLowerCase().includes('open burn')
                        );
                      })()
                  )}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => submitDecision('approved')}
                    className="h-10 px-3 text-xs font-semibold text-white bg-gradient-to-r from-[#135A36] to-[#1D784A] hover:brightness-105 rounded-lg shadow-sm transition-all cursor-pointer"
                  >
                    Approve Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => submitDecision('revision_requested')}
                    className="h-10 px-3 text-xs font-semibold text-[#8A5A10] bg-[#FDF5E4] border border-[#E5C682] hover:bg-[#FAECCB] rounded-lg transition-colors cursor-pointer"
                  >
                    Request Revision
                  </button>
                </div>

                {activeResult.decision && (
                  <div className="text-xs text-[#1D3527] bg-[#E8F4ED] border border-[#BBD8C5] rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {activeResult.decision.status === 'approved' ? 'Approved' : 'Revision'} · {activeResult.decision.reviewerName}
                    </span>
                    <span className="font-mono text-[11px] text-[#4C6255] shrink-0">
                      {formatShortDate(activeResult.decision.decidedAt)}
                    </span>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Zero-Burn Farmer Pledge Badge — ONLY shown after approving a non-burning plan */}
          {activeResult.decision?.status === 'approved' &&
            (() => {
              const approvedPathway = activeResult.pathways.find(
                (p) => p.id === activeResult.decision?.selectedPathwayId
              );
              const isNoBurn =
                approvedPathway &&
                approvedPathway.residueDiversionPct >= 80 &&
                !approvedPathway.name.toLowerCase().includes('open burn');
              if (!approvedPathway || !isNoBurn) return null;
              return (
                <ZeroBurnBadgeCard
                  result={activeResult}
                  pathway={approvedPathway}
                />
              );
            })()}
        </div>
      )}
    </div>
  );
}
