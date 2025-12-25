# backend/app/services/price_fetcher.py
import requests
import yfinance as yf
from sqlalchemy.orm import Session
from .. import models, crud
from datetime import date, timedelta
import time
import pandas as pd
import os
from ..database import SessionLocal
from concurrent.futures import ThreadPoolExecutor, wait
from sqlalchemy.orm import Session

from ..models import Etf

API_KEY = "GV49BB8S8NZKQH91"
BASE_URL = "https://www.alphavantage.co/query"

def fetch_and_store_prices():
    #db = SessionLocal()
    db = None
    print("Got the DB connection")
    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [
            executor.submit(fetch_and_store_stock_prices, db),
            executor.submit(fetch_and_store_etf_prices, db),
        ]
    wait(futures)
    # fetch_and_store_stock_prices(db)
    # fetch_and_store_etf_prices(db)

def fetch_and_store_stock_prices(db: Session):
    global start_date
    print("Starting daily price fetch for Stocks...")
    if db is None:
        print("Creating db object")
        db = SessionLocal()
    try:
        stocks = crud.get_stocks(db)
        if not stocks:
            print("No stocks in the database to fetch.")
            return
        print("Now fetching the Prices")
        fetch_from_inception = os.getenv("FETCH_FROM_INCEPTION")
        lookback_days = int(os.getenv("LOOKBACK_DAYS"))
        if fetch_from_inception == 'False':
            start_date = date.today() - timedelta(days=lookback_days)

        for stock in stocks:
            start_date = stock.inception_date or start_date
            data = yf.download(
                stock.symbol,
                start=start_date,
                end=date.today(),
                group_by="ticker",
                auto_adjust=False
            )
            if data.empty:
                print(f"No data found for {stock.symbol}")
                continue

            if not isinstance(data.columns, pd.MultiIndex):
                df = data.dropna()
            else:
                df = data[stock.symbol].dropna()

            for index, row in df.iterrows():
                open_price = float(row.get("Open", row.get("Close", 0)))
                close_price = float(row.get("Close", row.get("Open", 0)))
                market_date = index.date()

                # --- Data Integrity Check (Merge Logic) ---
                existing_price = db.query(models.DailyPrice).filter_by(
                    stock_id=stock.id,
                    date=market_date
                ).first()

                if not existing_price:
                    price_data = {
                        "stock_id": stock.id,
                        "date": market_date,
                        "open_price": open_price,
                        "close_price": close_price
                    }
                    #print(price_data)
                    crud.create_daily_price(db, price_data)
                    print(f"Stored price for {stock.symbol} on {market_date}")

        print("Daily price fetch completed.")
    finally:
        db.close()


def fetch_and_store_prices_intraday(db: Session):
    print("Starting daily price fetch...")
    stocks = crud.get_stocks(db)
    if not stocks:
        print("No stocks in the database to fetch.")
        return
    start_date = date.today()
    for stock in stocks:
        data = yf.download(
            stock.symbol,
            start=start_date,
            period='1d',
            interval='1d',
            auto_adjust=False
        )
        if data.empty:
            print(f"No data found for {stock.symbol}")
            continue

        df = data.dropna()

        for index, row in df.iterrows():
            val = row.get("Open", row.get("Close", 0))
            if isinstance(val, pd.Series):
                val = val.iloc[0]
            open_price = float(val)

            val = row.get("Close", row.get("Open", 0))
            if isinstance(val, pd.Series):
                val = val.iloc[0]
            close_price = float(val)

            market_date = index.date()
            stock_id = stock.id
            # --- Data Integrity Check (Merge Logic) ---
            existing_price = db.query(models.DailyPrice).filter_by(
                stock_id=stock.id,
                date=market_date
            ).first()

            if existing_price:
               crud.delete_daily_price(db, stock_id, market_date)

            price_data = {
                "stock_id": stock_id,
                "date": market_date,
                "open_price": open_price,
                "close_price": close_price
            }
            #print(price_data)
            crud.create_daily_price(db, price_data)
            print(f"Stored price for {stock.symbol} on {market_date}")

    print("Daily price fetch completed.")


