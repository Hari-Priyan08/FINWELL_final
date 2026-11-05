import React from 'react';
import {
  LayoutDashboard,
  ReceiptText,
  GitMerge,
  PieChart,
  Bot,
  SlidersHorizontal,
  FileBarChart2,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  reconciliationBadgeCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  reconciliationBadgeCount = 0,
}) => {
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ReceiptText },
    {
      id: 'reconciliation',
      label: 'Reconciliation',
      icon: GitMerge,
      badge: reconciliationBadgeCount > 0 ? reconciliationBadgeCount : undefined,
    },
    { id: 'analytics', label: 'Analytics', icon: PieChart },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Bot, isNew: true },
    { id: 'simulator', label: 'Financial Simulator', icon: SlidersHorizontal },
    { id: 'reports', label: 'Reports', icon: FileBarChart2 },
    { id: 'settings', label: 'Settings & Data', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-surface border-r border-border-subtle flex flex-col justify-between shrink-0 h-screen sticky top-0">
      {/* Brand Header */}
      <div>
        <div className="h-16 px-6 flex items-center justify-between border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-emerald via-brand-cyan to-brand-blue flex items-center justify-center shadow-glow-emerald">
              <span className="font-extrabold text-slate-950 text-base">₹</span>
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white flex items-center gap-1.5">
                FinWell AI
              </div>
              <div className="text-[10px] text-brand-emerald font-mono font-medium tracking-wider">
                THINK NOVA
              </div>
            </div>
          </div>
        </div>

        {/* Navigation List */}
        <div className="px-3 py-5">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2 font-mono">
            Platform Modules
          </div>
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    isActive
                      ? 'bg-gradient-to-r from-brand-emerald/15 to-brand-blue/10 text-brand-emerald border border-brand-emerald/30 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-surface-elevated/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive
                          ? 'text-brand-emerald'
                          : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {item.badge}
                    </span>
                  )}

                  {item.isNew && (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                      <Sparkles className="w-2.5 h-2.5" />
                      AI
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Security / Privacy Badge */}
      <div className="p-4 m-3 rounded-xl bg-surface-elevated/50 border border-border-subtle/70">
        <div className="flex items-center gap-2 mb-1.5">
          <ShieldCheck className="w-4 h-4 text-brand-emerald" />
          <span className="text-xs font-semibold text-slate-200">Privacy-First Architecture</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Zero cloud data leakage. Reconciled and calculated 100% locally on your machine.
        </p>
      </div>
    </aside>
  );
};

