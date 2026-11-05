import React, { useState } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  Copy,
  ArrowLeftRight,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  Info,
} from 'lucide-react';
import { Transaction } from '../types';
import { GlassCard } from '../components/common/GlassCard';
import { api } from '../services/api';

interface TransactionsPageProps {
  transactions: Transaction[];
  onTransactionUpdated: () => void;
}

export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  transactions,
  onTransactionUpdated,
}) => {
  const [selectedSource, setSelectedSource] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Extract distinct filters
  const sources = ['All', ...Array.from(new Set(transactions.map((t) => t.source)))];
  const categories = ['All', ...Array.from(new Set(transactions.map((t) => t.category)))];
  const statuses = ['All', 'Valid', 'Duplicate', 'Internal transfer', 'Refunded'];

  const filtered = transactions.filter((t) => {
    const matchesSource = selectedSource === 'All' || t.source === selectedSource;
    const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || t.status === selectedStatus;
    const matchesSearch =
      !searchTerm ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.source.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSource && matchesCategory && matchesStatus && matchesSearch;
  });

  const handleStatusOverride = async (newStatus: string) => {
    if (!selectedTx) return;
    setIsUpdating(true);
    try {
      await api.updateTransactionStatus(
        selectedTx.id,
        newStatus,
        `Manually overridden by user to ${newStatus}`
      );
      setSelectedTx({ ...selectedTx, status: newStatus as any });
      onTransactionUpdated();
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Transaction Explorer</h1>
          <p className="text-xs text-slate-400">
            Audit, verify, and inspect multi-source financial records with confidence scoring
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle text-slate-300">
            Showing <strong className="text-white">{filtered.length}</strong> of{' '}
            {transactions.length} records
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <GlassCard className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search description, merchant..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-surface-elevated/70 border border-border-subtle rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-brand-emerald"
            />
          </div>

          {/* Source Filter */}
          <div>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full bg-surface-elevated/70 border border-border-subtle rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-brand-emerald"
            >
              {sources.map((s) => (
                <option key={s} value={s} className="bg-surface">
                  Source: {s}
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-surface-elevated/70 border border-border-subtle rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-brand-emerald"
            >
              {categories.map((c) => (
                <option key={c} value={c} className="bg-surface">
                  Category: {c}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-surface-elevated/70 border border-border-subtle rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-brand-emerald"
            >
              {statuses.map((st) => (
                <option key={st} value={st} className="bg-surface">
                  Status: {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Transactions Data Table */}
      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-elevated/80 border-b border-border-subtle text-slate-400 font-semibold">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Source Account</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Reconciliation Status</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4 text-right">Amount (INR)</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/50">
              {filtered.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setSelectedTx(t)}
                  className="hover:bg-surface-elevated/50 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-slate-400">{t.transaction_date}</td>
                  <td className="py-3 px-4 font-medium text-slate-100 max-w-[280px]">
                    <div className="truncate">{t.description}</div>
                    {t.reconciliation_note && (
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        ↳ {t.reconciliation_note}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-surface border border-border-subtle text-slate-300 font-mono text-[11px]">
                      {t.source}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-300 font-medium">{t.category}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === 'Valid'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : t.status === 'Duplicate'
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          : t.status === 'Internal transfer'
                          ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                          : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {t.status === 'Valid' && <CheckCircle2 className="w-3 h-3" />}
                      {t.status === 'Duplicate' && <Copy className="w-3 h-3" />}
                      {t.status === 'Internal transfer' && <ArrowLeftRight className="w-3 h-3" />}
                      {t.status === 'Refunded' && <RotateCcw className="w-3 h-3" />}
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {Math.round((t.confidence ?? 1.0) * 100)}%
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono font-bold ${
                      t.amount > 0 ? 'text-emerald-400' : 'text-slate-100'
                    }`}
                  >
                    {t.amount > 0 ? '+' : ''}₹{Math.abs(t.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTx(t);
                      }}
                      className="p-1 rounded hover:bg-surface-elevated text-slate-400 hover:text-white"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Detail / Override Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-elevated border border-border-subtle rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Transaction Inspector</span>
                <span className="text-[10px] font-mono text-slate-400">({selectedTx.id})</span>
              </h3>
              <button
                onClick={() => setSelectedTx(null)}
                className="text-slate-400 hover:text-white text-lg font-mono leading-none"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-surface border border-border-subtle space-y-1">
                <div className="text-[10px] text-slate-400">Narration / Description</div>
                <div className="font-semibold text-white text-sm">{selectedTx.description}</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 rounded-xl bg-surface border border-border-subtle">
                  <div className="text-[10px] text-slate-400">Date</div>
                  <div className="font-semibold text-slate-200 mt-0.5">{selectedTx.transaction_date}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-surface border border-border-subtle">
                  <div className="text-[10px] text-slate-400">Amount</div>
                  <div
                    className={`font-semibold text-sm mt-0.5 ${
                      selectedTx.amount > 0 ? 'text-emerald-400' : 'text-white'
                    }`}
                  >
                    {selectedTx.amount > 0 ? '+' : ''}₹{Math.abs(selectedTx.amount).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-surface border border-border-subtle">
                  <div className="text-[10px] text-slate-400">Source Account</div>
                  <div className="font-semibold text-slate-200 mt-0.5">{selectedTx.source}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-surface border border-border-subtle">
                  <div className="text-[10px] text-slate-400">Assigned Category</div>
                  <div className="font-semibold text-slate-200 mt-0.5">{selectedTx.category}</div>
                </div>
              </div>

              {selectedTx.reconciliation_note && (
                <div className="p-3 rounded-xl bg-brand-blue/10 border border-brand-blue/30 text-sky-300 text-xs flex gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Reconciliation Audit Note</div>
                    <div className="text-[11px] text-sky-200/80 mt-0.5">
                      {selectedTx.reconciliation_note}
                    </div>
                  </div>
                </div>
              )}

              {/* Status Override / Reversibility */}
              <div className="pt-2 border-t border-border-subtle space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  Override Status (Reversibility Audit Trail)
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(['Valid', 'Duplicate', 'Internal transfer', 'Refunded'] as const).map((st) => (
                    <button
                      key={st}
                      disabled={isUpdating || selectedTx.status === st}
                      onClick={() => handleStatusOverride(st)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        selectedTx.status === st
                          ? 'bg-brand-emerald text-slate-950 border-brand-emerald shadow-sm font-bold'
                          : 'bg-surface border-border-subtle text-slate-300 hover:text-white hover:border-slate-500'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedTx(null)}
                className="px-4 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle text-xs text-slate-300 hover:text-white"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

