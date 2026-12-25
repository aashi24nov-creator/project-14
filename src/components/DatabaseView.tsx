import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CROP_PROFILES,
  PATHWAY_TEMPLATES,
  STATE_PROFILES,
} from '../shared/knowledgeBase.ts';
import type { AnalysisResult, CropType, IndianState } from '../shared/types.ts';

type DbSubTab = 'analyses' | 'plans' | 'reference';
type PlanStatus = 'Planned' | 'Active' | 'Completed';

export interface CustomPlanRecord {
  id: string;
  farmerName: string;
  state: IndianState;
  crop: CropType;
  acres: number;
  pathway: string;
  status: PlanStatus;
  netReturnInr: number;
  co2SavedKg: number;
  savedAt: string;
  notes: string;
}

const STORAGE_KEY_PLANS = 'cropcycle_ai_plans_db_v1';

const CROPS: CropType[] = ['wheat', 'paddy', 'sugarcane', 'maize', 'cotton'];
const STATES: IndianState[] = [
  'Punjab',
  'Haryana',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Maharashtra',
];

interface DatabaseViewProps {
  history: AnalysisResult[];
  onLoadRun: (run: AnalysisResult) => void;
  onDeleteRun: (runId: string) => void;
  onStartNew: () => void;
}

function loadCustomPlans(): CustomPlanRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PLANS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomPlanRecord[]) : [];
  } catch {
    return [];
  }
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatInr(amount: number): string {
  const prefix = amount < 0 ? '-₹' : '₹';
  return `${prefix}${Math.abs(Math.round(amount)).toLocaleString('en-IN')}`;
}

