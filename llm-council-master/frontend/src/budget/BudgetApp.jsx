import { useEffect, useMemo, useState } from 'react';
import { budgetApi } from './budgetApi';
import './BudgetApp.css';

function yyyyMm(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function yyyyMmDd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function centsToDollars(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Number(cents) || 0);
  const dollars = (abs / 100).toFixed(2);
  return `${sign}$${dollars}`;
}

function dollarsToString(v) {
  // Keep user input as string; backend parses Decimal.
  const s = String(v ?? '').trim();
  return s;
}

export default function BudgetApp() {
  const [month, setMonth] = useState(() => yyyyMm(new Date()));
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const [txDate, setTxDate] = useState(() => yyyyMmDd(new Date()));
  const [txType, setTxType] = useState('expense');
  const [txCategory, setTxCategory] = useState('Food');
  const [txDescription, setTxDescription] = useState('');
  const [txAmount, setTxAmount] = useState('');

  const [budgetCategory, setBudgetCategory] = useState('Food');
  const [budgetLimit, setBudgetLimit] = useState('');

  const categories = useMemo(() => {
    const set = new Set();
    for (const t of transactions) set.add(t.category || 'Uncategorized');
    for (const b of budgets) set.add(b.category || 'Uncategorized');
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [transactions, budgets]);

  useEffect(() => {
    // Keep forms in the selected month by default.
    if (txDate && !String(txDate).startsWith(month)) {
      setTxDate(`${month}-01`);
    }
  }, [month]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAll = async () => {
    setError(null);
    setIsBusy(true);
    try {
      const [txRes, bRes, sRes] = await Promise.all([
        budgetApi.listTransactions(month),
        budgetApi.listBudgets(month),
        budgetApi.monthSummary(month),
      ]);
      setTransactions(txRes.transactions || []);
      setBudgets(bRes.budgets || []);
      setSummary(sRes || null);
    } catch (e) {
      setError(e?.message || String(e));
    } finally {
      setIsBusy(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [month]); // eslint-disable-line react-hooks/exhaustive-deps

  const onAddTransaction = async (e) => {
    e.preventDefault();
    if (isBusy) return;
    setError(null);
    setIsBusy(true);
    try {
      await budgetApi.createTransaction({
        date: txDate,
        type: txType,
        category: txCategory,
        description: txDescription,
        amount: dollarsToString(txAmount),
      });
      setTxDescription('');
      setTxAmount('');
      await loadAll();
    } catch (e2) {
      setError(e2?.message || String(e2));
    } finally {
      setIsBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (isBusy) return;
    setError(null);
    setIsBusy(true);
    try {
      await budgetApi.deleteTransaction(id);
      await loadAll();
    } catch (e) {
      setError(e?.message || String(e));
    } finally {
      setIsBusy(false);
    }
  };

  const onSaveBudget = async (e) => {
    e.preventDefault();
    if (isBusy) return;
    setError(null);
    setIsBusy(true);
    try {
      await budgetApi.upsertBudget({
        month,
        category: budgetCategory,
        limit: dollarsToString(budgetLimit),
      });
      setBudgetLimit('');
      await loadAll();
    } catch (e2) {
      setError(e2?.message || String(e2));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="budget-app">
      <div className="budget-header">
        <div className="budget-title">
          <h1>Budget Tracker</h1>
          <p>Local-first monthly tracking (income, expenses, budgets).</p>
        </div>

        <div className="month-picker">
          <label>
            Month
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              disabled={isBusy}
            />
          </label>
          <button className="ghost" onClick={loadAll} disabled={isBusy}>
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="budget-error">Error: {error}</div>}

      <div className="cards">
        <div className="card">
          <div className="card-label">Income</div>
          <div className="card-value">
            {summary ? centsToDollars(summary.income_cents) : '...'}
          </div>
        </div>
        <div className="card">
          <div className="card-label">Expenses</div>
          <div className="card-value">
            {summary ? centsToDollars(summary.expense_cents) : '...'}
          </div>
        </div>
        <div className="card">
          <div className="card-label">Net</div>
          <div className="card-value">
            {summary ? centsToDollars(summary.net_cents) : '...'}
          </div>
        </div>
      </div>

      <div className="grid">
        <section className="panel">
          <h2>Add Transaction</h2>
          <form className="form" onSubmit={onAddTransaction}>
            <div className="row">
              <label>
                Date
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  disabled={isBusy}
                />
              </label>
              <label>
                Type
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value)}
                  disabled={isBusy}
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </label>
            </div>

            <div className="row">
              <label>
                Category
                <input
                  value={txCategory}
                  onChange={(e) => {
                    setTxCategory(e.target.value);
                    setBudgetCategory(e.target.value);
                  }}
                  list="categoryList"
                  placeholder="e.g. Food"
                  disabled={isBusy}
                />
              </label>
              <label>
                Amount
                <input
                  inputMode="decimal"
                  placeholder="12.34"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  disabled={isBusy}
                />
              </label>
            </div>

            <label>
              Description
              <input
                value={txDescription}
                onChange={(e) => setTxDescription(e.target.value)}
                placeholder="Optional note"
                disabled={isBusy}
              />
            </label>

            <button type="submit" disabled={isBusy}>
              Add
            </button>
          </form>
          <datalist id="categoryList">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </section>

        <section className="panel">
          <h2>Budgets</h2>
          <form className="form" onSubmit={onSaveBudget}>
            <div className="row">
              <label>
                Category
                <input
                  value={budgetCategory}
                  onChange={(e) => setBudgetCategory(e.target.value)}
                  list="categoryList"
                  placeholder="e.g. Food"
                  disabled={isBusy}
                />
              </label>
              <label>
                Monthly Limit
                <input
                  inputMode="decimal"
                  placeholder="250.00"
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  disabled={isBusy}
                />
              </label>
            </div>
            <button type="submit" disabled={isBusy}>
              Save Budget
            </button>
          </form>

          <div className="budget-list">
            {summary?.budget_status?.length ? (
              summary.budget_status.map((b) => {
                const limit = Number(b.limit_cents || 0);
                const usedPct = b.percent_used ?? null;
                const barPct = limit ? Math.min(100, Math.max(0, usedPct)) : 0;
                return (
                  <div key={b.category} className="budget-item">
                    <div className="budget-item-top">
                      <div className="budget-cat">{b.category}</div>
                      <div className="budget-nums">
                        {centsToDollars(b.spent_cents)} / {centsToDollars(b.limit_cents)}
                      </div>
                    </div>
                    <div className="budget-bar">
                      <div
                        className={`budget-bar-fill ${
                          usedPct !== null && usedPct >= 100 ? 'over' : ''
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <div className="budget-item-bottom">
                      {b.remaining_cents === null ? (
                        <span className="muted">No budget set</span>
                      ) : b.remaining_cents >= 0 ? (
                        <span className="ok">
                          Remaining: {centsToDollars(b.remaining_cents)}
                        </span>
                      ) : (
                        <span className="bad">
                          Over by: {centsToDollars(-b.remaining_cents)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="muted">No spending yet for this month.</div>
            )}
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Transactions</h2>
          <div className="muted">{transactions.length} total</div>
        </div>

        <div className="table-wrap">
          <table className="tx-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th className="right">Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td>{t.date}</td>
                  <td>{t.category}</td>
                  <td className="desc">{t.description}</td>
                  <td className={`right ${t.amount_cents < 0 ? 'neg' : 'pos'}`}>
                    {centsToDollars(t.amount_cents)}
                  </td>
                  <td className="right">
                    <button
                      className="danger"
                      onClick={() => onDelete(t.id)}
                      disabled={isBusy}
                      title="Delete"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">
                    No transactions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

