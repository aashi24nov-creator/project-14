import React, { useEffect, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { Sidebar, type NavTab } from './components/Sidebar.tsx';
import { AnalysisView } from './components/AnalysisView.tsx';
import { AdvisorChatView } from './components/AdvisorChatView.tsx';
import { KnowledgeBaseView } from './components/KnowledgeBaseView.tsx';
import { TestScenariosView } from './components/TestScenariosView.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { ArchitectureView } from './components/ArchitectureView.tsx';
import { PythonCodeView } from './components/PythonCodeView.tsx';
import type {
  AnalysisResult,
  ChatMessage,
  FarmInput,
  HumanDecision,
} from './shared/types.ts';

const STORAGE_KEY_HISTORY = 'cropcycle_ai_history_v1';
const STORAGE_KEY_CHAT = 'cropcycle_ai_chat_v1';

const TAB_LABELS: Record<NavTab, string> = {
  analysis: 'New Analysis',
  chat: 'Advisor Chat',
  knowledge: 'Knowledge Base',
  tests: 'Test Scenarios',
  history: 'Session History',
  architecture: 'Architecture',
  python: 'Python Code',
};

function loadHistory(): AnalysisResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AnalysisResult[]) : [];
  } catch {
    return [];
  }
}

function loadChat(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CHAT);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('analysis');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [history, setHistory] = useState<AnalysisResult[]>(() => loadHistory());
  const [activeRunId, setActiveRunId] = useState<string | null>(() => {
    const loaded = loadHistory();
    return loaded[0]?.runId ?? null;
  });
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => loadChat());

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history.slice(0, 30)));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CHAT, JSON.stringify(chatMessages.slice(-40)));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [chatMessages]);

  const activeResult =
    activeRunId ? history.find((r) => r.runId === activeRunId) ?? null : null;

  async function handleRunAnalysis(input: FarmInput) {
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Analysis failed.');
      }
      const result = data as AnalysisResult;
      setHistory((prev) => [result, ...prev]);
      setActiveRunId(result.runId);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to complete analysis.'
      );
    } finally {
      setAnalyzing(false);
    }
  }

  function handleSaveDecision(runId: string, decision: HumanDecision) {
    setHistory((prev) =>
      prev.map((item) => (item.runId === runId ? { ...item, decision } : item))
    );
  }

  function handleDeleteRun(runId: string) {
    setHistory((prev) => {
      const remaining = prev.filter((item) => item.runId !== runId);
      if (activeRunId === runId) {
        setActiveRunId(remaining[0]?.runId ?? null);
      }
      return remaining;
    });
  }

  function handleClearHistory() {
    setHistory([]);
    setActiveRunId(null);
  }

  return (
    <div className="min-h-screen text-[#122017] flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        historyCount={history.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col lg:pl-60 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#EBF0EA]/80 backdrop-blur-md border-b border-[#D2DCD1] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#4B594F] hover:text-[#122017] rounded-md"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#5B6B60] hidden sm:inline whitespace-nowrap">
                CropCycle
              </span>
              <span className="text-[#B6C2B5] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#122017] whitespace-nowrap truncate">
                {TAB_LABELS[activeTab]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveRunId(null);
              setAnalysisError(null);
              setActiveTab('analysis');
            }}
            className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Assessment</span>
          </button>
        </header>

        {/* Main workspace viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'analysis' && (
            <AnalysisView
              activeResult={activeResult}
              isLoading={analyzing}
              error={analysisError}
              onRunAnalysis={handleRunAnalysis}
              onSaveDecision={handleSaveDecision}
              onOpenChat={() => setActiveTab('chat')}
            />
          )}

          {activeTab === 'chat' && (
            <AdvisorChatView
              activeAnalysis={activeResult}
              messages={chatMessages}
              onMessagesChange={setChatMessages}
              onNavigateAnalysis={() => setActiveTab('analysis')}
            />
          )}

          {activeTab === 'knowledge' && <KnowledgeBaseView />}

          {activeTab === 'tests' && <TestScenariosView />}

          {activeTab === 'history' && (
            <HistoryView
              history={history}
              activeRunId={activeRunId}
              onLoadRun={(run) => {
                setActiveRunId(run.runId);
                setActiveTab('analysis');
              }}
              onDeleteRun={handleDeleteRun}
              onClearAll={handleClearHistory}
              onStartNew={() => {
                setActiveRunId(null);
                setActiveTab('analysis');
              }}
            />
          )}

          {activeTab === 'architecture' && (
            <ArchitectureView onNavigate={setActiveTab} />
          )}

          {activeTab === 'python' && <PythonCodeView />}
        </main>
      </div>
    </div>
  );
}
