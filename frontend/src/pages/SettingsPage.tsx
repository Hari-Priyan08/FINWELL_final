import React, { useState } from 'react';
import {
  Upload,
  Download,
  Database,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Settings,
  Sparkles,
  Server,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { api } from '../services/api';

export const SettingsPage: React.FC<{ onRefreshData: () => void }> = ({ onRefreshData }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourceName, setSourceName] = useState('HDFC Bank');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadStatus(null);
    try {
      const res = await api.uploadCsv(selectedFile, sourceName);
      setUploadStatus(`Success: Imported ${res.valid_rows} rows from ${res.filename} and reconciled!`);
      setSelectedFile(null);
      onRefreshData();
    } catch (err: any) {
      setUploadStatus(`Error: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset database to clean initial demonstration dataset?')) return;
    setResetting(true);
    try {
      await api.resetData();
      onRefreshData();
      alert('Database reset to fresh multi-source seed data successfully.');
    } catch (err: any) {
      alert(`Error resetting database: ${err.message}`);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">Settings & Data Management</h1>
        <p className="text-xs text-slate-400">
          Upload multi-source CSV files, download realistic templates, and manage system database state
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Module A: CSV Data Importer */}
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white pb-2 border-b border-border-subtle">
            <Upload className="w-4 h-4 text-brand-emerald" />
            <span>Statement Importer (PDF / CSV)</span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Import your transaction exports from banks, UPI apps, or credit card providers.
            The deterministic engine will automatically map columns, validate amounts, and trigger cross-source reconciliation.
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-medium">Source Account Type</label>
              <select
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                className="w-full mt-1 bg-surface border border-border-subtle rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-emerald"
              >
                <option value="HDFC Bank">HDFC Bank Savings</option>
                <option value="ICICI Card">ICICI Credit Card</option>
                <option value="GPay UPI">Google Pay UPI</option>
                <option value="SBI Savings">SBI Savings Account</option>
                <option value="Custom Statement">Other Financial Institution</option>
              </select>
            </div>

            {/* File Dropzone */}
            <div className="border-2 border-dashed border-border-subtle rounded-2xl p-6 text-center hover:border-brand-emerald/50 transition-colors">
              <input
                type="file"
                accept=".csv,.pdf"
                id="csv-file-input"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="csv-file-input" className="cursor-pointer space-y-2 block">
                <FileSpreadsheet className="w-8 h-8 text-brand-emerald mx-auto" />
                <div className="font-semibold text-white">
                  {selectedFile ? selectedFile.name : 'Click to select a PDF bank statement or CSV'}
                </div>
                <div className="text-[11px] text-slate-400">
                  Supported columns: date, description, amount, category
                </div>
              </label>
            </div>

            <button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="w-full py-2.5 rounded-xl bg-brand-emerald text-slate-950 font-semibold hover:bg-emerald-400 transition-all shadow-glow-emerald disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Processing & Reconciling...' : 'Upload & Reconcile'}</span>
            </button>

            {uploadStatus && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  uploadStatus.startsWith('Success')
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                }`}
              >
                {uploadStatus.startsWith('Success') ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{uploadStatus}</span>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Download Sample CSV Templates */}
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white pb-2 border-b border-border-subtle">
            <Download className="w-4 h-4 text-brand-blue" />
            <span>Sample Datasets & Templates</span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Download pre-formatted realistic multi-source CSV files containing authentic cross-source duplicates,
            refunds, and internal transfers to test the reconciliation engine.
          </p>

          <div className="space-y-3 text-xs">
            <a
              href="/ui-api/sample/hdfc_bank.pdf"
              download
              className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle hover:border-brand-blue/50 flex items-center justify-between transition-colors block"
            >
              <div>
                <div className="font-semibold text-white">HDFC Bank Statement (PDF)</div>
                <div className="text-[11px] text-slate-400">Includes salary credit, home loan EMI, SIP investment</div>
              </div>
              <Download className="w-4 h-4 text-brand-blue shrink-0" />
            </a>

            <a
              href="/ui-api/sample/icici_credit_card.csv"
              download
              className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle hover:border-brand-blue/50 flex items-center justify-between transition-colors block"
            >
              <div>
                <div className="font-semibold text-white">ICICI Credit Card Statement (CSV)</div>
                <div className="text-[11px] text-slate-400">Includes Amazon purchase + refund pair, CC payment credit</div>
              </div>
              <Download className="w-4 h-4 text-brand-blue shrink-0" />
            </a>

            <a
              href="/ui-api/sample/gpay_upi.csv"
              download
              className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle hover:border-brand-blue/50 flex items-center justify-between transition-colors block"
            >
              <div>
                <div className="font-semibold text-white">Google Pay UPI Statement (CSV)</div>
                <div className="text-[11px] text-slate-400">Overlaps with HDFC statement for duplicate detection</div>
              </div>
              <Download className="w-4 h-4 text-brand-blue shrink-0" />
            </a>
          </div>

          {/* Reset Demonstration Database */}
          <div className="pt-4 border-t border-border-subtle space-y-2">
            <div className="text-xs font-semibold text-slate-200">Database Demonstration Reset</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Restore the SQLite database to the original pristine demonstration dataset.
            </p>
            <button
              onClick={handleReset}
              disabled={resetting}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30 hover:bg-rose-500/20 transition-all flex items-center gap-2"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              <span>{resetting ? 'Resetting...' : 'Reset Database to Seed State'}</span>
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

