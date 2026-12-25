import React from 'react';
import {
  BookOpen,
  CheckSquare,
  Clock,
  Compass,
  Database,
  FileCode,
  Layers,
  MessageSquare,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';

export type NavTab =
  | 'analysis'
  | 'chat'
  | 'agents'
  | 'guide'
  | 'knowledge'
  | 'database'
  | 'tests'
  | 'history'
  | 'architecture'
  | 'python';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onGoHome: () => void;
  historyCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'analysis', label: 'Dashboard', icon: Sprout },
  { id: 'chat', label: 'Advisor Chat', icon: MessageSquare },
  { id: 'agents', label: 'Agents Used', icon: Sparkles },
  { id: 'guide', label: 'About & Guide', icon: Compass },
  { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
  { id: 'database', label: 'Database', icon: Database },
  { id: 'tests', label: 'Test Scenarios', icon: CheckSquare },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'architecture', label: 'Architecture', icon: Layers },
  { id: 'python', label: 'Python Code', icon: FileCode },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  onGoHome,
  historyCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div
      className="flex h-full flex-col text-[#E8EFEA] border-r border-[#1F3A2B]"
      style={{
        background: 'linear-gradient(180deg, #10241A 0%, #0C1A13 60%, #09130E 100%)',
      }}
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-6 border-b border-[#1D3528]">
        <button
          type="button"
          onClick={() => {
            onGoHome();
            onCloseMobile();
          }}
          title="Return to Welcome Screen"
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ED191] rounded-md cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#35B372] to-[#16663E] text-white shadow-md shadow-black/25 shrink-0">
            <Sprout className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            CropCycle AI
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-[#9DB3A5] hover:text-white rounded-md"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ED191] ${
                isActive
                  ? 'bg-gradient-to-r from-[#1F4A33] to-[#183B28] text-white ring-1 ring-[#4AB87D]/30 shadow-sm'
                  : 'text-[#9DB4A5] hover:bg-[#162C21] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#6FE3A4]' : 'text-[#6E8877]'
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.id === 'history' && historyCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-[#9AD9B5]">
                  {historyCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Refined footer summary card */}
      <div className="p-4 border-t border-[#1D3528]">
        <div className="rounded-xl bg-[#14291E] border border-[#223F2F] px-3.5 py-3 text-xs">
          <div className="font-semibold text-[#D6EAE0]">Topic 14 Capstone</div>
          <div className="mt-0.5 text-[#86A492] font-mono text-[11px]">
            8 Agents · Zero-Burn
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
