"""Money helpers (avoid float math)."""

from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP


def decimal_to_cents(amount: Decimal) -> int:
    # Quantize to cents and convert to int cents.
    q = amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return int(q * 100)

