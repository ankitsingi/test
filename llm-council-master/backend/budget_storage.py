"""JSON-based storage for a simple budget tracker."""

from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


DATA_DIR = "data/budget"
DATA_FILE = "budget.json"


def _ensure_data_dir() -> None:
    Path(DATA_DIR).mkdir(parents=True, exist_ok=True)


def _data_path() -> str:
    return os.path.join(DATA_DIR, DATA_FILE)


def _load() -> Dict[str, Any]:
    _ensure_data_dir()
    path = _data_path()
    if not os.path.exists(path):
        data = {"transactions": [], "budgets": []}
        with open(path, "w") as f:
            json.dump(data, f, indent=2)
        return data

    with open(path, "r") as f:
        data = json.load(f)
    data.setdefault("transactions", [])
    data.setdefault("budgets", [])
    return data


def _save(data: Dict[str, Any]) -> None:
    _ensure_data_dir()
    with open(_data_path(), "w") as f:
        json.dump(data, f, indent=2)


def list_transactions(month: Optional[str] = None) -> List[Dict[str, Any]]:
    data = _load()
    txs = data["transactions"]
    if month:
        txs = [t for t in txs if str(t.get("date", "")).startswith(month)]
    # Newest first (by date, then created_at).
    return sorted(
        txs,
        key=lambda t: (t.get("date", ""), t.get("created_at", "")),
        reverse=True,
    )


def add_transaction(tx: Dict[str, Any]) -> Dict[str, Any]:
    data = _load()
    data["transactions"].append(tx)
    _save(data)
    return tx


def delete_transaction(transaction_id: str) -> bool:
    data = _load()
    before = len(data["transactions"])
    data["transactions"] = [t for t in data["transactions"] if t.get("id") != transaction_id]
    after = len(data["transactions"])
    if after != before:
        _save(data)
        return True
    return False


def list_budgets(month: Optional[str] = None) -> List[Dict[str, Any]]:
    data = _load()
    budgets = data["budgets"]
    if month:
        budgets = [b for b in budgets if b.get("month") == month]
    return sorted(budgets, key=lambda b: (b.get("month", ""), b.get("category", "")))


def upsert_budget(month: str, category: str, limit_cents: int) -> Dict[str, Any]:
    data = _load()
    budgets = data["budgets"]

    for b in budgets:
        if b.get("month") == month and b.get("category") == category:
            b["limit_cents"] = limit_cents
            b["updated_at"] = datetime.utcnow().isoformat()
            _save(data)
            return b

    budget = {
        "month": month,
        "category": category,
        "limit_cents": limit_cents,
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat(),
    }
    budgets.append(budget)
    _save(data)
    return budget


def month_summary(month: str) -> Dict[str, Any]:
    txs = list_transactions(month=month)

    income_cents = 0
    expense_cents = 0
    by_category: Dict[str, int] = {}

    for t in txs:
        cents = int(t.get("amount_cents") or 0)
        if cents >= 0:
            income_cents += cents
        else:
            expense_cents += -cents
            cat = t.get("category") or "Uncategorized"
            by_category[cat] = by_category.get(cat, 0) + (-cents)

    budgets = list_budgets(month=month)
    budget_map = {b["category"]: int(b.get("limit_cents") or 0) for b in budgets}

    budget_status = []
    categories = sorted(set(list(by_category.keys()) + list(budget_map.keys())))
    for cat in categories:
        spent = int(by_category.get(cat, 0))
        limit_ = int(budget_map.get(cat, 0))
        remaining = limit_ - spent if limit_ else None
        pct = (spent / limit_ * 100.0) if limit_ else None
        budget_status.append(
            {
                "category": cat,
                "spent_cents": spent,
                "limit_cents": limit_,
                "remaining_cents": remaining,
                "percent_used": round(pct, 2) if pct is not None else None,
            }
        )

    return {
        "month": month,
        "income_cents": income_cents,
        "expense_cents": expense_cents,
        "net_cents": income_cents - expense_cents,
        "spend_by_category_cents": by_category,
        "budget_status": budget_status,
    }

