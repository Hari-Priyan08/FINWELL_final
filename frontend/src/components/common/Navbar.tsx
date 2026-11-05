import React from 'react';
import { Search, Bell, Calendar, Sparkles } from 'lucide-react';

interface NavbarProps {
  activePeriod: string;
  onPeriodChange: (period: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePeriod,
  onPeriodChange,
  searchQuery,
  onSearchChange,
}) => {
  const currentDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="h-16 border-b border-border-subtle bg-surface/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
      {/* Search Input */}
      <div className="flex items-center gap-4 flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search transactions, accounts, categories..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-surface-elevated/80 border border-border-subtle rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-brand-blue/60 transition-colors"
          />
        </div>
      </div>

      {/* Center/Right Items */}
      <div className="flex items-center gap-4">
        {/* Date Display */}
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 px-3 py-1.5 rounded-lg bg-surface-elevated/40 border border-border-subtle/50">
          <Calendar className="w-3.5 h-3.5 text-brand-emerald" />
          <span>{currentDate}</span>
        </div>

        {/* Global Time-Period Filter */}
        <div className="flex items-center bg-surface-elevated/80 p-0.5 rounded-xl border border-border-subtle text-xs">
          {['This Month', 'Last Month', 'Q3 2026', 'All Time'].map((period) => (
            <button
              key={period}
              onClick={() => onPeriodChange(period)}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                activePeriod === period
                  ? 'bg-brand-emerald text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {period}
            </button>
          ))}
        </div>

        {/* Notifications Icon with Pulse Badge */}
        <button className="relative p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-surface-elevated transition-colors border border-border-subtle">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-cyan animate-ping" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-cyan" />
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-3 pl-2 border-l border-border-subtle">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-emerald to-brand-blue flex items-center justify-center font-bold text-xs text-slate-950 shadow-glow-emerald">
            RS
          </div>
          <div className="hidden lg:block text-left">
            <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
              Rahul Sharma
              <span className="text-[10px] bg-brand-emerald/10 text-brand-emerald px-1.5 py-0.2 rounded border border-brand-emerald/30 font-normal">
                PRO
              </span>
            </div>
            <div className="text-[10px] text-slate-400">rahul@thinknova.io</div>
          </div>
        </div>
      </div>
    </header>
  );
};

