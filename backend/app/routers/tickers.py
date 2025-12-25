# backend/app/routers/tickers.py
from fastapi import APIRouter, Query, HTTPException
from typing import Optional
from pathlib import Path
from datetime import datetime
import csv

from ..services.symbols import symbol_store, DATA_PATH

router = APIRouter(prefix="/tickers", tags=["tickers"])

@router.get("/suggest")
def suggest_tickers(q: str = Query(..., min_length=1), limit: int = Query(10, ge=1, le=50)):
    return symbol_store.suggest(q, limit)

@router.get("/last-refresh")
def last_refresh():
    try:
        mtime = DATA_PATH.stat().st_mtime
        return {"path": str(DATA_PATH), "last_modified": datetime.fromtimestamp(mtime).isoformat()}
    except FileNotFoundError:
        return {"path": str(DATA_PATH), "last_modified": None}

# ---- Nightly refresh helper ----
def rebuild_symbols_csv(rows):
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    with DATA_PATH.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["symbol", "name", "exchange"])
        writer.writeheader()
        for r in rows:
            writer.writerow({
                "symbol": r.get("symbol", "").upper(),
                "name": r.get("name", ""),
                "exchange": r.get("exchange", "")
            })


@router.post("/ingest")
def ingest_symbols():
    pass

@router.post("/refresh")
def refresh_symbols():
    """
    Rebuild symbols_us.csv from local sources.
    Replace the 'rows' assembly below with your own local sources:
    - Your DB 'stocks' table (distinct symbols + names + exchange)
    - Any local CSVs you maintain (e.g., sp500.csv, nasdaq100.csv)
    No internet calls here.
    """
    # EXAMPLE: Pull from your DB and any local CSVs (pseudo-logic)
    rows = []

    # 1) From your DB (example using SQLAlchemy; replace with your models)
    try:
        # from app.database import SessionLocal
        # from app import models
        # db = SessionLocal()
        # for s in db.query(models.Stock).all():
        #     rows.append({"symbol": s.symbol, "name": getattr(s, "name", "") or "", "exchange": "LOCAL"})
        pass
    except Exception:
        pass

    # 2) Merge with another local CSV you maintain (optional)
    # from pathlib import Path
    # extra = Path(__file__).resolve().parents[2] / "app" / "data" / "extra_symbols.csv"
    # if extra.exists():
    #     import csv
    #     with extra.open("r", encoding="utf-8") as f:
    #         r = csv.DictReader(f)
    #         for row in r:
    #             rows.append({"symbol": row["symbol"], "name": row.get("name",""), "exchange": row.get("exchange","")})

    # 3) Ensure base file exists—if nothing new, keep current content
    if not rows and DATA_PATH.exists():
        return {"status": "no-op", "message": "No local sources configured; kept existing CSV."}

    # 4) De-duplicate by symbol
    uniq = {}
    for r in rows:
        sym = (r.get("symbol") or "").upper()
        if not sym:
            continue
        uniq[sym] = {"symbol": sym, "name": r.get("name", ""), "exchange": r.get("exchange", "")}

    if not uniq:
        # Keep existing if no data available
        return {"status": "no-op", "message": "No rows collected from local sources."}

    rebuild_symbols_csv(list(uniq.values()))
    # Reload in-memory cache immediately
    symbol_store._load()

    return {"status": "ok", "count": len(uniq), "path": str(DATA_PATH)}