export function DatabaseView({
  history,
  onLoadRun,
  onDeleteRun,
  onStartNew,
}: DatabaseViewProps) {
  const [subTab, setSubTab] = useState<DbSubTab>('analyses');
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [cropFilter, setCropFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [customPlans, setCustomPlans] = useState<CustomPlanRecord[]>(() => loadCustomPlans());
  const [showAddPlan, setShowAddPlan] = useState(false);

  // Add Plan form state
  const [newFarmer, setNewFarmer] = useState('');
  const [newState, setNewState] = useState<IndianState>('Punjab');
  const [newCrop, setNewCrop] = useState<CropType>('wheat');
  const [newAcres, setNewAcres] = useState('5');
  const [newPathway, setNewPathway] = useState(PATHWAY_TEMPLATES[0].name);
  const [newStatus, setNewStatus] = useState<PlanStatus>('Planned');
  const [newNetReturn, setNewNetReturn] = useState('12000');
  const [newCo2, setNewCo2] = useState('18000');
  const [newNotes, setNewNotes] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PLANS, JSON.stringify(customPlans));
    } catch {
      // Ignore storage quota issues
    }
  }, [customPlans]);

  // Filtered Saved Analyses
  const filteredAnalyses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((run) => {
      if (stateFilter !== 'ALL' && run.input.state !== stateFilter) return false;
      if (cropFilter !== 'ALL' && run.input.crop !== cropFilter) return false;
      const decisionStatus = run.decision?.status ?? 'pending';
      if (statusFilter !== 'ALL' && decisionStatus !== statusFilter) return false;
      if (!q) return true;
      const top = run.pathways.find((p) => p.id === run.topPathwayId);
      const haystack = [
        run.input.farmerName || '',
        run.input.state,
        run.input.crop,
        top?.name || '',
        run.runId,
        run.input.notes || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [history, query, stateFilter, cropFilter, statusFilter]);

  // Combined past residue plans (saved runs with decisions or top pathways + custom logged records)
  const combinedPlans = useMemo(() => {
    const fromHistory: Array<CustomPlanRecord & { source: 'analysis'; runRef: AnalysisResult }> =
      history.map((run) => {
        const chosenId = run.decision?.selectedPathwayId ?? run.topPathwayId;
        const pathway =
          run.pathways.find((p) => p.id === chosenId) ?? run.pathways[0];
        const status: PlanStatus =
          run.decision?.status === 'approved'
            ? 'Completed'
            : run.decision?.status === 'revision_requested'
              ? 'Planned'
              : 'Active';
        return {
          id: `run_${run.runId}`,
          farmerName: run.input.farmerName || 'Unnamed Farm',
          state: run.input.state,
          crop: run.input.crop,
          acres: run.input.landAreaAcres,
          pathway: pathway?.name || 'Recommended Plan',
          status,
          netReturnInr: pathway?.netReturnInr ?? 0,
          co2SavedKg: pathway?.co2AvoidedKg ?? 0,
          savedAt: run.decision?.decidedAt ?? run.timestamp,
          notes: run.decision?.notes || run.input.notes || '',
          source: 'analysis',
          runRef: run,
        };
      });

    const manual = customPlans.map((p) => ({
      ...p,
      source: 'custom' as const,
      runRef: null as AnalysisResult | null,
    }));

    const q = query.trim().toLowerCase();
    return [...manual, ...fromHistory].filter((row) => {
      if (stateFilter !== 'ALL' && row.state !== stateFilter) return false;
      if (cropFilter !== 'ALL' && row.crop !== cropFilter) return false;
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (!q) return true;
      return `${row.farmerName} ${row.state} ${row.crop} ${row.pathway} ${row.notes}`
        .toLowerCase()
        .includes(q);
    });
  }, [history, customPlans, query, stateFilter, cropFilter, statusFilter]);

  // Filtered Reference Records
  const filteredCrops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(CROP_PROFILES).filter((c) => {
      if (cropFilter !== 'ALL' && c.id !== cropFilter) return false;
      if (!q) return true;
      return `${c.label} ${c.season} ${c.fodderSuitability} ${c.notes}`.toLowerCase().includes(q);
    });
  }, [query, cropFilter]);

  const filteredStates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(STATE_PROFILES).filter((s) => {
      if (stateFilter !== 'ALL' && s.name !== stateFilter) return false;
      if (!q) return true;
      return `${s.name} ${s.schemeName} ${s.fpoDensity}`.toLowerCase().includes(q);
    });
  }, [query, stateFilter]);

  const filteredPathways = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PATHWAY_TEMPLATES.filter((p) => {
      if (cropFilter !== 'ALL' && !p.compatibleCrops.includes(cropFilter as CropType)) {
        return false;
      }
      if (!q) return true;
      return `${p.name} ${p.methodType} ${p.description} ${p.machineryRequirement}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, cropFilter]);

  function handleAddPlan(e: React.FormEvent) {
    e.preventDefault();
    const record: CustomPlanRecord = {
      id: `plan_${Date.now()}`,
      farmerName: newFarmer.trim() || 'Farm Record',
      state: newState,
      crop: newCrop,
      acres: Math.max(0.5, Number(newAcres) || 1),
      pathway: newPathway,
      status: newStatus,
      netReturnInr: Number(newNetReturn) || 0,
      co2SavedKg: Math.max(0, Number(newCo2) || 0),
      savedAt: new Date().toISOString(),
      notes: newNotes.trim(),
    };
    setCustomPlans((prev) => [record, ...prev]);
    setNewFarmer('');
    setNewNotes('');
    setShowAddPlan(false);
  }

  function handleCycleStatus(planId: string) {
    const order: PlanStatus[] = ['Planned', 'Active', 'Completed'];
    setCustomPlans((prev) =>
      prev.map((p) => {
        if (p.id !== planId) return p;
        const next = order[(order.indexOf(p.status) + 1) % order.length];
        return { ...p, status: next };
      })
    );
  }

  function handleDeleteCustomPlan(planId: string) {
    setCustomPlans((prev) => prev.filter((p) => p.id !== planId));
  }

  function handleExportCurrentView() {
    if (subTab === 'analyses') {
      downloadCsv(
        'cropcycle_saved_analyses.csv',
        ['Run ID', 'Date', 'Farmer', 'State', 'Crop', 'Acres', 'Residue (t)', 'Top Pathway', 'Net Return (INR)', 'CO2 Avoided (kg)', 'Status'],
        filteredAnalyses.map((r) => {
          const top = r.pathways.find((p) => p.id === r.topPathwayId);
          return [
            r.runId,
            new Date(r.timestamp).toLocaleDateString('en-IN'),
            r.input.farmerName || 'Unnamed',
            r.input.state,
            r.input.crop,
            r.input.landAreaAcres,
            r.residueAssessment.estimatedTonnes,
            top?.name || '',
            top?.netReturnInr ?? 0,
            top?.co2AvoidedKg ?? 0,
            r.decision?.status ?? 'pending',
          ];
        })
      );
      return;
    }

    if (subTab === 'plans') {
      downloadCsv(
        'cropcycle_residue_plans.csv',
        ['Source', 'Date', 'Farmer', 'State', 'Crop', 'Acres', 'Pathway', 'Status', 'Net Return (INR)', 'CO2 Saved (kg)', 'Notes'],
        combinedPlans.map((p) => [
          p.source,
          new Date(p.savedAt).toLocaleDateString('en-IN'),
          p.farmerName,
          p.state,
          p.crop,
          p.acres,
          p.pathway,
          p.status,
          p.netReturnInr,
          p.co2SavedKg,
          p.notes,
        ])
      );
      return;
    }

    downloadCsv(
      'cropcycle_state_subsidy_reference.csv',
      ['State', 'Scheme Name', 'CRM Subsidy (%)', 'Per-Acre Incentive (INR)', 'Biomass Rate (INR/t)', 'FPO Density', 'Burning Penalty (INR/ac)'],
      filteredStates.map((s) => [
        s.name,
        s.schemeName,
        s.crmSubsidyPct,
        s.perAcreIncentiveInr,
        s.biomassPricePerTonneInr,
        s.fpoDensity,
        s.burningPenaltyPerAcreInr,
      ])
    );
  }

  function resetFilters() {
    setQuery('');
    setStateFilter('ALL');
    setCropFilter('ALL');
    setStatusFilter('ALL');
  }

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122017] flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2BA665] to-[#136038] text-white shadow-sm">
              <Database className="h-4.5 w-4.5" />
            </span>
            <span>Local Database</span>
          </h1>
          <p className="text-sm text-[#56685C] mt-1">
            Saved farm analyses, residue management plans, and regional crop &amp; subsidy reference tables — stored locally in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {subTab === 'plans' && (
            <button
              type="button"
              onClick={() => setShowAddPlan(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Plan</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCurrentView}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#15623B] bg-white hover:bg-[#EEF6F0] border border-[#C6DAC9] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Saved Analyses', value: history.length, sub: 'In localStorage' },
          { label: 'Residue Plans', value: combinedPlans.length, sub: `${customPlans.length} custom logged` },
          { label: 'Crop Profiles', value: Object.keys(CROP_PROFILES).length, sub: 'RGR & loss models' },
          { label: 'State Schemes', value: Object.keys(STATE_PROFILES).length, sub: 'CRM subsidy rates' },
        ].map((kpi) => (
          <div key={kpi.label} className="surface-card rounded-xl px-4 py-3.5">
            <div className="text-[11px] font-semibold text-[#5A6D60] uppercase tracking-wider">
              {kpi.label}
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-[#122017] tabular-nums">
              {kpi.value}
            </div>
            <div className="text-[11px] text-[#6E8074] mt-0.5">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Sub-Tabs + Search/Filter Toolbar */}
      <div className="surface-card rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E3ECE4] pb-3">
          {(
            [
              { id: 'analyses', label: `Saved Analyses (${history.length})` },
              { id: 'plans', label: `Past Plans (${combinedPlans.length})` },
              { id: 'reference', label: 'Crop & Subsidy Reference' },
            ] as Array<{ id: DbSubTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubTab(t.id);
                setStatusFilter('ALL');
              }}
              className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-[#15623B] text-white shadow-xs'
                  : 'bg-[#F0F5F0] text-[#3B5142] hover:bg-[#E1ECE2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#738679]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search farmer, crop, state, pathway, or scheme…"
              className="w-full h-9 pl-9 pr-3 text-xs rounded-lg bg-[#F7FAF7] border border-[#D4DFD3] focus:outline-none focus:ring-2 focus:ring-[#3BC47B]/40 focus:border-[#3BC47B]"
            />
          </div>

          <select
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-lg bg-[#F7FAF7] border border-[#D4DFD3] text-[#1A2F22] focus:outline-none focus:ring-2 focus:ring-[#3BC47B]/40"
          >
            <option value="ALL">All States</option>
            {STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            aria-label="Filter by crop"
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-lg bg-[#F7FAF7] border border-[#D4DFD3] text-[#1A2F22] focus:outline-none focus:ring-2 focus:ring-[#3BC47B]/40"
          >
            <option value="ALL">All Crops</option>
            {CROPS.map((c) => (
              <option key={c} value={c}>{CROP_PROFILES[c].label}</option>
            ))}
          </select>

          {subTab !== 'reference' && (
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 text-xs font-medium rounded-lg bg-[#F7FAF7] border border-[#D4DFD3] text-[#1A2F22] focus:outline-none focus:ring-2 focus:ring-[#3BC47B]/40"
            >
              <option value="ALL">All Statuses</option>
              {subTab === 'analyses' ? (
                <>
                  <option value="approved">Approved</option>
                  <option value="revision_requested">Revision</option>
                  <option value="pending">Pending Review</option>
                </>
              ) : (
                <>
                  <option value="Planned">Planned</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                </>
              )}
            </select>
          )}

          {(query || stateFilter !== 'ALL' || cropFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 px-3 text-xs font-semibold text-[#5A6D60] hover:text-[#122017] bg-[#F0F5F0] rounded-lg cursor-pointer whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>

        {/* Sub-Tab 1: Saved Farm Analyses */}
        {subTab === 'analyses' && (
          <div className="overflow-x-auto rounded-xl border border-[#DCE6DC]">
            {filteredAnalyses.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-3">
                <Database className="h-9 w-9 text-[#9DB3A3] mx-auto" />
                <div className="text-sm font-semibold text-[#1E3325]">
                  {history.length === 0
                    ? 'No saved farm analyses yet'
                    : 'No matching analyses found'}
                </div>
                <p className="text-xs text-[#607366] max-w-md mx-auto">
                  {history.length === 0
                    ? 'Run an 8-agent assessment from the Dashboard and it will automatically be saved to your browser database.'
                    : 'Try clearing or adjusting your search and filters.'}
                </p>
                {history.length === 0 && (
                  <button
                    type="button"
                    onClick={onStartNew}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] rounded-lg cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Run First Assessment</span>
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F2F7F2] text-[#455A4C] border-b border-[#DCE6DC]">
                    <th className="py-2.5 px-3.5 font-semibold">Date</th>
                    <th className="py-2.5 px-3.5 font-semibold">Farmer</th>
                    <th className="py-2.5 px-3.5 font-semibold">State / Crop</th>
                    <th className="py-2.5 px-3.5 font-semibold">Acres</th>
                    <th className="py-2.5 px-3.5 font-semibold">Recommended Plan</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">Net Return</th>
                    <th className="py-2.5 px-3.5 font-semibold">Status</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EFE8]">
                  {filteredAnalyses.map((run) => {
                    const top = run.pathways.find((p) => p.id === run.topPathwayId);
                    const status = run.decision?.status ?? 'pending';
                    return (
                      <tr key={run.runId} className="hover:bg-[#F8FBF8] transition-colors">
                        <td className="py-2.5 px-3.5 font-mono text-[11px] text-[#586B5E] whitespace-nowrap">
                          {new Date(run.timestamp).toLocaleDateString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3.5 font-semibold text-[#122017] whitespace-nowrap">
                          {run.input.farmerName || 'Unnamed Farm'}
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <div className="font-medium text-[#1D3224]">{run.input.state}</div>
                          <div className="text-[11px] text-[#66796C] capitalize">{run.input.crop}</div>
                        </td>
                        <td className="py-2.5 px-3.5 tabular-nums font-medium">
                          {run.input.landAreaAcres}
                        </td>
                        <td className="py-2.5 px-3.5 max-w-[200px] truncate text-[#274030]">
                          {top?.name || '—'}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums text-[#15623B] whitespace-nowrap">
                          {formatInr(top?.netReturnInr ?? 0)}
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                              status === 'approved'
                                ? 'bg-[#E5F6EC] text-[#14653B]'
                                : status === 'revision_requested'
                                  ? 'bg-[#FEF4DB] text-[#8A5409]'
                                  : 'bg-[#EEF2EE] text-[#4B5F51]'
                            }`}
                          >
                            {status === 'approved' && <CheckCircle2 className="h-3 w-3" />}
                            {status === 'approved'
                              ? 'Approved'
                              : status === 'revision_requested'
                                ? 'Revision'
                                : 'Pending'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onLoadRun(run)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#15623B] bg-[#E8F4EC] hover:bg-[#D7ECDE] rounded-md cursor-pointer"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Open</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteRun(run.runId)}
                              aria-label="Delete saved analysis"
                              className="p-1 text-[#7D8F83] hover:text-[#B91C1C] rounded-md cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Sub-Tab 2: Past Residue Plans Log */}
        {subTab === 'plans' && (
          <div className="overflow-x-auto rounded-xl border border-[#DCE6DC]">
            {combinedPlans.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-sm font-semibold text-[#1E3325]">No residue plans recorded</div>
                <p className="text-xs text-[#607366]">
                  Click <strong>Add Plan</strong> to record a custom farm plan or run a new analysis.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F2F7F2] text-[#455A4C] border-b border-[#DCE6DC]">
                    <th className="py-2.5 px-3.5 font-semibold">Date</th>
                    <th className="py-2.5 px-3.5 font-semibold">Farmer</th>
                    <th className="py-2.5 px-3.5 font-semibold">State / Crop</th>
                    <th className="py-2.5 px-3.5 font-semibold">Pathway</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">Net ₹</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">CO₂e Saved</th>
                    <th className="py-2.5 px-3.5 font-semibold">Status</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EFE8]">
                  {combinedPlans.map((plan) => (
                    <tr key={plan.id} className="hover:bg-[#F8FBF8] transition-colors">
                      <td className="py-2.5 px-3.5 font-mono text-[11px] text-[#586B5E] whitespace-nowrap">
                        {new Date(plan.savedAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="font-semibold text-[#122017]">{plan.farmerName}</div>
                        <div className="text-[10.5px] text-[#6B7E71] uppercase font-mono">
                          {plan.source === 'custom' ? 'Manual Log' : 'From Run'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <div>{plan.state}</div>
                        <div className="text-[11px] text-[#66796C] capitalize">
                          {plan.crop} · {plan.acres} ac
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 max-w-[200px] truncate">{plan.pathway}</td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-[#15623B] whitespace-nowrap">
                        {formatInr(plan.netReturnInr)}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-[#325140] whitespace-nowrap">
                        {(plan.co2SavedKg / 1000).toFixed(1)} t
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={plan.source !== 'custom'}
                          onClick={() => plan.source === 'custom' && handleCycleStatus(plan.id)}
                          title={plan.source === 'custom' ? 'Click to update status' : 'Synced from run'}
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            plan.status === 'Completed'
                              ? 'bg-[#E5F6EC] text-[#14653B]'
                              : plan.status === 'Active'
                                ? 'bg-[#E2F3FC] text-[#0E5278]'
                                : 'bg-[#FEF4DB] text-[#8A5409]'
                          } ${plan.source === 'custom' ? 'cursor-pointer hover:brightness-95' : ''}`}
                        >
                          {plan.status}
                        </button>
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        {plan.source === 'custom' ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomPlan(plan.id)}
                            aria-label="Delete custom plan"
                            className="p-1 text-[#7D8F83] hover:text-[#B91C1C] rounded-md cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          plan.runRef && (
                            <button
                              type="button"
                              onClick={() => onLoadRun(plan.runRef!)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#15623B] bg-[#E8F4EC] hover:bg-[#D7ECDE] rounded-md cursor-pointer"
                            >
                              <span>View</span>
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Sub-Tab 3: Regional Crop & Subsidy Reference Records */}
        {subTab === 'reference' && (
          <div className="space-y-6">
            {/* State Subsidy Reference Table */}
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#122017]">
                Regional CRM Subsidies &amp; Biomass Market Rates
              </h2>
              <div className="overflow-x-auto rounded-xl border border-[#DCE6DC]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F2F7F2] text-[#455A4C] border-b border-[#DCE6DC]">
                      <th className="py-2.5 px-3.5 font-semibold">State</th>
                      <th className="py-2.5 px-3.5 font-semibold">Scheme Name</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">CRM Subsidy</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Zero-Burn Incentive</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Biomass Rate</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Burn Penalty</th>
                      <th className="py-2.5 px-3.5 font-semibold">FPO Density</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EFE8]">
                    {filteredStates.map((s) => (
                      <tr key={s.name} className="hover:bg-[#F8FBF8]">
                        <td className="py-2.5 px-3.5 font-bold text-[#122017] whitespace-nowrap">{s.name}</td>
                        <td className="py-2.5 px-3.5 text-[#384D3F]">{s.schemeName}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-[#15623B]">{s.crmSubsidyPct}%</td>
                        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">₹{s.perAcreIncentiveInr.toLocaleString('en-IN')}/ac</td>
                        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">₹{s.biomassPricePerTonneInr.toLocaleString('en-IN')}/t</td>
                        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#B45309]">₹{s.burningPenaltyPerAcreInr.toLocaleString('en-IN')}/ac</td>
                        <td className="py-2.5 px-3.5">
                          <span className="px-2 py-0.5 rounded-full bg-[#EBF4ED] text-[#1D5435] font-medium text-[10.5px]">
                            {s.fpoDensity}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Crop Residue Reference Table */}
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#122017]">
                Crop Residue Profiles (RGR &amp; Burning Emissions)
              </h2>
              <div className="overflow-x-auto rounded-xl border border-[#DCE6DC]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F2F7F2] text-[#455A4C] border-b border-[#DCE6DC]">
                      <th className="py-2.5 px-3.5 font-semibold">Crop</th>
                      <th className="py-2.5 px-3.5 font-semibold">Season</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">RGR</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Avg t/acre</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Moisture</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Burn CO₂ (kg/t)</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">PM2.5 (kg/t)</th>
                      <th className="py-2.5 px-3.5 font-semibold">Fodder Fit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EFE8]">
                    {filteredCrops.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F8FBF8]">
                        <td className="py-2.5 px-3.5 font-bold text-[#122017] whitespace-nowrap">{c.label}</td>
                        <td className="py-2.5 px-3.5 text-[#495E50] whitespace-nowrap">{c.season}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono">{c.residueToGrainRatio}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono">{c.typicalResidueTonnesPerAcre}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono">{c.moisturePct}%</td>
                        <td className="py-2.5 px-3.5 text-right font-mono">{c.burningCo2KgPerTonne.toLocaleString('en-IN')}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-[#B91C1C]">{c.burningPm25KgPerTonne}</td>
                        <td className="py-2.5 px-3.5 capitalize">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                              c.fodderSuitability === 'high'
                                ? 'bg-[#E5F6EC] text-[#14653B]'
                                : c.fodderSuitability === 'medium'
                                  ? 'bg-[#FEF4DB] text-[#8A5409]'
                                  : 'bg-[#F3F4F6] text-[#4B5563]'
                            }`}
                          >
                            {c.fodderSuitability}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Utilization Pathways Benchmarks */}
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#122017]">
                Circular Utilization Pathways
              </h2>
              <div className="overflow-x-auto rounded-xl border border-[#DCE6DC]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F2F7F2] text-[#455A4C] border-b border-[#DCE6DC]">
                      <th className="py-2.5 px-3.5 font-semibold">Pathway</th>
                      <th className="py-2.5 px-3.5 font-semibold">Type</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Base Cost/ac</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Turnaround</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Diversion</th>
                      <th className="py-2.5 px-3.5 font-semibold">Machinery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EFE8]">
                    {filteredPathways.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F8FBF8]">
                        <td className="py-2.5 px-3.5 font-bold text-[#122017]">{p.name}</td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full bg-[#EDF5EE] text-[#1D5435] font-semibold text-[10.5px]">
                            {p.methodType}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">
                          ₹{p.baseCostPerAcreInr.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono">{p.turnaroundDays} days</td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-[#15623B]">
                          {Math.round(p.diversionEfficiency * 100)}%
                        </td>
                        <td className="py-2.5 px-3.5 text-[#495E50]">{p.machineryRequirement}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Plan Modal */}
      {showAddPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#CFDCD0] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E3ECE4]">
              <h3 className="font-display text-base font-bold text-[#122017]">
                Add Residue Plan Record
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPlan(false)}
                aria-label="Close modal"
                className="p-1 text-[#637669] hover:text-[#122017] rounded-md cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleAddPlan} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#2E4235] mb-1">Farmer / Plot Name</label>
                <input
                  type="text"
                  required
                  value={newFarmer}
                  onChange={(e) => setNewFarmer(e.target.value)}
                  placeholder="e.g., Harjeet Singh — Plot B"
                  className="w-full h-9 px-3 rounded-lg border border-[#CFDCD0] focus:outline-none focus:ring-2 focus:ring-[#3BC47B]/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#2E4235] mb-1">State</label>
                  <select
                    value={newState}
                    onChange={(e) => setNewState(e.target.value as IndianState)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CFDCD0]"
                  >
                    {STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#2E4235] mb-1">Crop</label>
                  <select
                    value={newCrop}
                    onChange={(e) => setNewCrop(e.target.value as CropType)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CFDCD0]"
                  >
                    {CROPS.map((c) => (
                      <option key={c} value={c}>{CROP_PROFILES[c].label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#2E4235] mb-1">Pathway</label>
                <select
                  value={newPathway}
                  onChange={(e) => setNewPathway(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CFDCD0]"
                >
                  {PATHWAY_TEMPLATES.map((p) => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#2E4235] mb-1">Acres</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={newAcres}
                    onChange={(e) => setNewAcres(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CFDCD0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#2E4235] mb-1">Net Return ₹</label>
                  <input
                    type="number"
                    value={newNetReturn}
                    onChange={(e) => setNewNetReturn(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CFDCD0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#2E4235] mb-1">CO₂e (kg)</label>
                  <input
                    type="number"
                    min="0"
                    value={newCo2}
                    onChange={(e) => setNewCo2(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CFDCD0]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#2E4235] mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as PlanStatus)}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CFDCD0]"
                >
                  <option value="Planned">Planned</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#2E4235] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Optional buyer, CHC contact, or timing notes…"
                  className="w-full p-2.5 rounded-lg border border-[#CFDCD0] focus:outline-none focus:ring-2 focus:ring-[#3BC47B]/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPlan(false)}
                  className="h-9 px-3.5 rounded-lg font-semibold text-[#4B5F51] bg-[#F0F5F0] hover:bg-[#E1ECE2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] cursor-pointer"
                >
                  Save to Database
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
