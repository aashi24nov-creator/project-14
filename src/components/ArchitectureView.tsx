import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { NavTab } from './Sidebar.tsx';

interface ArchitectureViewProps {
  onNavigate: (tab: NavTab) => void;
}

const CAPSTONE_ITEMS: Array<{
  title: string;
  spec: string;
  targetTab: NavTab;
  label: string;
}> = [
  { title: 'Gemini LLM', spec: 'gemini-helium · EN + HI', targetTab: 'analysis', label: 'Dashboard' },
  { title: '8 AI Agents', spec: 'Orchestrator → Guardrail', targetTab: 'analysis', label: 'Pipeline' },
  { title: 'Tool Calling', spec: 'RGR, ROI, CO₂e & PM2.5', targetTab: 'analysis', label: 'Charts' },
  { title: 'RAG Retrieval', spec: '7 ICAR / MNRE docs', targetTab: 'knowledge', label: 'KB Tester' },
  { title: 'Session Memory', spec: 'History & compare runs', targetTab: 'history', label: 'History' },
  { title: 'Human Oversight', spec: 'Farmer approval gate', targetTab: 'analysis', label: 'Sign-Off' },
  { title: '6 Test Scenarios', spec: 'Automated assertions', targetTab: 'tests', label: 'Run Tests' },
  { title: 'Advisor Q&A', spec: 'Grounded follow-up chat', targetTab: 'chat', label: 'Chat' },
];

export function ArchitectureView({ onNavigate }: ArchitectureViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#122017]">
          8-Agent Architecture
        </h1>
        <span className="font-mono text-xs text-[#5B6B60]">
          Topic 14 · Multi-Agent Workflow
        </span>
      </div>

      {/* High-contrast SVG Diagram */}
      <div className="surface-dark rounded-2xl p-6 overflow-x-auto">
        <svg
          viewBox="0 0 980 300"
          className="w-full min-w-[780px] h-auto"
          role="img"
          aria-label="CropCycle AI eight-agent architecture diagram"
        >
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#5ED191" />
            </marker>
          </defs>

          {/* Row 1: Agents 01 - 04 */}
          {[
            { x: 24, n: '01', t: 'Supervisor', s: 'Validate & dispatch', c: '#1E4631' },
            { x: 266, n: '02', t: 'Residue Agent', s: 'RGR · moisture · mass', c: '#163324' },
            { x: 508, n: '03', t: 'RAG Retrieval', s: 'TF-IDF · 7 KB docs', c: '#163324' },
            { x: 750, n: '04', t: 'Utilisation', s: 'Filter & rank options', c: '#163324' },
          ].map((node, idx) => (
            <g key={node.n}>
              <rect x={node.x} y="34" width="204" height="84" rx="12" fill={node.c} stroke="#366B4E" strokeWidth="1.2" />
              <text x={node.x + 20} y="62" fill="#6AE09F" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                AGENT {node.n}
              </text>
              <text x={node.x + 20} y="84" fill="#FFFFFF" fontSize="15" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                {node.t}
              </text>
              <text x={node.x + 20} y="103" fill="#A9C4B3" fontSize="11.5" fontFamily="DM Sans, sans-serif">
                {node.s}
              </text>
              {idx < 3 && (
                <line x1={node.x + 204} y1="76" x2={node.x + 238} y2="76" stroke="#5ED191" strokeWidth="1.6" markerEnd="url(#arr)" />
              )}
            </g>
          ))}

          {/* Turn down */}
          <path d="M 852 118 L 852 162 L 852 174" fill="none" stroke="#5ED191" strokeWidth="1.6" markerEnd="url(#arr)" />

          {/* Row 2: Agents 08 <- 07 <- 06 <- 05 */}
          {[
            { x: 750, n: '05', t: 'Cost & Subsidy', s: 'Net ₹ · ROI · scheme', c: '#163324', border: '#366B4E', labelColor: '#E4B865' },
            { x: 508, n: '06', t: 'Climate Impact', s: 'CO₂e · PM2.5 · trees', c: '#163324', border: '#366B4E', labelColor: '#6AE09F' },
            { x: 266, n: '07', t: 'Gemini Advisory', s: 'Verdict · EN + HI plan', c: '#23533A', border: '#6AE09F', labelColor: '#A9F0C8' },
            { x: 24, n: '08', t: 'Validator Gate', s: '6 checks + sign-off', c: '#2E2514', border: '#C48B28', labelColor: '#F3C776' },
          ].map((node, idx) => (
            <g key={node.n}>
              <rect x={node.x} y="178" width="204" height="84" rx="12" fill={node.c} stroke={node.border} strokeWidth="1.3" />
              <text x={node.x + 20} y="206" fill={node.labelColor} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                AGENT {node.n}
              </text>
              <text x={node.x + 20} y="228" fill="#FFFFFF" fontSize="15" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                {node.t}
              </text>
              <text x={node.x + 20} y="247" fill="#C2D6C8" fontSize="11.5" fontFamily="DM Sans, sans-serif">
                {node.s}
              </text>
              {idx < 3 && (
                <line x1={node.x} y1="220" x2={node.x - 34} y2="220" stroke="#5ED191" strokeWidth="1.6" markerEnd="url(#arr)" />
              )}
            </g>
          ))}
        </svg>
      </div>

      {/* Clean Visual Compliance Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {CAPSTONE_ITEMS.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onNavigate(item.targetTab)}
            className="surface-card rounded-xl p-4 text-left hover:border-[#8BB59B] transition-colors flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#122017]">
                  {item.title}
                </div>
                <div className="text-xs text-[#5B6B60] mt-0.5 font-mono">
                  {item.spec}
                </div>
              </div>
              <CheckCircle2 className="h-4 w-4 text-[#15623B] shrink-0 mt-0.5" />
            </div>
            <div className="inline-flex items-center gap-1 text-xs font-medium text-[#15623B]">
              <span>{item.label}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
