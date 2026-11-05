export interface User {
  id: string;
  name: string;
  email: string;
  currency: string;
}

export interface Account {
  id: string;
  user_id: string;
  account_name: string;
  account_type: 'savings' | 'credit_card' | 'upi' | 'loan' | 'investment';
  institution: string;
  account_number_mask: string;
  balance: number;
}

export interface Loan {
  id: string;
  name: string;
  lender: string;
  principal: number;
  outstanding_balance: number;
  annual_rate: number;
  tenure_months: number;
  months_left: number;
  emi: number;
  start_date: string;
}

export interface Transaction {
  id: string;
  source: string;
  transaction_date: string;
  description: string;
  amount: number;
  category: string;
  status: 'Valid' | 'Duplicate' | 'Internal transfer' | 'Refunded' | 'Flagged';
  confidence: number;
  reconciliation_note?: string;
  paired_transaction_id?: string;
}

export interface FinancialSummary {
  income: number;
  expenses: number;
  emi: number;
  investments: number;
  net_savings: number;
  savings_rate_pct: number;
  naive_expenses_without_reconciliation: number;
  overcount_prevented: number;
  by_category: Record<string, number>;
  reconciled_breakdown: {
    valid_count: number;
    duplicate_count: number;
    internal_transfer_count: number;
    refunded_count: number;
    total_count: number;
  };
}

export interface HealthScoreResult {
  score: number;
  savings_rate_pct: number;
  savings_score: number;
  debt_to_income_pct: number;
  debt_score: number;
  emergency_fund_months: number;
  emergency_score: number;
  explanations: {
    savings_rate: string;
    debt_to_income: string;
    emergency_fund: string;
    overall: string;
  };
}

export interface OverviewData {
  user: User;
  accounts: Account[];
  loans: Loan[];
  total_debt: number;
  summary: FinancialSummary;
  health: HealthScoreResult;
  trends: {
    income_change_pct: number;
    expenses_change_pct: number;
    savings_change_pct: number;
    debt_change_pct: number;
  };
  recent_transactions: Transaction[];
}

export interface AnalyticsData {
  category_distribution: Array<{ name: string; value: number }>;
  monthly_trend: Array<{ month: string; income: number; expenses: number; savings: number }>;
  source_breakdown: Record<string, { count: number; spend: number }>;
}

export interface PrepayVsInvestResult {
  current_emi: number;
  original_tenure_months: number;
  revised_tenure_months: number;
  tenure_reduced_months: number;
  interest_saved_by_prepaying: number;
  prepay_total_benefit: number;
  invest_total_benefit_after_tax: number;
  net_advantage: number;
  better_option: 'Prepay loan' | 'Invest' | 'Neutral';
  assumptions: {
    loan_rate_pa: number;
    investment_return_pa: number;
    capital_gains_tax_pct: number;
    freed_emis_reinvested: boolean;
    disclaimer: string;
  };
  amortization_schedule: Array<{
    month: number;
    original_balance: number;
    prepaid_balance: number;
    investment_wealth: number;
  }>;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  trace?: {
    tool: string;
    args: Record<string, any>;
    result: any;
    execution_time_ms: number;
  };
  model?: string;
  is_fallback?: boolean;
  timestamp: string;
}

