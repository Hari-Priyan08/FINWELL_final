import React from 'react';
import {
  FileText,
  Download,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Building,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { OverviewData } from '../types';

export const ReportsPage: React.FC<{ overview: OverviewData }> = ({ overview }) => {
  const { summary, health, loans, user } = overview;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Financial Intelligence Reports</h1>
          <p className="text-xs text-slate-400">
            Audit-grade reconciled executive summary, tax deduction estimation, and debt review
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-surface-elevated hover:bg-surface-hover border border-border-subtle text-slate-200 hover:text-white flex items-center gap-2 transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-brand-emerald" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Main Printable Executive Statement */}
      <GlassCard className="p-8 space-y-6 bg-surface/90 border-border-subtle">
        {/* Document Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
          <div>
            <div className="text-xl font-black text-white flex items-center gap-2">
              <span>FinWell AI</span>
              <span className="text-xs font-mono font-normal text-brand-emerald px-2 py-0.5 rounded bg-brand-emerald/10 border border-brand-emerald/30">
                THINK NOVA
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Personal Financial Statement & Reconciliation Audit • October 2026
            </div>
          </div>

          <div className="text-left sm:text-right text-xs">
            <div className="font-semibold text-slate-200">{user.name}</div>
            <div className="text-slate-400 font-mono">{user.email}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Currency: INR (₹)</div>
          </div>
        </div>

        {/* Executive Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-surface-elevated/50 border border-border-subtle text-xs">
          <div>
            <div className="text-slate-400">Verified Income</div>
            <div className="text-lg font-bold text-white mt-1">₹{summary.income.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-slate-400">Reconciled Expenses</div>
            <div className="text-lg font-bold text-white mt-1">₹{summary.expenses.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-slate-400">Net Monthly Savings</div>
            <div className="text-lg font-bold text-brand-emerald mt-1">₹{summary.net_savings.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-slate-400">Health Score</div>
            <div className="text-lg font-bold text-brand-cyan mt-1">{health.score} / 100</div>
          </div>
        </div>

        {/* Section 1: Reconciliation Audit Results */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white border-b border-border-subtle pb-2">
            1. Multi-Source Reconciliation Audit
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Multi-source consolidation integrated statements from HDFC Bank, ICICI Credit Card, and Google Pay UPI.
            The deterministic engine identified and neutralized cross-source duplicates and internal account transfers, preventing{' '}
            <strong className="text-brand-emerald">₹{summary.overcount_prevented.toLocaleString('en-IN')}</strong> of false expenditure double-counting.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-surface-elevated/40 border border-border-subtle">
              <span className="text-slate-400">Confirmed Duplicates Filtered:</span>
              <div className="font-bold text-white mt-1">{summary.reconciled_breakdown.duplicate_count} items</div>
            </div>
            <div className="p-3 rounded-lg bg-surface-elevated/40 border border-border-subtle">
              <span className="text-slate-400">Internal Transfers Neutralized:</span>
              <div className="font-bold text-white mt-1">{summary.reconciled_breakdown.internal_transfer_count} items</div>
            </div>
            <div className="p-3 rounded-lg bg-surface-elevated/40 border border-border-subtle">
              <span className="text-slate-400">Paired Merchant Refunds:</span>
              <div className="font-bold text-white mt-1">{summary.reconciled_breakdown.refunded_count} items</div>
            </div>
          </div>
        </div>

        {/* Section 2: Tax & Investment Insights */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white border-b border-border-subtle pb-2">
            2. Tax Deductions & Capital Deployment Summary
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-slate-400 font-semibold pb-2">
                  <th className="pb-2">Tax Provision</th>
                  <th className="pb-2">Eligible Category</th>
                  <th className="pb-2">Annual Cap</th>
                  <th className="pb-2 text-right">Identified Deduction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/50 font-mono text-[11px]">
                <tr>
                  <td className="py-2 text-slate-200">Section 24(b)</td>
                  <td className="py-2 text-slate-400">Home Loan Interest</td>
                  <td className="py-2 text-slate-400">₹2,00,000</td>
                  <td className="py-2 text-right font-bold text-brand-emerald">₹2,00,000 (Maxed)</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-200">Section 80C</td>
                  <td className="py-2 text-slate-400">Home Loan Principal & ELSS/SIP</td>
                  <td className="py-2 text-slate-400">₹1,50,000</td>
                  <td className="py-2 text-right font-bold text-brand-emerald">₹1,50,000 (Maxed)</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-200">Section 80CCD(1B)</td>
                  <td className="py-2 text-slate-400">National Pension Scheme</td>
                  <td className="py-2 text-slate-400">₹50,000</td>
                  <td className="py-2 text-right text-slate-400">₹0 (Unclaimed)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Financial Health Disclaimers */}
        <div className="p-4 rounded-xl bg-surface-elevated/40 border border-border-subtle text-[11px] text-slate-400 space-y-1">
          <div className="font-semibold text-slate-300">Methodology & Regulatory Notice:</div>
          <p className="leading-relaxed">
            All arithmetic metrics in this report are computed strictly by deterministic TypeScript mathematical algorithms.
            AI models are employed solely for natural language parsing and summarization. This report is for educational and
            analytical purposes and does not constitute formal tax or investment advisory.
          </p>
        </div>
      </GlassCard>
    </div>
  );
};

