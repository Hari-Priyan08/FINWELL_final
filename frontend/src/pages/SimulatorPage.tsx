import React, { useState, useEffect } from 'react';
import {
  Sliders,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  Clock,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { GlassCard } from '../components/common/GlassCard';
import { AnimatedCounter } from '../components/common/AnimatedCounter';
import { api } from '../services/api';
import { PrepayVsInvestResult } from '../types';

export const SimulatorPage: React.FC = () => {
  const [principal, setPrincipal] = useState(2500000);
  const [annualRate, setAnnualRate] = useState(8.5);
  const [monthsLeft, setMonthsLeft] = useState(180);
  const [lumpSum, setLumpSum] = useState(300000);
  const [investReturn, setInvestReturn] = useState(12.0);
  const [taxOnGains, setTaxOnGains] = useState(12.5);

  const [result, setResult] = useState<PrepayVsInvestResult | null>(null);
  const [loading, setLoading] = useState(false);

  const calculate = async () => {
    setLoading(true);
    try {
      const res = await api.runPrepaySimulator({
        principal,
        annual_rate: annualRate,
        months_left: monthsLeft,
        lump_sum: lumpSum,
        invest_return: investReturn,
        tax_on_gains: taxOnGains,
      });
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculate();
  }, [principal, annualRate, monthsLeft, lumpSum, investReturn, taxOnGains]);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">
          Financial Decision Simulator
        </h1>
        <p className="text-xs text-slate-400">
          Deterministic comparison: Loan Prepayment (Guaranteed) vs. Mutual Fund Investment (Market Risk)
        </p>
      </div>

      {/* Simulator Inputs Grid */}
      <GlassCard className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-brand-emerald" />
            <span>Simulation Parameters</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            Formulas: Exact amortized monthly compounding
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          {/* Outstanding Principal */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">Loan Outstanding</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
              <input
                type="number"
                step="50000"
                value={principal}
                onChange={(e) => setPrincipal(Number(e.target.value))}
                className="w-full bg-surface border border-border-subtle rounded-xl pl-7 pr-2 py-2 text-white font-mono focus:outline-none focus:border-brand-emerald"
              />
            </div>
            <div className="text-[10px] text-slate-400">e.g. Home / Education Loan</div>
          </div>

          {/* Interest Rate */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">Loan Rate (% p.a.)</label>
            <div className="relative">
              <input
                type="number"
                step="0.25"
                value={annualRate}
                onChange={(e) => setAnnualRate(Number(e.target.value))}
                className="w-full bg-surface border border-border-subtle rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-emerald"
              />
            </div>
            <div className="text-[10px] text-slate-400">Current SBI rate: 8.5%</div>
          </div>

          {/* Tenure Left */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">Months Left</label>
            <div className="relative">
              <input
                type="number"
                step="12"
                value={monthsLeft}
                onChange={(e) => setMonthsLeft(Number(e.target.value))}
                className="w-full bg-surface border border-border-subtle rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-emerald"
              />
            </div>
            <div className="text-[10px] text-slate-400">{(monthsLeft / 12).toFixed(1)} years</div>
          </div>

          {/* Lump Sum Available */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">Lump Sum to Deploy</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
              <input
                type="number"
                step="25000"
                value={lumpSum}
                onChange={(e) => setLumpSum(Number(e.target.value))}
                className="w-full bg-surface border border-border-subtle rounded-xl pl-7 pr-2 py-2 text-brand-emerald font-bold font-mono focus:outline-none focus:border-brand-emerald"
              />
            </div>
            <div className="text-[10px] text-slate-400">Prepay or Invest Amount</div>
          </div>

          {/* Expected Return */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">Invest Return (% p.a.)</label>
            <div className="relative">
              <input
                type="number"
                step="0.5"
                value={investReturn}
                onChange={(e) => setInvestReturn(Number(e.target.value))}
                className="w-full bg-surface border border-border-subtle rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-emerald"
              />
            </div>
            <div className="text-[10px] text-slate-400">Nifty 50 historical: ~12%</div>
          </div>

          {/* Capital Gains Tax */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">LTCG Tax (% on Gains)</label>
            <div className="relative">
              <input
                type="number"
                step="0.5"
                value={taxOnGains}
                onChange={(e) => setTaxOnGains(Number(e.target.value))}
                className="w-full bg-surface border border-border-subtle rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-emerald"
              />
            </div>
            <div className="text-[10px] text-slate-400">Budget 2024 equity: 12.5%</div>
          </div>
        </div>
      </GlassCard>

      {/* Results Recommendation Banner */}
      {result && (
        <div className="space-y-6">
          <div
            className={`p-6 rounded-2xl border transition-all ${
              result.better_option === 'Prepay loan'
                ? 'bg-gradient-to-r from-emerald-950/60 via-surface-elevated to-surface border-brand-emerald/40 shadow-glow-emerald'
                : 'bg-gradient-to-r from-sky-950/60 via-surface-elevated to-surface border-brand-blue/40 shadow-glow-blue'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Algorithmic Recommendation
                </div>
                <div className="text-2xl font-black text-white flex items-center gap-2">
                  <CheckCircle2
                    className={`w-6 h-6 ${
                      result.better_option === 'Prepay loan'
                        ? 'text-brand-emerald'
                        : 'text-brand-blue'
                    }`}
                  />
                  <span>Optimal Strategy: {result.better_option}</span>
                </div>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Prepaying ₹{lumpSum.toLocaleString('en-IN')} reduces your tenure by{' '}
                  <strong className="text-brand-emerald">{result.tenure_reduced_months} months</strong>,
                  saving{' '}
                  <strong className="text-brand-emerald">
                    ₹{result.interest_saved_by_prepaying.toLocaleString('en-IN')}
                  </strong>{' '}
                  in guaranteed loan interest. Total quantified benefit:{' '}
                  <strong>₹{result.prepay_total_benefit.toLocaleString('en-IN')}</strong> vs{' '}
                  <strong>₹{result.invest_total_benefit_after_tax.toLocaleString('en-IN')}</strong> from investing.
                </p>
              </div>

              <div className="shrink-0 p-4 rounded-xl bg-surface/80 border border-border-subtle text-right">
                <div className="text-[10px] text-slate-400">Net Financial Advantage</div>
                <div className="text-xl font-bold font-mono text-brand-emerald">
                  +₹{result.net_advantage.toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Current EMI: ₹{result.current_emi.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          </div>

          {/* 3 Outcome Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GlassCard glowColor="emerald" className="space-y-2">
              <span className="text-xs text-slate-400">Direct Interest Saved</span>
              <div className="text-2xl font-bold text-brand-emerald">
                <AnimatedCounter value={result.interest_saved_by_prepaying} prefix="₹" />
              </div>
              <p className="text-[11px] text-slate-400">
                100% Risk-Free Guaranteed Savings
              </p>
            </GlassCard>

            <GlassCard glowColor="blue" className="space-y-2">
              <span className="text-xs text-slate-400">Tenure Shortened</span>
              <div className="text-2xl font-bold text-brand-blue">
                {result.tenure_reduced_months} Months
              </div>
              <p className="text-[11px] text-slate-400">
                Debt-free {(result.tenure_reduced_months / 12).toFixed(1)} years sooner
              </p>
            </GlassCard>

            <GlassCard glowColor="violet" className="space-y-2">
              <span className="text-xs text-slate-400">Invest Post-Tax Benefit</span>
              <div className="text-2xl font-bold text-brand-violet">
                <AnimatedCounter value={result.invest_total_benefit_after_tax} prefix="₹" />
              </div>
              <p className="text-[11px] text-slate-400">
                Illustrative growth at {investReturn}% p.a. (Market Risk)
              </p>
            </GlassCard>
          </div>

          {/* Amortization Curve Chart */}
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Amortization & Wealth Trajectory</h3>
                <p className="text-[11px] text-slate-400">
                  Loan balance payoff timeline vs. investment compounding over months
                </p>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.amortization_schedule} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickFormatter={(m) => `M${m}`} />
                  <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `₹${v / 100000}L`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0F1A30', border: '1px solid #2B3E6B', borderRadius: '12px', fontSize: '11px' }}
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                  />
                  <Legend verticalAlign="bottom" height={30} formatter={(value) => <span className="text-slate-300 text-xs">{value}</span>} />
                  <Line type="monotone" dataKey="original_balance" stroke="#F43F5E" strokeWidth={2} dot={false} name="Original Loan Schedule" />
                  <Line type="monotone" dataKey="prepaid_balance" stroke="#10B981" strokeWidth={2.5} dot={false} name="With Prepayment" />
                  <Line type="monotone" dataKey="investment_wealth" stroke="#0EA5E9" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Alternative Investment Wealth" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* Explicit Assumptions Disclaimer */}
          <div className="p-4 rounded-xl bg-surface-elevated/40 border border-border-subtle text-xs text-slate-400 space-y-1">
            <div className="font-semibold text-slate-300 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-brand-emerald" />
              <span>Financial Modeling Assumptions:</span>
            </div>
            <p className="leading-relaxed">
              Loan rate fixed at {annualRate}% p.a. Prepayment interest savings are guaranteed risk-free.
              Investment projection assumes {investReturn}% annual compounding with {taxOnGains}% long-term capital gains tax.
              Freed EMIs following early payoff are reinvested at the benchmark rate for rigorous comparison.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

