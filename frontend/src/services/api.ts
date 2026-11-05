import { OverviewData, AnalyticsData, Transaction, PrepayVsInvestResult, AIMessage } from '../types';

const API_BASE = '/ui-api';

export const api = {
  async getOverview(): Promise<OverviewData> {
    const res = await fetch(`${API_BASE}/overview`);
    if (!res.ok) throw new Error('Failed to load overview data');
    return res.json();
  },

  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/analytics`);
    if (!res.ok) throw new Error('Failed to load analytics data');
    return res.json();
  },

  async getTransactions(params?: {
    source?: string;
    category?: string;
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ transactions: Transaction[]; total: number }> {
    const searchParams = new URLSearchParams();
    if (params?.source) searchParams.set('source', params.source);
    if (params?.category) searchParams.set('category', params.category);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.search) searchParams.set('search', params.search);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.offset) searchParams.set('offset', String(params.offset));

    const res = await fetch(`${API_BASE}/transactions?${searchParams.toString()}`);
    if (!res.ok) throw new Error('Failed to load transactions');
    return res.json();
  },

  async updateTransactionStatus(id: string, status: string, note?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/transactions/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note }),
    });
    if (!res.ok) throw new Error('Failed to update transaction status');
    return res.json();
  },

  async getReconciliation(): Promise<{
    summary: any;
    audits: any[];
    flagged_transactions: Transaction[];
  }> {
    const res = await fetch(`${API_BASE}/reconciliation`);
    if (!res.ok) throw new Error('Failed to load reconciliation records');
    return res.json();
  },

  async runReconciliation(): Promise<any> {
    const res = await fetch(`${API_BASE}/reconciliation/run`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to run reconciliation');
    return res.json();
  },

  async runPrepaySimulator(params: {
    principal: number;
    annual_rate: number;
    months_left: number;
    lump_sum: number;
    invest_return?: number;
    tax_on_gains?: number;
  }): Promise<PrepayVsInvestResult> {
    const res = await fetch(`${API_BASE}/simulator/prepay-vs-invest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to calculate simulation');
    return res.json();
  },

  async calculateEmi(params: {
    principal: number;
    annual_rate: number;
    months: number;
  }): Promise<{
    principal: number;
    annual_rate: number;
    months: number;
    emi: number;
    total_repayment: number;
    total_interest: number;
  }> {
    const res = await fetch(`${API_BASE}/simulator/emi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to calculate EMI');
    return res.json();
  },

  async sendChatMessage(message: string): Promise<{
    answer: string;
    trace: any;
    model: string;
    is_fallback: boolean;
    timestamp: string;
  }> {
    const res = await fetch(`${API_BASE}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    if (!res.ok) throw new Error('Failed to get AI response');
    return res.json();
  },

  async getAiStatus(): Promise<{ connected: boolean; models: string[]; url: string }> {
    const res = await fetch(`${API_BASE}/ai/status`);
    if (!res.ok) return { connected: false, models: [], url: '' };
    return res.json();
  },

  async uploadCsv(file: File, sourceName: string): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('source', sourceName);

    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.detail || 'Upload failed'); }
    return res.json();
  },

  async resetData(): Promise<any> {
    const res = await fetch(`${API_BASE}/reset`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to reset data');
    return res.json();
  },
};

