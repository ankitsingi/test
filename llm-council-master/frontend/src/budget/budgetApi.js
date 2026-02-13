const API_BASE = 'http://localhost:8001';

export const budgetApi = {
  async listTransactions(month) {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    const res = await fetch(`${API_BASE}/api/budget/transactions${qs}`);
    if (!res.ok) throw new Error('Failed to list transactions');
    return res.json();
  },

  async createTransaction(tx) {
    const res = await fetch(`${API_BASE}/api/budget/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tx),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || 'Failed to create transaction');
    }
    return res.json();
  },

  async deleteTransaction(id) {
    const res = await fetch(`${API_BASE}/api/budget/transactions/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete transaction');
    return res.json();
  },

  async listBudgets(month) {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    const res = await fetch(`${API_BASE}/api/budget/budgets${qs}`);
    if (!res.ok) throw new Error('Failed to list budgets');
    return res.json();
  },

  async upsertBudget(budget) {
    const res = await fetch(`${API_BASE}/api/budget/budgets`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(budget),
    });
    if (!res.ok) throw new Error('Failed to save budget');
    return res.json();
  },

  async monthSummary(month) {
    const res = await fetch(
      `${API_BASE}/api/budget/summary?month=${encodeURIComponent(month)}`
    );
    if (!res.ok) throw new Error('Failed to load summary');
    return res.json();
  },
};

