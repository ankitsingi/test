#!/usr/bin/env python3
"""
Analyze `ledger-HRW115.xlsx` and produce per-security totals.

Important: This XLSX is a cash ledger (debit/credit postings). It does not contain
trade-wise buy/sell price+quantity per stock, so it cannot produce true realized
P&L by stock. Instead, this script aggregates the ledger *rows that explicitly
mention a security* (e.g. DP charges for sale of a scrip, buyback credits).
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
import zipfile
from collections import defaultdict
from dataclasses import dataclass
from typing import Callable, Iterable, Optional
from xml.etree import ElementTree as ET


NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def _col_to_idx(col: str) -> int:
    n = 0
    for ch in col:
        n = n * 26 + (ord(ch) - 64)
    return n - 1


_CELL_REF_RE = re.compile(r"^([A-Z]+)(\d+)$")


def _parse_cell_ref(ref: str) -> tuple[int, int]:
    match = _CELL_REF_RE.match(ref)
    if not match:
        raise ValueError(f"Unexpected cell ref: {ref!r}")
    col_letters, row_s = match.groups()
    col = 0
    for ch in col_letters:
        col = col * 26 + (ord(ch) - 64)
    return col - 1, int(row_s)


def _to_float(value: object) -> float:
    if value is None:
        return 0.0
    text = str(value).strip()
    if not text:
        return 0.0
    try:
        return float(text)
    except ValueError:
        return 0.0


def _read_shared_strings(z: zipfile.ZipFile) -> list[str]:
    root = ET.fromstring(z.read("xl/sharedStrings.xml"))
    out: list[str] = []
    for si in root.findall("m:si", NS):
        # shared strings can contain multiple runs <r><t>...</t></r>
        out.append("".join((t.text or "") for t in si.findall(".//m:t", NS)))
    return out


def _read_sheet_cells(z: zipfile.ZipFile, shared_strings: list[str]) -> dict[tuple[int, int], str]:
    sheet = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
    cells: dict[tuple[int, int], str] = {}

    for c in sheet.findall(".//m:sheetData/m:row/m:c", NS):
        ref = c.attrib.get("r")
        if not ref:
            continue

        col, row = _parse_cell_ref(ref)
        cell_type = c.attrib.get("t")
        v = c.find("m:v", NS)

        if v is None or v.text is None:
            value = ""
        elif cell_type == "s":
            try:
                value = shared_strings[int(v.text)]
            except Exception:
                value = v.text
        else:
            value = v.text

        cells[(row, col)] = value

    return cells


@dataclass(frozen=True)
class LedgerRow:
    row_num: int
    particulars: str
    posting_date: str
    debit: float
    credit: float

    @property
    def net(self) -> float:
        # cash inflow positive, outflow negative
        return self.credit - self.debit


def _iter_ledger_rows(cells: dict[tuple[int, int], str]) -> Iterable[LedgerRow]:
    # Based on the observed header row:
    # B=Particulars, C=Posting Date, F=Debit, G=Credit
    col_part = _col_to_idx("B")
    col_date = _col_to_idx("C")
    col_debit = _col_to_idx("F")
    col_credit = _col_to_idx("G")

    # The defined filter range in workbook.xml is B15:H767; however, we iterate
    # a bit beyond to be safe.
    for row in range(16, 5000):
        particulars = cells.get((row, col_part), "").strip()
        if not particulars:
            continue
        posting_date = cells.get((row, col_date), "").strip()
        debit = _to_float(cells.get((row, col_debit), ""))
        credit = _to_float(cells.get((row, col_credit), ""))
        yield LedgerRow(
            row_num=row,
            particulars=particulars,
            posting_date=posting_date,
            debit=debit,
            credit=credit,
        )


SecurityExtractor = Callable[[str], Optional[tuple[str, str]]]


def _build_extractors(include_gsecs: bool) -> list[SecurityExtractor]:
    dp_sale_re = re.compile(r"DP Charges for Sale of\s+([A-Z0-9-]+)\b")
    buyback_credit_re = re.compile(r"Buyback amount credit for\s+(.+?)\s+for\s+settlement", re.I)
    buyback_order_re = re.compile(r"Buyback Order Placement charge for\s+(.+)$", re.I)

    extractors: list[SecurityExtractor] = []

    def dp_sale(text: str) -> Optional[tuple[str, str]]:
        m = dp_sale_re.search(text)
        if not m:
            return None
        return (m.group(1).strip(), "dp_charge_sale")

    def buyback_credit(text: str) -> Optional[tuple[str, str]]:
        m = buyback_credit_re.search(text)
        if not m:
            return None
        return (m.group(1).strip(), "buyback_credit")

    def buyback_order(text: str) -> Optional[tuple[str, str]]:
        m = buyback_order_re.search(text)
        if not m:
            return None
        return (m.group(1).strip(), "buyback_order_charge")

    extractors.extend([dp_sale, buyback_credit, buyback_order])

    if include_gsecs:
        gsec_re = re.compile(r"Difference in Government securities purchase price reversed-\s*([A-Z0-9]+)$", re.I)

        def gsec(text: str) -> Optional[tuple[str, str]]:
            m = gsec_re.search(text)
            if not m:
                return None
            return (m.group(1).strip(), "gsec_diff_reversal")

        extractors.append(gsec)

    return extractors


def _extract_security(extractors: list[SecurityExtractor], particulars: str) -> Optional[tuple[str, str]]:
    for ex in extractors:
        res = ex(particulars)
        if res is not None:
            return res
    return None


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Aggregate ledger rows that mention a security (DP charges, buybacks).")
    parser.add_argument(
        "xlsx",
        nargs="?",
        default="ledger-HRW115.xlsx",
        help="Path to the ledger XLSX (default: ledger-HRW115.xlsx).",
    )
    parser.add_argument(
        "--out",
        default=None,
        help="Output CSV path (default: <xlsx>_cash_impact_by_security.csv).",
    )
    parser.add_argument(
        "--include-gsecs",
        action="store_true",
        help="Include government-security reversal lines as their own 'security'.",
    )
    parser.add_argument(
        "--min-abs-net",
        type=float,
        default=0.0,
        help="Only write rows with |net| >= this value (default: 0).",
    )
    args = parser.parse_args(argv)

    out_path = args.out
    if out_path is None:
        out_path = re.sub(r"\.xlsx$", "", args.xlsx, flags=re.I) + "_cash_impact_by_security.csv"

    try:
        with zipfile.ZipFile(args.xlsx) as z:
            shared = _read_shared_strings(z)
            cells = _read_sheet_cells(z, shared)
    except FileNotFoundError:
        print(f"File not found: {args.xlsx}", file=sys.stderr)
        return 2
    except Exception as e:
        print(f"Failed to read XLSX: {e}", file=sys.stderr)
        return 2

    extractors = _build_extractors(include_gsecs=args.include_gsecs)

    agg = defaultdict(lambda: {"debit": 0.0, "credit": 0.0, "net": 0.0, "count": 0, "kinds": set()})
    matched_rows: list[tuple[str, str, LedgerRow]] = []

    for row in _iter_ledger_rows(cells):
        sec = _extract_security(extractors, row.particulars)
        if sec is None:
            continue
        security, kind = sec

        rec = agg[security]
        rec["debit"] += row.debit
        rec["credit"] += row.credit
        rec["net"] += row.net
        rec["count"] += 1
        rec["kinds"].add(kind)
        matched_rows.append((security, kind, row))

    # Write summary CSV
    with open(out_path, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["security", "debit_total", "credit_total", "net_total", "row_count", "kinds"])
        for security, rec in sorted(agg.items(), key=lambda kv: kv[1]["net"], reverse=True):
            if abs(rec["net"]) < args.min_abs_net:
                continue
            writer.writerow(
                [
                    security,
                    f"{rec['debit']:.2f}",
                    f"{rec['credit']:.2f}",
                    f"{rec['net']:.2f}",
                    rec["count"],
                    ";".join(sorted(rec["kinds"])),
                ]
            )

    # Print a short console summary
    by_net = sorted(((k, v["net"]) for k, v in agg.items()), key=lambda t: t[1], reverse=True)
    print(f"Wrote: {out_path}")
    print(f"Securities matched: {len(by_net)}")
    if by_net:
        top = by_net[:10]
        bottom = list(reversed(by_net[-10:]))
        print("\nTop net inflows (credit - debit):")
        for k, net in top:
            print(f"  {k}: {net:.2f}")
        print("\nTop net outflows (credit - debit):")
        for k, net in bottom:
            print(f"  {k}: {net:.2f}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
