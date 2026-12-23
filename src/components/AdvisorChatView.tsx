import React, { useEffect, useRef, useState } from 'react';
import { Send, Loader2, AlertCircle, Trash2 } from 'lucide-react';
import type { AnalysisResult, ChatMessage } from '../shared/types.ts';
import { formatInr } from './FormatUtils.ts';

interface AdvisorChatViewProps {
  activeAnalysis: AnalysisResult | null;
  messages: ChatMessage[];
  onMessagesChange: (next: ChatMessage[]) => void;
  onNavigateAnalysis: () => void;
}

const SUGGESTED_QUESTIONS = [
  'Why is this pathway better than open burning for my budget?',
  'Explain the government subsidy I can claim in my state.',
  'Give me a 2-sentence Hindi summary I can share with a farmer.',
  'How do I explain this multi-agent recommendation to my mentor?',
];

export function AdvisorChatView({
  activeAnalysis,
  messages,
  onMessagesChange,
  onNavigateAnalysis,
}: AdvisorChatViewProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextWithUser = [...messages, userMsg];
    onMessagesChange(nextWithUser);
    setDraft('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages
            .filter((m) => !m.error)
            .map((m) => ({ role: m.role, content: m.content })),
          activeAnalysis,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Advisor request failed.');
      }

      const assistantMsg: ChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: data.timestamp || new Date().toISOString(),
        sources: data.sources,
      };
      onMessagesChange([...nextWithUser, assistantMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `msg_e_${Date.now()}`,
        role: 'assistant',
        content: err instanceof Error ? err.message : 'Unable to reach advisor endpoint.',
        timestamp: new Date().toISOString(),
        error: true,
      };
      onMessagesChange([...nextWithUser, errMsg]);
    } finally {
      setSending(false);
    }
  }

  const topPathway = activeAnalysis
    ? activeAnalysis.pathways.find((p) => p.id === activeAnalysis.topPathwayId) ??
      activeAnalysis.pathways[0]
    : null;

  return (
    <div className="space-y-6 flex flex-col min-h-[calc(100vh-8rem)]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122017]">
            Advisor Chat
          </h1>
          <p className="mt-1 text-xs text-[#5B6B60] font-mono">
            Grounded in active run + RAG sources · EN / हिंदी
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => onMessagesChange([])}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-[#526056] bg-white border border-[#E2E6DF] hover:text-[#18221B] hover:bg-[#F3F5F1] rounded-md transition-colors self-start sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Active farm context bar */}
      <div className="surface-card rounded-xl px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        {activeAnalysis && topPathway ? (
          <>
            <div className="text-[#37443B]">
              <span className="font-semibold text-[#18221B]">Active context:</span>{' '}
              {activeAnalysis.input.farmerName || `${activeAnalysis.input.state} Farm`} ·{' '}
              {activeAnalysis.residueAssessment.cropLabel} ·{' '}
              <span className="font-mono tabular-nums">
                {activeAnalysis.input.landAreaAcres} ac / {activeAnalysis.residueAssessment.estimatedTonnes} t
              </span>{' '}
              · Top recommendation: <span className="font-medium">{topPathway.name}</span> ({formatInr(topPathway.netReturnInr)} est. return)
            </div>
            <button
              type="button"
              onClick={onNavigateAnalysis}
              className="text-[#1F6B45] font-medium hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Change farm input
            </button>
          </>
        ) : (
          <>
            <div className="text-[#526056]">
              No active farm analysis loaded. You can still ask general crop residue and subsidy questions, or run a farm assessment for tailored calculations.
            </div>
            <button
              type="button"
              onClick={onNavigateAnalysis}
              className="text-[#1F6B45] font-medium hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Run New Analysis
            </button>
          </>
        )}
      </div>

      {/* Conversation box */}
      <div className="flex-1 bg-white border border-[#E2E6DF] rounded-lg flex flex-col overflow-hidden">
        <div className="flex-1 p-5 space-y-5 overflow-y-auto max-h-[54vh]">
          {messages.length === 0 ? (
            <div className="py-10 text-center space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-[#18221B]">
                  Start a grounded Q&A session
                </h2>
                <p className="text-sm text-[#526056] max-w-md mx-auto">
                  Test how the advisor explains recommendations, state subsidies, turnaround constraints, or Hindi summaries.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto text-left">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="p-3.5 text-xs text-[#37443B] bg-[#F6F7F4] hover:bg-[#EEF4F0] hover:text-[#18221B] border border-[#E2E6DF] rounded-md transition-colors leading-relaxed text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#1F6B45] text-white'
                      : msg.error
                        ? 'bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]'
                        : 'bg-[#F6F7F4] border border-[#E2E6DF] text-[#18221B]'
                  }`}
                >
                  {msg.error && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>Advisor Error</span>
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#E2E6DF] text-xs text-[#526056]">
                      <div className="font-medium text-[#37443B] mb-1">
                        RAG Sources Referenced:
                      </div>
                      <ul className="space-y-0.5">
                        {msg.sources.map((src) => (
                          <li key={src.docId}>
                            {src.title} <span aria-hidden="true">·</span>{' '}
                            <span className="font-mono tabular-nums">
                              {Math.round(src.score * 100)}% match
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F6F7F4] border border-[#E2E6DF] text-xs text-[#526056]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1F6B45]" />
                <span>Retrieving KB sources and consulting Gemini...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(draft);
          }}
          className="p-4 border-t border-[#E2E6DF] bg-[#FAFBF9] flex items-center gap-3"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about subsidies, machinery, costs, or stubble burning alternatives..."
            className="flex-1 h-10 px-3.5 text-sm bg-white border border-[#D4DAD0] rounded-md text-[#18221B] placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#1F6B45]/25 focus:border-[#1F6B45]"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-white bg-[#1F6B45] hover:bg-[#185637] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
