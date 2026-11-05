import React, { useState, useEffect } from 'react';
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
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { GlassCard } from '../components/common/GlassCard';
import { api } from '../services/api';
import { AnalyticsData, OverviewData } from '../types';

const COLORS = ['#10B981', '#0EA5E9', '#8B5CF6', '#F59E0B', '#F43F5E', '#14B8A6', '#6366F1'];

export const AnalyticsPage: React.FC<{ overview: OverviewData }> = ({ overview }) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAnalytics().then((res) => {
      setData(res);
      setLoading(false);
    });
  }, []);

  if (loading || !data) {
    return <div className="p-12 text-center text-slate-400 text-xs">Loading analytics...</div>;
  }

  const { category_distribution, monthly_trend, source_breakdown } = data;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">Financial Analytics & Insights</h1>
        <p className="text-xs text-slate-400">
          Reconciled quantitative breakdown of cash flow, category velocity, and account distribution
        </p>
      </div>

      {/* Top 2 Major Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Cash Flow Area Chart */}
        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Monthly Cash Flow Growth</h3>
              <p className="text-[11px] text-slate-400">Historical trend across income, expense & savings</p>
            </div>
            <div className="text-xs font-mono text-brand-emerald">Oct Net: +₹{overview.summary.net_savings.toLocaleString('en-IN')}</div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly_trend} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v/1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F1A30', border: '1px solid #2B3E6B', borderRadius: '12px', fontSize: '11px' }}
                  formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, '']}
                />
                <Area type="monotone" dataKey="income" stroke="#10B981" fillOpacity={1} fill="url(#incomeGrad)" strokeWidth={2} name="Income" />
                <Area type="monotone" dataKey="savings" stroke="#8B5CF6" fillOpacity={1} fill="url(#savingsGrad)" strokeWidth={2} name="Net Savings" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Category Spending Donut Chart */}
        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Expense Distribution</h3>
              <p className="text-[11px] text-slate-400">Total verified expenses: ₹{overview.summary.expenses.toLocaleString('en-IN')}</p>
            </div>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={category_distribution}
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {category_distribution.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F1A30', border: '1px solid #2B3E6B', borderRadius: '12px', fontSize: '11px' }}
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Amount']}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value) => <span className="text-slate-300 text-[11px]">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Account Spending & Category Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Source Statement Breakdown */}
        <GlassCard className="lg:col-span-1 space-y-3">
          <h3 className="text-sm font-bold text-white">Account Source Breakdown</h3>
          <p className="text-[11px] text-slate-400">Transaction counts and verified spend per statement</p>

          <div className="space-y-3 pt-2">
            {Object.entries(source_breakdown).map(([source, stats]) => (
              <div key={source} className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{source}</span>
                  <span className="font-mono text-brand-emerald">₹{stats.spend.toLocaleString('en-IN')} spend</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {stats.count} statement lines reconciled
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Detailed Category Breakdown Table */}
        <GlassCard className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-bold text-white">Categorical Spending Velocity</h3>
          <p className="text-[11px] text-slate-400">Sorted by total monthly debit impact</p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-slate-400 font-semibold pb-2">
                  <th className="pb-2">Category</th>
                  <th className="pb-2">Percentage of Spend</th>
                  <th className="pb-2 text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/50 font-mono text-[11px]">
                {category_distribution.map((cat, i) => {
                  const pct = overview.summary.expenses > 0
                    ? Math.round((cat.value / overview.summary.expenses) * 100)
                    : 0;
                  return (
                    <tr key={cat.name} className="hover:bg-surface-elevated/40">
                      <td className="py-2.5 font-sans font-semibold text-slate-200 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        {cat.name}
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-surface-elevated h-2 rounded-full overflow-hidden border border-border-subtle">
                            <div className="h-full bg-brand-cyan rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-slate-400">{pct}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-bold text-white">
                        ₹{cat.value.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

