# backend/app/services/symbols.py
from __future__ import annotations
from dataclasses import dataclass
from pathlib import Path
from typing import List, Dict, Optional
import csv
import time

try:
    from rapidfuzz import process, fuzz
    HAVE_RAPID = True
except Exception:
    HAVE_RAPID = False

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "symbols_us.csv"

@dataclass
class SymbolRow:
    symbol: str
    name: str
    exchange: str

class SymbolStore:
    def __init__(self, csv_path: Path = DATA_PATH):
        self.csv_path = csv_path
        self._rows: List[SymbolRow] = []
        self._mtime: Optional[float] = None
        self._load()

    def _load(self):
        self._rows = []
        if not self.csv_path.exists():
            self._mtime = None
            return
        with self.csv_path.open("r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                sym = (row.get("symbol") or "").strip().upper()
                if not sym:
                    continue
                self._rows.append(SymbolRow(
                    symbol=sym,
                    name=(row.get("name") or "").strip(),
                    exchange=(row.get("exchange") or "").strip(),
                ))
        self._mtime = self.csv_path.stat().st_mtime

    def _reload_if_changed(self):
        try:
            mtime = self.csv_path.stat().st_mtime
        except FileNotFoundError:
            mtime = None
        if mtime != self._mtime:
            self._load()

    def suggest(self, q: str, limit: int = 10) -> Dict:
        self._reload_if_changed()
        q = (q or "").upper().strip()
        if not q:
            return {"query": q, "count": 0, "results": [], "source": "local"}

        if HAVE_RAPID and self._rows:
            # Build choices "SYMBOL|Name" but return original triples
            choices = [f"{r.symbol}|{r.name}" for r in self._rows]
            matches = process.extract(q, choices, scorer=fuzz.WRatio, limit=limit)
            out = []
            for _, score, idx in matches:
                r = self._rows[idx]
                out.append({
                    "symbol": r.symbol,
                    "name": r.name,
                    "exchange": r.exchange,
                    "score": int(score)
                })
            return {"query": q, "count": len(out), "results": out, "source": "local"}
        else:
            # Simple prefix fallback if rapidfuzz unavailable
            pref = [r for r in self._rows if r.symbol.startswith(q)]
            pref = pref[:limit]
            out = [{"symbol": r.symbol, "name": r.name, "exchange": r.exchange} for r in pref]
            return {"query": q, "count": len(out), "results": out, "source": "local"}

# Singleton store
symbol_store = SymbolStore()
