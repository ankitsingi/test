from __future__ import annotations

import re
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple
from xml.etree import ElementTree as ET


_CELL_REF_RE = re.compile(r"^([A-Z]+)([0-9]+)$")


def _col_letters_to_index(letters: str) -> int:
    value = 0
    for ch in letters:
        value = value * 26 + (ord(ch) - ord("A") + 1)
    return value


def _parse_cell_ref(ref: str) -> Tuple[int, int]:
    m = _CELL_REF_RE.match(ref)
    if not m:
        raise ValueError(f"Unsupported cell reference: {ref!r}")
    col_letters, row_str = m.groups()
    return int(row_str), _col_letters_to_index(col_letters)


def _xml(root_bytes: bytes) -> ET.Element:
    return ET.fromstring(root_bytes)


def _text_all(si_elem: ET.Element) -> str:
    # sharedStrings can store text as <t> or as rich text runs <r><t>...</t></r>
    parts: List[str] = []
    for t in si_elem.findall(".//{*}t"):
        if t.text:
            parts.append(t.text)
    return "".join(parts)


def _read_shared_strings(z: zipfile.ZipFile) -> List[str]:
    try:
        data = z.read("xl/sharedStrings.xml")
    except KeyError:
        return []
    root = _xml(data)
    strings: List[str] = []
    for si in root.findall(".//{*}si"):
        strings.append(_text_all(si))
    return strings


def _workbook_sheet_info(z: zipfile.ZipFile) -> List[Tuple[str, str]]:
    """
    Returns a list of (sheet_name, rel_id) in workbook order.
    """
    wb = _xml(z.read("xl/workbook.xml"))
    sheets = []
    for sheet in wb.findall(".//{*}sheets/{*}sheet"):
        name = sheet.attrib.get("name", "")
        rel_id = sheet.attrib.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id", "")
        sheets.append((name, rel_id))
    return sheets


def _workbook_relationships(z: zipfile.ZipFile) -> Dict[str, str]:
    rels = _xml(z.read("xl/_rels/workbook.xml.rels"))
    out: Dict[str, str] = {}
    for rel in rels.findall(".//{*}Relationship"):
        rid = rel.attrib.get("Id", "")
        target = rel.attrib.get("Target", "")
        if rid and target:
            # Targets are usually like "worksheets/sheet1.xml"
            out[rid] = "xl/" + target.lstrip("/")
    return out


def _cell_value(cell: ET.Element, shared_strings: List[str]) -> Any:
    cell_type = cell.attrib.get("t")
    v = cell.find("{*}v")
    if cell_type == "s":
        if v is None or v.text is None:
            return ""
        idx = int(v.text)
        return shared_strings[idx] if 0 <= idx < len(shared_strings) else ""
    if cell_type == "b":
        return bool(int(v.text)) if v is not None and v.text else False
    if cell_type in ("str", "inlineStr"):
        # inlineStr uses <is><t>...</t></is>
        is_elem = cell.find("{*}is")
        if is_elem is not None:
            t = _text_all(is_elem)
            return t
        return v.text if v is not None and v.text is not None else ""
    # default is numeric (or empty)
    if v is None or v.text is None or v.text == "":
        return ""
    text = v.text
    try:
        if "." in text or "E" in text or "e" in text:
            return float(text)
        return int(text)
    except ValueError:
        return text


def read_xlsx_tables(path: str | Path) -> Dict[str, List[List[Any]]]:
    """
    Minimal XLSX reader using only the standard library.
    Produces dense row-major tables (1-indexed rows/cols become 0-indexed lists).
    """
    path = Path(path)
    with zipfile.ZipFile(path, "r") as z:
        shared = _read_shared_strings(z)
        sheets = _workbook_sheet_info(z)
        rels = _workbook_relationships(z)

        out: Dict[str, List[List[Any]]] = {}
        for sheet_name, rel_id in sheets:
            sheet_path = rels.get(rel_id)
            if not sheet_path:
                continue
            root = _xml(z.read(sheet_path))
            sheet_data = root.find(".//{*}sheetData")
            if sheet_data is None:
                out[sheet_name] = []
                continue

            # collect sparse (row, col) -> value
            cells: Dict[Tuple[int, int], Any] = {}
            max_row = 0
            max_col = 0
            for c in sheet_data.findall(".//{*}c"):
                ref = c.attrib.get("r")
                if not ref:
                    continue
                row_i, col_i = _parse_cell_ref(ref)
                value = _cell_value(c, shared)
                if value == "":
                    continue
                cells[(row_i, col_i)] = value
                if row_i > max_row:
                    max_row = row_i
                if col_i > max_col:
                    max_col = col_i

            table: List[List[Any]] = []
            for r in range(1, max_row + 1):
                row: List[Any] = []
                for col in range(1, max_col + 1):
                    row.append(cells.get((r, col), ""))
                table.append(row)
            out[sheet_name] = table
        return out


@dataclass(frozen=True)
class HeaderMatch:
    header_row_index: int  # 0-based index in the table
    columns: Dict[str, int]  # normalized header name -> 0-based column index


def _norm_header(value: Any) -> str:
    if not isinstance(value, str):
        return ""
    return re.sub(r"[^a-z0-9]+", " ", value.strip().lower()).strip()


def find_header_row(
    table: List[List[Any]],
    required_any: Iterable[str],
    max_scan_rows: int = 80,
) -> Optional[HeaderMatch]:
    """
    Heuristic: scan early rows for a row that contains at least one of required_any headers.
    """
    required_any_norm = {_norm_header(x) for x in required_any}
    best: Optional[HeaderMatch] = None
    for i, row in enumerate(table[:max_scan_rows]):
        cols: Dict[str, int] = {}
        for j, v in enumerate(row):
            n = _norm_header(v)
            if n:
                cols[n] = j
        if not cols:
            continue
        if required_any_norm.isdisjoint(cols.keys()):
            continue
        # Prefer rows with more populated string headers
        score = len(cols)
        if best is None or score > len(best.columns):
            best = HeaderMatch(header_row_index=i, columns=cols)
    return best