def fetch_and_store_etf_prices_old(db: Session):
    global start_date
    if db is None:
        print("Creating db object")
        db = SessionLocal()
    print("Got the DB connection")
    try:
        print("Starting daily price fetch for Etfs...")
        etfs = crud.get_etfs(db)
        if not etfs:
            print("No ETFs in the database to fetch.")
            return
        fetch_from_inception = os.getenv("FETCH_FROM_INCEPTION")
        lookback_days = int(os.getenv("LOOKBACK_DAYS"))
        if fetch_from_inception == 'False':
            start_date = date.today() - timedelta(days=lookback_days)

        for etf in etfs:
            print("Now fetching the Prices for ", etf.symbol)
            start_date = etf.inception_date or start_date

            data = yf.download(
                etf.symbol,
                start=start_date,
                end=date.today() - timedelta(days=1),
                group_by="ticker",
                auto_adjust=False
            )
            if data.empty:
                print(f"No data found for {etf.symbol}")
                continue

            if not isinstance(data.columns, pd.MultiIndex):
                df = data.dropna()
            else:
                df = data[etf.symbol].dropna()
            print(etf)
            print(df)
            for index, row in df.iterrows():
                open_price = float(row.get("Open", row.get("Close", 0)))
                close_price = float(row.get("Close", row.get("Open", 0)))
                market_date = index.date()

                # --- Data Integrity Check (Merge Logic) ---
                existing_price = db.query(models.DailyPrice).filter_by(
                    etf_id=etf.id,
                    date=market_date
                ).first()
                if not existing_price:
                    price_data = {
                        "etf_id": etf.id,
                        "date": market_date,
                        "open_price": open_price,
                        "close_price": close_price
                    }
                    crud.create_daily_price(db, price_data)
                    #print(f"Stored ETF price for {etf.symbol} on {market_date}")

        print("Daily price fetch completed.")
    finally:
        db.close()


def fetch_daily_prices(symbol: str, outputsize: str = "compact") -> dict:
    """
    Fetch daily time series data from Alpha Vantage.
    """
    params = {
        "function": "TIME_SERIES_DAILY",
        "symbol": symbol,
        "outputsize": outputsize,  # compact | full
        "apikey": API_KEY
    }

    response = requests.get(BASE_URL, params=params, timeout=30)
    response.raise_for_status()
    data = response.json()

    if "Time Series (Daily)" not in data:
        raise ValueError(f"API error for {symbol}: {data}")

    return data["Time Series (Daily)"]

def transform_to_dataframe(
    ts_data: dict,
    lookback_days: int
) -> pd.DataFrame:
    """
    Convert Time Series JSON to a cleaned pandas DataFrame.
    """
    df = (
        pd.DataFrame.from_dict(ts_data, orient="index")
        .rename(columns={
            "1. open": "open_price",
            "4. close": "close_price"
        })
        .astype(float)
        .reset_index()
        .rename(columns={"index": "market_date"})
    )

    df["market_date"] = pd.to_datetime(df["market_date"]).dt.date

    cutoff_date = date.today() - timedelta(days=lookback_days)
    df = df[df["market_date"] >= cutoff_date]

    return df.sort_values("market_date")


def store_prices(db: Session, etf: Etf, df: pd.DataFrame):
    """
    Persist prices to the database (stub for now).
    """
    for _, row in df.iterrows():
        price_data = {
            "etf_id": etf.id,  # replace with actual lookup
            "date": row["market_date"],
            "open_price": row["open_price"],
            "close_price": row["close_price"],
        }
        # --- Data Integrity Check (Merge Logic) ---
        existing_price = db.query(models.DailyPrice).filter_by(
            etf_id=etf.id,
            date=row["market_date"]
        ).first()
        if not existing_price:
            crud.create_daily_price(db, price_data)
            print(f"Stored {etf.symbol} price → {price_data}")

def fetch_and_store_etf_prices(db: Session):
    global start_date
    if db is None:
        print("Creating db object")
        db = SessionLocal()
    print("Got the DB connection")
    try:
        print("Starting daily price fetch for Etfs...")
        etfs = crud.get_etfs(db)
        if not etfs:
            print("No ETFs in the database to fetch.")
            return
        lookback_days = int(os.getenv("LOOKBACK_DAYS"))
        for etf in etfs:
            print(f"\nFetching prices for {etf.symbol}...")
            try:
                time.sleep(1)
                ts_data = fetch_daily_prices(etf.symbol)
                df = transform_to_dataframe(ts_data, lookback_days)

                if df.empty:
                    print(f"No recent data for {etf.symbol}")
                    continue

                store_prices(db, etf, df)

            except Exception as e:
                print(f"Failed processing {etf.symbol}: {e}")

        print("\nDaily price fetch completed.")
    finally:
        db.close()

def fetch_and_store_etf_prices_intraday(db: Session):
    fetch_and_store_etf_prices(db)

    print("Daily ETF price fetch completed.")
