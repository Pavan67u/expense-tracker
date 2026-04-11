// ─── Backend API client ─────────────────────────────────────────────
// In dev the Vite proxy rewrites /api → http://127.0.0.1:5001/api,
// so a relative path is all we need.  In production, set VITE_API_URL
// to the real backend origin.
const ORIGIN = import.meta.env.VITE_API_URL ?? import.meta.env.VITE_APP_API_URL ?? '';
const API_BASE = `${ORIGIN}/api`;

import type { Transaction } from './sample-data';

// ─── Get Clerk token for authenticated requests ──────────────────────
let getTokenFn: (() => Promise<string | null>) | null = null;

export function setGetTokenFunction(fn: () => Promise<string | null>) {
  getTokenFn = fn;
}

// ─── Normalize backend row → frontend Transaction ──────────────────
function toTransaction(row: any): Transaction {
  return {
    id: String(row.id),
    title: row.title ?? '',
    amount: Number(row.amount),
    type: row.type === 'income' ? 'income' : 'expense',
    category: row.category ?? 'Other',
    date: (row.transaction_date ?? row.created_at ?? '').slice(0, 10),
    tags: Array.isArray(row.tags) ? row.tags : row.tags ? [row.tags] : undefined,
  };
}

async function request<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...opts.headers as Record<string, string> };

  // Add Clerk authorization token if available
  if (getTokenFn) {
    try {
      const token = await getTokenFn();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('Failed to get Clerk token:', err);
    }
  }

  const res = await fetch(url, {
    ...opts,
    headers,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${txt || res.statusText}`);
  }
  return res.json();
}

// ─── Transactions ───────────────────────────────────────────────────
export function getTransactions(userId = '2'): Promise<Transaction[]> {
  return request<any[]>(`/transactions/${enc(userId)}`).then(rows => rows.map(toTransaction));
}

export function getTransaction(userId: string, txnId: string): Promise<Transaction> {
  return request<any>(`/transactions/${enc(userId)}/${enc(txnId)}`).then(toTransaction);
}

export function createTransaction(payload: {
  title: string;
  amount: number;
  category: string;
  type: 'income' | 'expense';
  notes?: string;
  tags?: string[];
  transaction_date?: string;
  is_recurring?: boolean;
  recurring_frequency?: string;
}): Promise<Transaction> {
  return request<any>('/transactions', { method: 'POST', body: JSON.stringify(payload) }).then(toTransaction);
}

export function updateTransaction(id: string, payload: Record<string, any>) {
  return request<any>(`/transactions/${enc(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteTransaction(id: string, userId = '2') {
  return request<any>(`/transactions/${enc(id)}`, { method: 'DELETE' });
}

// ─── Analytics & Summary ────────────────────────────────────────────
export interface AnalyticsResponse {
  categoryBreakdown: { category: string; type: string; total: string; count: string }[];
  monthlyTrend: { month: string; income: string; expenses: string }[];
  topExpenses: { title: string; amount: string; category: string; transaction_date: string }[];
}

export function getAnalytics(userId = '2', period = 'month'): Promise<AnalyticsResponse> {
  return request<AnalyticsResponse>(`/transactions/analytics/${enc(userId)}?period=${enc(period)}`);
}

export function getSummary(userId = '2') {
  return request<any>(`/transactions/summary/${enc(userId)}`);
}

export function searchTransactions(userId: string, q: string): Promise<Transaction[]> {
  return request<any[]>(`/transactions/search/${enc(userId)}?q=${enc(q)}`).then(rows => rows.map(toTransaction));
}

export function detectRecurring(userId: string) {
  return request<any[]>(`/transactions/recurring/${enc(userId)}/detect`);
}

export function exportCsv(userId: string) {
  // CSV endpoint returns text, open in new tab
  window.open(`${API_BASE}/transactions/export/${enc(userId)}/csv`, '_blank');
}

// ─── Budgets ────────────────────────────────────────────────────────
export function getBudgets(userId = '2') {
  return request<any[]>(`/budgets/${enc(userId)}`);
}

export function getBudgetStatus(userId = '2', period = 'monthly') {
  return request<any[]>(`/budgets/status/${enc(userId)}?period=${enc(period)}`);
}

export function createBudget(payload: { category: string; amount: number; period?: string }) {
  return request<any>('/budgets', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateBudget(id: string, payload: Record<string, any>) {
  return request<any>(`/budgets/${enc(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteBudget(id: string) {
  return request<any>(`/budgets/${enc(id)}`, { method: 'DELETE' });
}

// ─── Preferences ───────────────────────────────────────────────────
export interface UserPreferences {
  theme?: 'light' | 'dark';
  currency?: string;
}

export function getPreferences(userId = '2') {
  return request<any>(`/preferences/${enc(userId)}`);
}

export function updatePreferences(userId: string, payload: UserPreferences) {
  return request<any>(`/preferences/${enc(userId)}`, { method: 'PUT', body: JSON.stringify(payload) });
}

// ─── Health ─────────────────────────────────────────────────────────
// ─── Debts ──────────────────────────────────────────────────────────
export function getDebts(userId = '2') {
  return request<any[]>(`/debts/${enc(userId)}`).then(rows =>
    rows.map(d => ({ ...d, type: d.type === 'i_owe' ? 'owe' : d.type === 'owed_to_me' ? 'owed' : d.type }))
  );
}
export function getDebtSummary(userId = '2') {
  return request<any>(`/debts/summary/${enc(userId)}`);
}
export function createDebt(payload: { person_name: string; amount: number; type: 'owe' | 'owed'; description?: string; due_date?: string }) {
  const mapped = { ...payload, type: payload.type === 'owe' ? 'i_owe' : 'owed_to_me' };
  return request<any>('/debts', { method: 'POST', body: JSON.stringify(mapped) });
}
export function updateDebt(id: string, payload: Record<string, any>) {
  return request<any>(`/debts/${enc(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
}
export function deleteDebt(id: string) {
  return request<any>(`/debts/${enc(id)}`, { method: 'DELETE' });
}

// ─── Savings Goals ──────────────────────────────────────────────────
export function getSavingsGoals(userId = '2') {
  return request<any[]>(`/savings/${enc(userId)}`).then(rows =>
    rows.map(g => ({ ...g, name: g.title || g.name }))
  );
}
export function createSavingsGoal(payload: { name: string; target_amount: number; current_amount?: number; deadline?: string }) {
  const mapped = { ...payload, title: payload.name };
  return request<any>('/savings', { method: 'POST', body: JSON.stringify(mapped) });
}
export function updateSavingsGoal(id: string, payload: Record<string, any>) {
  return request<any>(`/savings/${enc(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
}
export function addToSavingsGoal(id: string, amount: number) {
  return request<any>(`/savings/${enc(id)}/add`, { method: 'PATCH', body: JSON.stringify({ amount }) });
}
export function deleteSavingsGoal(id: string) {
  return request<any>(`/savings/${enc(id)}`, { method: 'DELETE' });
}

// ─── Recurring Bills ────────────────────────────────────────────────
export function getBills(userId = '2') {
  return request<any[]>(`/bills/${enc(userId)}`).then(rows =>
    rows.map(b => ({ ...b, name: b.title || b.name, frequency: b.recurring_frequency || b.frequency }))
  );
}
export function getUpcomingBills(userId = '2') {
  return request<any[]>(`/bills/upcoming/${enc(userId)}`).then(rows =>
    rows.map(b => ({ ...b, name: b.title || b.name, frequency: b.recurring_frequency || b.frequency }))
  );
}
export function createBill(payload: { name: string; amount: number; category?: string; due_date?: string; frequency?: string }) {
  const mapped = { ...payload, title: payload.name, is_recurring: !!payload.frequency, recurring_frequency: payload.frequency };
  return request<any>('/bills', { method: 'POST', body: JSON.stringify(mapped) });
}
export function updateBill(id: string, payload: Record<string, any>) {
  return request<any>(`/bills/${enc(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
}
export function deleteBill(id: string) {
  return request<any>(`/bills/${enc(id)}`, { method: 'DELETE' });
}

// ─── Health ─────────────────────────────────────────────────────────
export async function checkHealth() {
  const res = await fetch(`${ORIGIN || ''}/health`);
  return res.json();
}

// ─── Helpers ────────────────────────────────────────────────────────
function enc(v: string) {
  return encodeURIComponent(v);
}

const api = {
  getTransactions, getTransaction, createTransaction, updateTransaction, deleteTransaction,
  getAnalytics, getSummary, searchTransactions, detectRecurring, exportCsv,
  getBudgets, getBudgetStatus, createBudget, updateBudget, deleteBudget,
  getPreferences, updatePreferences,
  getDebts, getDebtSummary, createDebt, updateDebt, deleteDebt,
  getSavingsGoals, createSavingsGoal, updateSavingsGoal, addToSavingsGoal, deleteSavingsGoal,
  getBills, getUpcomingBills, createBill, updateBill, deleteBill,
  checkHealth,
};
export default api;
