import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  CreditCard,
  PiggyBank,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { OverviewData } from '../types';
import { GlassCard } from '../components/common/GlassCard';
import { AnimatedCounter } from '../components/common/AnimatedCounter';
import { FinancialGlobe } from '../components/common/FinancialGlobe';

interface OverviewPageProps {
  data: OverviewData;
  onNavigateTab: (tab: string) => void;
}

const CATEGORY_COLORS = ['#10B981', '#0EA5E9', '#8B5CF6', '#F59E0B', '#F43F5E', '#14B8A6', '#6366F1'];

export const OverviewPage: React.FC<OverviewPageProps> = ({ data, onNavigateTab }) => {
  const { summary, health, trends, recent_transactions, total_debt } = data;

  const categoryChartData = Object.entries(summary.by_category)
    .filter(([cat]) => cat !== 'Investment')
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Real reconciled monthly cash flow from the backend
  const monthlyFlowData: Array<{ month: string; income: number; expenses: number; savings: number }> = (data as any).monthly_trend ?? [];

  return (
    <div className="space-y-6">
      {/* 3D Globe Feature Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-surface-elevated/95 via-surface/90 to-surface-card/95 border border-border-subtle p-6 lg:p-8 backdrop-blur-xl shadow-glass">
        <div className="absolute top-0 right-0 w-96 h-full pointer-events-none opacity-80 overflow-hidden">
          <FinancialGlobe className="w-full h-full scale-125 translate-x-12" />
        </div>

        <div className="relative z-10 max-w-xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-emerald/10 border border-brand-emerald/30 text-brand-emerald text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Deterministic Financial Engine Active</span>
          </div>

          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-tight">
            Comprehensive Financial Intelligence, <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-emerald via-brand-cyan to-brand-blue">
              Guaranteed Accurate & Reconciled.
            </span>
          </h1>

          <p className="text-xs lg:text-sm text-slate-300 leading-relaxed">
            Consolidating HDFC Bank, ICICI Credit Card, and Google Pay UPI. Reconciliation has eliminated{' '}
            <span className="font-semibold text-brand-emerald">
              ₹{summary.overcount_prevented.toLocaleString('en-IN')}
            </span>{' '}
            in duplicate charges and internal transfers.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigateTab('ai-assistant')}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-emerald text-slate-950 hover:bg-emerald-400 transition-all shadow-glow-emerald flex items-center gap-1.5"
            >
              <span>Ask AI Assistant</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigateTab('reconciliation')}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-surface-elevated border border-border-subtle hover:border-slate-500 transition-all"
            >
              Inspect {summary.reconciled_breakdown.duplicate_count + summary.reconciled_breakdown.internal_transfer_count} Filtered Items
            </button>
          </div>
        </div>
      </div>

      {/* 4 Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Income */}
        <GlassCard glowColor="emerald" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Income</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-brand-emerald flex items-center justify-center border border-emerald-500/20">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white">
              <AnimatedCounter value={summary.income} prefix="₹" />
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 mt-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+{trends.income_change_pct}% from last month</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 pt-1 border-t border-border-subtle/50 flex justify-between">
            <span>Verified Net Credits</span>
            <span className="text-slate-300 font-mono">100% Valid</span>
          </div>
        </GlassCard>

        {/* Total Expenses */}
        <GlassCard glowColor="blue" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Real Expenses</span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-brand-blue flex items-center justify-center border border-sky-500/20">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white">
              <AnimatedCounter value={summary.expenses} prefix="₹" />
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 mt-1">
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>{trends.expenses_change_pct}% lower expenditure</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 pt-1 border-t border-border-subtle/50 flex justify-between">
            <span>Prev. Naive Exp:</span>
            <span className="text-amber-300 line-through">₹{summary.naive_expenses_without_reconciliation.toLocaleString('en-IN')}</span>
          </div>
        </GlassCard>

        {/* Net Savings */}
        <GlassCard glowColor="violet" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Net Savings</span>
            <div className="w-8 h-8 rounded-xl bg-violet-500/10 text-brand-violet flex items-center justify-center border border-violet-500/20">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white">
              <AnimatedCounter value={summary.net_savings} prefix="₹" />
            </div>
            <div className="flex items-center gap-1 text-[11px] text-violet-400 mt-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{summary.savings_rate_pct}% savings rate</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 pt-1 border-t border-border-subtle/50 flex justify-between">
            <span>Investments + SIP</span>
            <span className="text-slate-300">₹{summary.investments.toLocaleString('en-IN')}</span>
          </div>
        </GlassCard>

        {/* Outstanding Debt */}
        <GlassCard glowColor="amber" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Outstanding Debt</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white">
              <AnimatedCounter value={total_debt} prefix="₹" />
            </div>
            <div className="flex items-center gap-1 text-[11px] text-amber-300 mt-1">
              <span>Monthly EMI: ₹{summary.emi.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 pt-1 border-t border-border-subtle/50 flex justify-between">
            <span>SBI Privilege Home Loan</span>
            <span className="text-slate-300 font-mono">8.5% p.a.</span>
          </div>
        </GlassCard>
      </div>

      {/* Main Charts & Financial Health Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Income vs Expense & Monthly Flow */}
        <div className="lg:col-span-2 space-y-6">
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Income vs Expense vs Savings Trend</h3>
                <p className="text-[11px] text-slate-400">Reconciled monthly cash flow across accounts (INR)</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-emerald" /> Income
                </span>
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-blue" /> Expenses
                </span>
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-violet" /> Savings
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyFlowData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1A30',
                      border: '1px solid #2B3E6B',
                      borderRadius: '12px',
                      fontSize: '11px',
                    }}
                    formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, '']}
                  />
                  <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={30} />
                  <Bar dataKey="expenses" fill="#0EA5E9" radius={[4, 4, 0, 0]} maxBarSize={30} />
                  <Bar dataKey="savings" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* Recent Transactions Preview */}
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Recent Transactions</h3>
                <p className="text-[11px] text-slate-400">Live multi-source statement stream</p>
              </div>
              <button
                onClick={() => onNavigateTab('transactions')}
                className="text-xs text-brand-emerald hover:underline font-medium"
              >
                View all ({data.summary.reconciled_breakdown.total_count}) →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle text-slate-400 font-medium pb-2">
                    <th className="pb-2">Date</th>
                    <th className="pb-2">Description</th>
                    <th className="pb-2">Source</th>
                    <th className="pb-2">Category</th>
                    <th className="pb-2">Status</th>
                    <th className="pb-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle/50">
                  {recent_transactions.slice(0, 5).map((t) => (
                    <tr key={t.id} className="hover:bg-surface-elevated/40 transition-colors">
                      <td className="py-2.5 font-mono text-slate-400">{t.transaction_date}</td>
                      <td className="py-2.5 font-medium text-slate-200 max-w-[200px] truncate">
                        {t.description}
                      </td>
                      <td className="py-2.5 text-slate-400">
                        <span className="px-2 py-0.5 rounded bg-surface-elevated border border-border-subtle text-[10px]">
                          {t.source}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-300">{t.category}</td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            t.status === 'Valid'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : t.status === 'Duplicate'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : t.status === 'Internal transfer'
                              ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 text-right font-semibold font-mono ${
                          t.amount > 0 ? 'text-emerald-400' : 'text-slate-100'
                        }`}
                      >
                        {t.amount > 0 ? '+' : ''}₹{Math.abs(t.amount).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>

        {/* Right 1 Col: Category Donut & Financial Health Indicator */}
        <div className="space-y-6">
          {/* Category Donut Chart */}
          <GlassCard className="space-y-3">
            <h3 className="text-sm font-bold text-white">Spending by Category</h3>
            <p className="text-[11px] text-slate-400">True reconciled debit allocation</p>

            <div className="h-48 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1A30',
                      border: '1px solid #2B3E6B',
                      borderRadius: '10px',
                      fontSize: '11px',
                    }}
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Spend']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Top Categories Legend */}
            <div className="space-y-1.5 pt-2 border-t border-border-subtle/60">
              {categoryChartData.slice(0, 4).map((c, i) => (
                <div key={c.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                    />
                    <span className="text-slate-300">{c.name}</span>
                  </div>
                  <span className="font-semibold text-slate-200">
                    ₹{c.value.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Financial Health Section (Transparently Explained) */}
          <GlassCard glowColor="violet" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Financial Health Meter</h3>
                <p className="text-[11px] text-slate-400">Transparent mathematical score</p>
              </div>
              <div className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-brand-emerald to-brand-blue">
                {health.score}/100
              </div>
            </div>

            {/* Score Progress Bar */}
            <div className="w-full bg-surface-elevated h-2.5 rounded-full overflow-hidden border border-border-subtle p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-emerald via-brand-cyan to-brand-violet transition-all duration-1000"
                style={{ width: `${health.score}%` }}
              />
            </div>

            {/* 3 Metric Breakdown with Explanations */}
            <div className="space-y-3 pt-2 text-xs">
              {/* Savings Rate */}
              <div className="p-2.5 rounded-xl bg-surface-elevated/60 border border-border-subtle/50 space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-slate-200">Savings Rate Score</span>
                  <span className="text-brand-emerald">{health.savings_score} / 40 pts</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  {health.explanations.savings_rate}
                </p>
              </div>

              {/* Debt-to-Income */}
              <div className="p-2.5 rounded-xl bg-surface-elevated/60 border border-border-subtle/50 space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-slate-200">Debt-to-Income (DTI)</span>
                  <span className="text-brand-cyan">{health.debt_score} / 30 pts</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  {health.explanations.debt_to_income}
                </p>
              </div>

              {/* Emergency Reserve */}
              <div className="p-2.5 rounded-xl bg-surface-elevated/60 border border-border-subtle/50 space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-slate-200">Emergency Fund Buffer</span>
                  <span className="text-brand-violet">{health.emergency_score} / 30 pts</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  {health.explanations.emergency_fund}
                </p>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

