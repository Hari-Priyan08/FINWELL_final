import React, { useState, useEffect } from 'react';
import {
  GitMerge,
  ShieldAlert,
  Copy,
  ArrowLeftRight,
  RotateCcw,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { AnimatedCounter } from '../components/common/AnimatedCounter';
import { api } from '../services/api';
import { Transaction } from '../types';

interface ReconciliationPageProps {
  onRefreshAll: () => void;
}

export const ReconciliationPage: React.FC<ReconciliationPageProps> = ({ onRefreshAll }) => {
  const [data, setData] = useState<{
    summary: any;
    audits: any[];
    flagged_transactions: Transaction[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getReconciliation();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRunReconciliation = async () => {
    setRunning(true);
    try {
      await api.runReconciliation();
      await loadData();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    } finally {
      setRunning(false);
    }
  };

  const handleToggleStatus = async (txId: string, targetStatus: string) => {
    try {
      await api.updateTransactionStatus(txId, targetStatus, 'User manual reconciliation adjustment');
      await loadData();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !data) {
    return (
      <div className="p-12 text-center text-slate-400 text-xs">
        Loading reconciliation audit trail...
      </div>
    );
  }

  const { summary, audits, flagged_transactions } = data;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-emerald/10 border border-brand-emerald/30 text-brand-emerald text-[11px] font-semibold mb-1">
            <Sparkles className="w-3 h-3" />
            Deterministic Reconciler v2.4
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Transaction Reconciliation Hub
          </h1>
          <p className="text-xs text-slate-400">
            Multi-source deduplication, refund pairing, and self-transfer neutralization
          </p>
        </div>

        <button
          onClick={handleRunReconciliation}
          disabled={running}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-emerald text-slate-950 hover:bg-emerald-400 transition-all flex items-center gap-2 shadow-glow-emerald"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
          <span>{running ? 'Reconciling...' : 'Run Reconciliation Rules'}</span>
        </button>
      </div>

      {/* Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard glowColor="emerald" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Double-Count Prevented</span>
            <ShieldCheck className="w-4 h-4 text-brand-emerald" />
          </div>
          <div className="text-2xl font-bold text-brand-emerald">
            <AnimatedCounter value={summary.overcount_prevented} prefix="₹" />
          </div>
          <p className="text-[11px] text-slate-400">
            Inflated expenses avoided via cross-account matching
          </p>
        </GlassCard>

        <GlassCard glowColor="blue" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cross-Source Duplicates</span>
            <Copy className="w-4 h-4 text-brand-blue" />
          </div>
          <div className="text-2xl font-bold text-white">
            {summary.reconciled_breakdown.duplicate_count}
          </div>
          <p className="text-[11px] text-slate-400">
            Identical spends seen across Bank + UPI statements
          </p>
        </GlassCard>

        <GlassCard glowColor="violet" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Internal Transfers Neutralized</span>
            <ArrowLeftRight className="w-4 h-4 text-brand-violet" />
          </div>
          <div className="text-2xl font-bold text-white">
            {summary.reconciled_breakdown.internal_transfer_count}
          </div>
          <p className="text-[11px] text-slate-400">
            Self-transfers & CC bill payments not counted as spend
          </p>
        </GlassCard>

        <GlassCard glowColor="amber" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Refunds Matched</span>
            <RotateCcw className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {summary.reconciled_breakdown.refunded_count}
          </div>
          <p className="text-[11px] text-slate-400">
            Paired merchant refunds with original debit orders
          </p>
        </GlassCard>
      </div>

      {/* Flagged / Reconciled Transactions Review */}
      <GlassCard className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white">Reconciliation Action Review</h3>
          <p className="text-[11px] text-slate-400">
            Non-destructive rules applied. You can reverse any automatic decision with one click.
          </p>
        </div>

        <div className="space-y-3">
          {flagged_transactions.map((tx) => (
            <div
              key={tx.id}
              className="p-3.5 rounded-xl bg-surface-elevated/70 border border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-slate-600 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      tx.status === 'Duplicate'
                        ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                        : tx.status === 'Internal transfer'
                        ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                        : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {tx.status}
                  </span>
                  <span className="font-semibold text-slate-200 text-xs">{tx.description}</span>
                  <span className="text-[11px] font-mono text-slate-400">
                    ({tx.transaction_date})
                  </span>
                </div>

                <div className="text-[11px] text-slate-400 flex items-center gap-2">
                  <span>Source: <strong className="text-slate-300">{tx.source}</strong></span>
                  <span>•</span>
                  <span>Amount: <strong className="text-white">₹{Math.abs(tx.amount).toLocaleString('en-IN')}</strong></span>
                  <span>•</span>
                  <span>Confidence: <strong className="text-emerald-400">{Math.round((tx.confidence ?? 1) * 100)}%</strong></span>
                </div>

                {tx.reconciliation_note && (
                  <div className="text-[11px] text-sky-300/90 font-mono">
                    ↳ {tx.reconciliation_note}
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleToggleStatus(tx.id, 'Valid')}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors"
                >
                  Mark as Valid (Keep)
                </button>
              </div>
            </div>
          ))}

          {flagged_transactions.length === 0 && (
            <div className="p-8 text-center text-slate-400 text-xs">
              All transactions in the current dataset are validated.
            </div>
          )}
        </div>
      </GlassCard>

      {/* Audit Log Table */}
      <GlassCard className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Full Reconciliation Audit Trail</h3>
            <p className="text-[11px] text-slate-400">Immutable chronological log of rule triggers</p>
          </div>
          <span className="text-xs font-mono text-slate-400">{audits.length} events logged</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-slate-400 font-semibold pb-2">
                <th className="pb-2">Rule Applied</th>
                <th className="pb-2">Transaction</th>
                <th className="pb-2">Transition</th>
                <th className="pb-2">Confidence</th>
                <th className="pb-2">Audit Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/50 font-mono text-[11px]">
              {audits.map((a: any) => (
                <tr key={a.id} className="hover:bg-surface-elevated/40">
                  <td className="py-2.5 font-bold text-slate-200">{a.rule_applied}</td>
                  <td className="py-2.5 text-slate-300">
                    {a.description} <span className="text-slate-500">({a.source})</span>
                  </td>
                  <td className="py-2.5 text-slate-400">
                    {a.previous_status} → <span className="text-amber-300">{a.new_status}</span>
                  </td>
                  <td className="py-2.5 text-brand-emerald">{Math.round(a.confidence * 100)}%</td>
                  <td className="py-2.5 text-slate-400 max-w-[320px] truncate">{a.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
};

