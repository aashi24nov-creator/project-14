import React, { useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Trash2,
  GitCompare,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import type { AnalysisResult } from '../shared/types.ts';
import { formatInr, formatShortDate } from './FormatUtils.ts';

interface HistoryViewProps {
  history: AnalysisResult[];
  activeRunId: string | null;
  onLoadRun: (run: AnalysisResult) => void;
  onDeleteRun: (runId: string) => void;
  onClearAll: () => void;
  onStartNew: () => void;
}

export function HistoryView({
  history,
  activeRunId,
  onLoadRun,
  onDeleteRun,
  onClearAll,
  onStartNew,
}: HistoryViewProps) {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  function toggleCompare(runId: string) {
    setCompareIds((prev) => {
      if (prev.includes(runId)) return prev.filter((id) => id !== runId);
      if (prev.length >= 2) return [prev[1], runId];
      return [...prev, runId];
    });
  }

  function exportCsv() {
    const header = [
      'Run ID',
      'Date',
      'Farmer',
      'State',
      'Crop',
      'Acres',
      'Residue (t)',
      'Budget (INR)',
      'Top Pathway',
      'Net Cost (INR)',
      'Net Return (INR)',
      'CO2e Avoided (kg)',
      'Approval Status',
    ];
    const rows = history.map((run) => {
      const top = run.pathways.find((p) => p.id === run.topPathwayId) ?? run.pathways[0];
      return [
        run.runId,
        run.timestamp,
        run.input.farmerName || 'Unnamed',
        run.input.state,
        run.input.crop,
        run.input.landAreaAcres,
        run.residueAssessment.estimatedTonnes,
        run.input.budgetInr,
        top?.name ?? '',
        top?.netCostInr ?? 0,
        top?.netReturnInr ?? 0,
        top?.co2AvoidedKg ?? 0,
        run.decision?.status ?? 'pending_review',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cropcycle-session-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const comparedRuns = compareIds
    .map((id) => history.find((r) => r.runId === id))
    .filter((r): r is AnalysisResult => Boolean(r));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122017]">
            Session History
          </h1>
          <p className="mt-1 text-xs text-[#5B6B60] font-mono">
            Saved runs, approvals & side-by-side comparison
          </p>
        </div>
        {history.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-[#18221B] bg-white border border-[#D4DAD0] hover:bg-[#F3F5F1] rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-[#991B1B] bg-white border border-[#E2E6DF] hover:bg-[#FEF2F2] rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white border border-[#E2E6DF] rounded-lg p-10 text-center space-y-3">
          <div className="text-base font-semibold text-[#18221B]">
            No analyses recorded yet
          </div>
          <p className="text-sm text-[#526056] max-w-md mx-auto leading-relaxed">
            Run a farm assessment in New Analysis to populate session memory, compare runs, and capture farmer approval decisions.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium text-white bg-[#1F6B45] hover:bg-[#185637] rounded-md transition-colors"
            >
              <span>Run First Analysis</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Side-by-side comparison */}
          {comparedRuns.length === 2 && (
            <section className="bg-white border border-[#E2E6DF] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#ECEFE9] flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#18221B]">
                  <GitCompare className="h-4 w-4 text-[#1F6B45]" />
                  <span>Side-by-Side Run Comparison</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs font-medium text-[#526056] hover:text-[#18221B]"
                >
                  Clear comparison
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-[#F6F7F4] text-xs text-[#526056] border-b border-[#ECEFE9]">
                    <tr>
                      <th className="py-2.5 px-5 font-medium">Metric</th>
                      {comparedRuns.map((run) => (
                        <th key={run.runId} className="py-2.5 px-5 font-medium text-[#18221B]">
                          {run.input.farmerName || `${run.input.state} Farm`} · {run.residueAssessment.cropLabel}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFE9] text-xs">
                    {[
                      {
                        label: 'Location & Acres',
                        get: (r: AnalysisResult) => `${r.input.state} · ${r.input.landAreaAcres} ac`,
                      },
                      {
                        label: 'Residue Estimated',
                        get: (r: AnalysisResult) => `${r.residueAssessment.estimatedTonnes} tonnes`,
                      },
                      {
                        label: 'Top Pathway',
                        get: (r: AnalysisResult) =>
                          r.pathways.find((p) => p.id === r.topPathwayId)?.name ?? '—',
                      },
                      {
                        label: 'Net Cost (After Subsidy)',
                        get: (r: AnalysisResult) =>
                          formatInr(
                            r.pathways.find((p) => p.id === r.topPathwayId)?.netCostInr ?? 0
                          ),
                      },
                      {
                        label: 'Projected Net Return',
                        get: (r: AnalysisResult) =>
                          formatInr(
                            r.pathways.find((p) => p.id === r.topPathwayId)?.netReturnInr ?? 0
                          ),
                      },
                      {
                        label: 'CO₂e Avoided',
                        get: (r: AnalysisResult) =>
                          `${(
                            r.pathways.find((p) => p.id === r.topPathwayId)?.co2AvoidedKg ?? 0
                          ).toLocaleString('en-IN')} kg`,
                      },
                      {
                        label: 'Human Sign-Off',
                        get: (r: AnalysisResult) =>
                          r.decision
                            ? r.decision.status === 'approved'
                              ? `Approved (${r.decision.selectedPathwayName})`
                              : 'Revision Requested'
                            : 'Pending Review',
                      },
                    ].map((row) => (
                      <tr key={row.label}>
                        <td className="py-2.5 px-5 text-[#526056] font-medium">{row.label}</td>
                        {comparedRuns.map((run) => (
                          <td
                            key={run.runId}
                            className="py-2.5 px-5 font-mono tabular-nums text-[#18221B]"
                          >
                            {row.get(run)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* History table */}
          <div className="bg-white border border-[#E2E6DF] rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-[#ECEFE9] text-xs text-[#647268]">
              Select any 2 runs to compare side by side.
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F6F7F4] text-xs text-[#526056] border-b border-[#ECEFE9]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium w-10">Cmp</th>
                    <th className="py-2.5 px-4 font-medium">Farm & Date</th>
                    <th className="py-2.5 px-4 font-medium">Top Pathway</th>
                    <th className="py-2.5 px-4 font-medium text-right">Residue</th>
                    <th className="py-2.5 px-4 font-medium text-right">Net Return</th>
                    <th className="py-2.5 px-4 font-medium">Review</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFE9] text-sm">
                  {history.map((run) => {
                    const top =
                      run.pathways.find((p) => p.id === run.topPathwayId) ?? run.pathways[0];
                    const isActive = run.runId === activeRunId;
                    const isCompared = compareIds.includes(run.runId);
                    return (
                      <tr
                        key={run.runId}
                        className={`hover:bg-[#F9FAF8] transition-colors ${
                          isActive ? 'bg-[#F2F7F4]' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={isCompared}
                            onChange={() => toggleCompare(run.runId)}
                            aria-label={`Select ${run.input.farmerName || run.input.crop} for comparison`}
                            className="h-4 w-4 accent-[#1F6B45] rounded border-[#CBD2C8]"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#18221B]">
                            {run.input.farmerName || `${run.input.state} Plot`}
                          </div>
                          <div className="text-xs text-[#647268] mt-0.5">
                            {run.residueAssessment.cropLabel} · {run.input.landAreaAcres} ac ·{' '}
                            {formatShortDate(run.timestamp)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#37443B] max-w-[210px]">
                          {top?.name ?? '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#18221B] whitespace-nowrap">
                          {run.residueAssessment.estimatedTonnes} t
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium text-[#18221B] whitespace-nowrap">
                          {formatInr(top?.netReturnInr ?? 0)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs">
                          {run.decision?.status === 'approved' ? (
                            <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approved
                            </span>
                          ) : run.decision?.status === 'revision_requested' ? (
                            <span className="inline-flex items-center gap-1 text-[#B45309] font-medium">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Revision
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#647268]">
                              <Clock className="h-3.5 w-3.5" />
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onLoadRun(run)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1F6B45] hover:text-[#185637]"
                            >
                              <span>Open</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteRun(run.runId)}
                              className="text-[#6A786E] hover:text-[#B91C1C]"
                              aria-label="Delete run"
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
            </div>
          </div>
        </>
      )}
    </div>
  );
}
