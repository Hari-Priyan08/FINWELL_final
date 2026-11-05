import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { OverviewPage } from './pages/OverviewPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ReconciliationPage } from './pages/ReconciliationPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { api } from './services/api';
import { OverviewData, Transaction } from './types';

export const App: React.FC = () => {
  const TABS = ['overview', 'transactions', 'reconciliation', 'analytics', 'ai-assistant', 'simulator', 'reports', 'settings'];
  const tabFromPath = () => { const p = window.location.pathname.replace(/^\/+|\/+$/g, ''); return TABS.includes(p) ? p : 'overview'; };
  const [activeTab, setActiveTabState] = useState<string>(tabFromPath());
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    const path = '/' + tab;
    if (window.location.pathname !== path) window.history.pushState({ tab }, '', path);
  };
  useEffect(() => {
    const onPop = () => setActiveTabState(tabFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [activePeriod, setActivePeriod] = useState<string>('This Month');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [ov, tx] = await Promise.all([
        api.getOverview(),
        api.getTransactions({ limit: 200 }),
      ]);
      setOverviewData(ov);
      setTransactions(tx.transactions);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to connect to FinWell AI backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-emerald via-brand-cyan to-brand-blue flex items-center justify-center font-extrabold text-slate-950 text-xl animate-pulse shadow-glow-emerald">
          ₹
        </div>
        <div className="text-sm font-semibold text-white tracking-wide">
          FinWell AI Platform Loading...
        </div>
        <div className="text-xs text-slate-400 font-mono">
          Initializing deterministic financial engine & SQLite database
        </div>
      </div>
    );
  }

  if (error || !overviewData) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="text-rose-400 font-bold text-lg">Unable to connect to FinWell AI Backend</div>
        <p className="text-xs text-slate-400 max-w-md">{error}</p>
        <button
          onClick={() => {
            setLoading(true);
            loadData();
          }}
          className="px-4 py-2 rounded-xl bg-brand-emerald text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition-all"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const flaggedCount =
    overviewData.summary.reconciled_breakdown.duplicate_count +
    overviewData.summary.reconciled_breakdown.internal_transfer_count;

  return (
    <div className="min-h-screen bg-background text-slate-100 flex">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        reconciliationBadgeCount={flaggedCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          activePeriod={activePeriod}
          onPeriodChange={setActivePeriod}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (activeTab !== 'transactions') {
              setActiveTab('transactions');
            }
          }}
        />

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'overview' && (
                <OverviewPage
                  data={overviewData}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}
              {activeTab === 'transactions' && (
                <TransactionsPage
                  transactions={transactions}
                  onTransactionUpdated={loadData}
                />
              )}
              {activeTab === 'reconciliation' && (
                <ReconciliationPage onRefreshAll={loadData} />
              )}
              {activeTab === 'analytics' && <AnalyticsPage overview={overviewData} />}
              {activeTab === 'ai-assistant' && <AIAssistantPage />}
              {activeTab === 'simulator' && <SimulatorPage />}
              {activeTab === 'reports' && <ReportsPage overview={overviewData} />}
              {activeTab === 'settings' && <SettingsPage onRefreshData={loadData} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default App;

