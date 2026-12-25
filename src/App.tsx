import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Home, Menu, Plus, Volume2, VolumeX } from 'lucide-react';
import {
  isSoundEnabled,
  playJennieChime,
  playLaunchChime,
  playSparkleSound,
  setSoundEnabled,
  subscribeSoundChange,
} from './shared/soundFx.ts';
import { Sidebar, type NavTab } from './components/Sidebar.tsx';
import { ClickSparkleBurst } from './components/ClickSparkleBurst.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { AnalysisView } from './components/AnalysisView.tsx';
import {
  createInitialAgentStates,
  type LiveAgentState,
} from './components/LiveAgentsBoard.tsx';
import { AdvisorChatView } from './components/AdvisorChatView.tsx';
import { AgentsUsedView } from './components/AgentsUsedView.tsx';
import { AppGuideView } from './components/AppGuideView.tsx';
import { KnowledgeBaseView } from './components/KnowledgeBaseView.tsx';
import { DatabaseView } from './components/DatabaseView.tsx';
import { WeatherAdvisoryWidget } from './components/WeatherAdvisoryWidget.tsx';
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
  agents: 'Agents Used',
  guide: 'About & Guide',
  knowledge: 'Knowledge Base',
  database: 'Database',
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
  const [showLanding, setShowLanding] = useState(true);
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
  const [liveAgentStates, setLiveAgentStates] = useState<Record<number, LiveAgentState>>(
    () => createInitialAgentStates()
  );
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());

  useEffect(() => subscribeSoundChange(setSoundOn), []);

  // Global gentle sparkle chime on every button click across the app
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const clickable = target.closest('button, [role="button"]') as HTMLElement | null;
      if (!clickable) return;
      if ((clickable as HTMLButtonElement).disabled || clickable.getAttribute('aria-disabled') === 'true') {
        return;
      }
      const soundType = clickable.getAttribute('data-sound');
      if (soundType === 'mute' || soundType === 'none') return;
      if (soundType === 'launch') {
        playLaunchChime();
      } else if (soundType === 'jennie') {
        playJennieChime();
      } else {
        playSparkleSound();
      }
    };

    document.addEventListener('click', handleGlobalClick, true);
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, []);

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
    setLiveAgentStates(createInitialAgentStates());

    try {
      const res = await fetch('/api/analyze/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok || !res.body) {
        throw new Error('Unable to start live 8-agent analysis stream.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let receivedResult: AnalysisResult | null = null;
      let fatalError: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const chunk of chunks) {
          const line = chunk
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const event = JSON.parse(line.slice(6)) as {
              type: string;
              stepNumber?: number;
              speech?: string;
              error?: string;
              trace?: AnalysisResult['agentTrace'][number];
              result?: AnalysisResult;
            };

            if (event.type === 'agent_start' && event.stepNumber) {
              const step = event.stepNumber;
              setLiveAgentStates((prev) => ({
                ...prev,
                [step]: {
                  stepNumber: step,
                  status: 'working',
                  speech: event.speech,
                },
              }));
            } else if (event.type === 'agent_done' && event.stepNumber) {
              const step = event.stepNumber;
              setLiveAgentStates((prev) => ({
                ...prev,
                [step]: {
                  stepNumber: step,
                  status: 'done',
                  trace: event.trace,
                },
              }));
            } else if (event.type === 'agent_error' && event.stepNumber) {
              const step = event.stepNumber;
              setLiveAgentStates((prev) => ({
                ...prev,
                [step]: {
                  stepNumber: step,
                  status: 'error',
                  error: event.error,
                  trace: event.trace,
                },
              }));
            } else if (event.type === 'complete' && event.result) {
              receivedResult = event.result;
            } else if (event.type === 'fatal') {
              fatalError = event.error || 'Analysis failed.';
            }
          } catch {
            // Skip malformed SSE line
          }
        }
      }

      if (fatalError) {
        throw new Error(fatalError);
      }
      if (!receivedResult) {
        throw new Error('Analysis stream ended without a final result.');
      }

      setHistory((prev) => [receivedResult!, ...prev]);
      setActiveRunId(receivedResult.runId);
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
    <>
      <ClickSparkleBurst />
      <AnimatePresence mode="wait">
      {showLanding ? (
        <LandingPage
          key="landing"
          onEnterWorkspace={() => {
            setShowLanding(false);
            setActiveTab('analysis');
          }}
        />
      ) : (
        <motion.div
          key="workspace"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="min-h-screen text-[#122017] flex"
        >
          <Sidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onGoHome={() => setShowLanding(true)}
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
                  <button
                    type="button"
                    onClick={() => setShowLanding(true)}
                    className="inline-flex items-center gap-1.5 text-[#5B6B60] hover:text-[#15623B] transition-colors whitespace-nowrap cursor-pointer"
                    title="Back to welcome screen"
                  >
                    <Home className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Home</span>
                  </button>
                  <span className="text-[#B6C2B5]" aria-hidden="true">
                    /
                  </span>
                  <span className="font-semibold text-[#122017] whitespace-nowrap truncate">
                    {TAB_LABELS[activeTab]}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <WeatherAdvisoryWidget preferredState={activeResult?.input.state} />

                <button
                  type="button"
                  data-sound="mute"
                  onClick={() => {
                    const next = !soundOn;
                    setSoundEnabled(next);
                    if (next) playSparkleSound(true);
                  }}
                  aria-label={soundOn ? 'Mute click sparkle sounds' : 'Enable click sparkle sounds'}
                  title={soundOn ? 'Sound On' : 'Sound Muted'}
                  className="inline-flex items-center justify-center h-9 w-9 text-[#4B594F] hover:text-[#15623B] bg-white/80 hover:bg-white border border-[#D2DCD1] rounded-lg transition-colors cursor-pointer"
                >
                  {soundOn ? (
                    <Volume2 className="h-4 w-4 text-[#15623B]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#7D8C82]" />
                  )}
                </button>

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
              </div>
            </header>

            {/* Main workspace viewport */}
            <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1280px] w-full mx-auto">
              {activeTab === 'analysis' && (
                <AnalysisView
                  activeResult={activeResult}
                  isLoading={analyzing}
                  error={analysisError}
                  liveAgentStates={liveAgentStates}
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

              {activeTab === 'agents' && (
                <AgentsUsedView onNavigate={setActiveTab} />
              )}

              {activeTab === 'guide' && (
                <AppGuideView onNavigate={setActiveTab} />
              )}

              {activeTab === 'knowledge' && <KnowledgeBaseView />}

              {activeTab === 'database' && (
                <DatabaseView
                  history={history}
                  onLoadRun={(run) => {
                    setActiveRunId(run.runId);
                    setActiveTab('analysis');
                  }}
                  onDeleteRun={handleDeleteRun}
                  onStartNew={() => {
                    setActiveRunId(null);
                    setActiveTab('analysis');
                  }}
                />
              )}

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
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
