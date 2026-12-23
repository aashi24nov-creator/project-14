import React, { useState } from 'react';
import { CheckCircle2, Play, XCircle, Loader2, AlertCircle } from 'lucide-react';
import type { TestScenarioResult } from '../shared/types.ts';
import { formatInr, formatShortDate } from './FormatUtils.ts';

interface TestRunResponse {
  executedAt: string;
  total: number;
  passed: number;
  failed: number;
  results: TestScenarioResult[];
}

export function TestScenariosView() {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<TestRunResponse | null>(null);

  async function handleRunTests() {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/tests/run', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to run capstone tests.');
      setReport(data as TestRunResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to execute tests.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122017]">
            Test Scenarios
          </h1>
          <p className="mt-1 text-xs text-[#5B6B60] font-mono">
            6 automated guardrail & accuracy checks
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRunTests()}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] disabled:opacity-50 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Running Suite</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              <span>Run All 6 Tests</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!report && !running && (
        <div className="surface-card rounded-2xl p-10 text-center space-y-4">
          <div className="text-base font-semibold text-[#122017]">
            Run 6 automated test cases
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-[#5B6B60] font-mono">
            <span>Wheat</span>
            <span>Urgent Paddy</span>
            <span>Low Budget</span>
            <span>Cotton Biochar</span>
            <span>Sanity Flag</span>
            <span>Zero-Area Block</span>
          </div>
          <button
            type="button"
            onClick={() => void handleRunTests()}
            className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] rounded-lg transition-colors cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>Run Tests</span>
          </button>
        </div>
      )}

      {running && (
        <div className="bg-white border border-[#E2E6DF] rounded-lg p-6 space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-2">
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-[#E6EAE3] rounded w-1/3" />
                <div className="h-3 bg-[#EFF2EC] rounded w-2/3" />
              </div>
              <div className="h-6 bg-[#E6EAE3] rounded w-16" />
            </div>
          ))}
        </div>
      )}

      {report && !running && (
        <>
          {/* Summary strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E6DF] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#ECEFE9]">
            <div className="p-5">
              <div className="text-xs text-[#647268]">Total Scenarios</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#18221B]">
                {report.total}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-[#647268]">Passed</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
                {report.passed}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-[#647268]">Failed</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#18221B]">
                {report.failed}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-[#647268]">Executed At</div>
              <div className="mt-2 font-mono text-xs tabular-nums text-[#37443B]">
                {formatShortDate(report.executedAt)}
              </div>
            </div>
          </div>

          {/* Scenario details */}
          <div className="bg-white border border-[#E2E6DF] rounded-lg divide-y divide-[#ECEFE9]">
            {report.results.map((scenario) => (
              <div key={scenario.id} className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {scenario.passed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>PASS</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C]">
                          <XCircle className="h-4 w-4" />
                          <span>FAIL</span>
                        </span>
                      )}
                      <span className="text-[#CBD2C8]" aria-hidden="true">·</span>
                      <span className="font-mono text-xs tabular-nums text-[#647268]">
                        {scenario.durationMs} ms
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-[#18221B]">
                      {scenario.name}
                    </h2>
                    <p className="text-sm text-[#526056]">
                      {scenario.description}
                    </p>
                  </div>
                  <div className="text-left sm:text-right text-xs text-[#526056] space-y-0.5 shrink-0">
                    <div>
                      Residue:{' '}
                      <span className="font-mono tabular-nums font-medium text-[#18221B]">
                        {scenario.residueTonnes} t
                      </span>
                    </div>
                    <div>
                      Est. Return:{' '}
                      <span className="font-mono tabular-nums font-medium text-[#18221B]">
                        {formatInr(scenario.topNetReturnInr)}
                      </span>
                    </div>
                    <div>
                      Flags:{' '}
                      <span className="font-mono tabular-nums">
                        {scenario.warningCount} review · {scenario.failCount} fail
                      </span>
                    </div>
                  </div>
                </div>

                {/* Assertion table */}
                <div className="overflow-x-auto border border-[#ECEFE9] rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#F6F7F4] text-[#526056] border-b border-[#ECEFE9]">
                      <tr>
                        <th className="py-2 px-3.5 font-medium">Assertion</th>
                        <th className="py-2 px-3.5 font-medium">Expected</th>
                        <th className="py-2 px-3.5 font-medium">Actual</th>
                        <th className="py-2 px-3.5 font-medium text-right">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEFE9]">
                      {scenario.assertions.map((a, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3.5 text-[#18221B] font-medium">
                            {a.label}
                          </td>
                          <td className="py-2.5 px-3.5 text-[#526056]">
                            {a.expected}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-[#18221B]">
                            {a.actual}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-semibold">
                            <span
                              className={
                                a.passed ? 'text-[#15803D]' : 'text-[#B91C1C]'
                              }
                            >
                              {a.passed ? 'PASS' : 'FAIL'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
