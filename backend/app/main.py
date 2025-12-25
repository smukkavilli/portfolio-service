import logging
from contextlib import asynccontextmanager

import pandas as pd
from fastapi import FastAPI, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import date, timedelta
import os
import sys
from fastapi.middleware.cors import CORSMiddleware
from .services import price_fetcher
from .services.analyzer import analyze_ticker
from .routers.tickers import router as tickers_router, refresh_symbols


# Add the current directory (.) to the PATH
current_directory = os.getcwd()
if current_directory not in sys.path:
    sys.path.append(current_directory)

# Now you can import modules from the current directory
from . import crud
from . import models
from . import schemas
from .database import engine, get_db
from .services.scheduler import start_scheduler, shutdown_scheduler
from .services.email_service import send_pnl_alert
from .services import analyzer

# This command creates the database tables if they don't exist
models.Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Starting up...")
    start_scheduler()
    yield
    print("Shutting down...")
    shutdown_scheduler()

#app = FastAPI(title="Portfolio Service")

app = FastAPI(title="Portfolio Service", lifespan=lifespan)

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tickers_router)

YF_SEARCH_URL = "https://query2.finance.yahoo.com/v1/finance/search"
# Optional: map Yahoo types to what you want to allow
ALLOWED_TYPES = {"EQUITY", "ETF", "MUTUALFUND"}  # add "MUTUALFUND" etc. if desired


# @app.get("/")
# def read_root():
#     return {"message": "Hello, Portfolio Service!"}
#
# if __name__ == "__main__":
#     uvicorn.run(
#         "backend.app.main:app",  # module:app
#         host="127.0.0.1",
#         port=8000,
#         reload=True,
#         log_level="debug"
#     )

# @app.on_event("startup")
# def startup_event():
#     start_scheduler()



# @app.on_event("shutdown")
# def shutdown_event():
#     shutdown_scheduler()


@app.post("/stocks/", response_model=schemas.Stock)
def create_stock(stock: schemas.StockCreate, db: Session = Depends(get_db)):
    print("Received Request to create Stock ", stock)
    return crud.create_stock(db=db, stock=stock)


@app.get("/stocks/", response_model=List[schemas.Stock])
def read_stocks(db: Session = Depends(get_db)):
    return crud.get_stocks(db)

@app.post("/trades/", response_model=schemas.Trade)
def create_trade(trade: schemas.TradeCreate, db: Session = Depends(get_db)):
    print("Received Request to create Trade ", trade)
    return crud.create_trade(db=db, trade=trade)

@app.get("/trades/", response_model=List[schemas.Trade])
def read_trades(db: Session = Depends(get_db)):
    return crud.get_trades(db)

@app.get("/holidays/", response_model=List[schemas.Holiday])
def read_trades(db: Session = Depends(get_db)):
    return crud.get_holidays(db)


@app.post("/accounts/", response_model=schemas.Account)
def create_account(account: schemas.AccountCreate, db: Session = Depends(get_db)):
    print("Received Request to create Account " , account)
    return crud.create_account(db=db, account=account)

@app.get("/accounts/", response_model=List[schemas.Account])
def read_accounts(db: Session = Depends(get_db)):
    return crud.get_accounts(db)




@app.get("/analyze", summary="Analyze a stock ticker for safety and day-trading suitability")
def analyze(ticker: str = Query(..., description="Ticker symbol, e.g. AAPL")):
    try:
        result = analyze_ticker(ticker)
        return result  # or Response model: -> schemas.TickerAnalysis
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Analysis failed")


# @app.get("/pnl/daily/")
# def get_daily_pnl(db: Session = Depends(get_db)):
#     total_pnl = 0
#     today = date.today() - timedelta(days=1)
#     #today = date.today()
#     stocks = crud.get_stocks(db)
#     portfolio_value = 0
#     for stock in stocks:
#         price_today = crud.get_price_by_stock_and_date(db, stock_id=stock.id, date=today)
#         print(f'Stock_id = {stock.id} : Symbol = {stock.symbol} : Shares = {stock.shares} : Today Price = {price_today.close_price}')
#
#         if price_today:
#             portfolio_value_per_stock = price_today.close_price * stock.shares
#             portfolio_value += portfolio_value_per_stock
#             pnl_per_stock = (price_today.close_price - stock.inception_price) * stock.shares
#             total_pnl += pnl_per_stock
#
#     if total_pnl >= 2000:
#         send_pnl_alert(total_pnl)
#
#     return {"date": today, "portfolio_value": portfolio_value, "total_pnl": total_pnl}


@app.get("/pnl/daily/")
def get_daily_pnl(
    days: int = Query(1, description="Number of business days back to calculate PnL"),
    db: Session = Depends(get_db)
):
    results = []
    stocks = crud.get_stocks(db)
    today = date.today()

    # Fetch holidays from DB
    db_holidays = crud.get_holidays(db)
    holidays_dates = [h.holiday_date for h in db_holidays]
    holidays_pd = pd.to_datetime(holidays_dates)

    # Generate last N business days
    business_days = pd.bdate_range(
        end=today,
        periods=days,
        freq="C",
        holidays=holidays_pd
    ).to_pydatetime().tolist()

    prev_total_pnl = None

    for day in business_days:
        total_pnl = 0
        portfolio_value = 0

        for stock in stocks:
            price_today = crud.get_price_by_stock_and_date(db, stock_id=stock.id, date=day.date())
            if price_today:
                portfolio_value += price_today.close_price * stock.shares
                total_pnl += (price_today.close_price - stock.inception_price) * stock.shares

        # Email alert only for today
        if day.date() == today and total_pnl >= 2000:
            send_pnl_alert(total_pnl)

        pnl_shift = None
        if prev_total_pnl is not None:
            pnl_shift = total_pnl - prev_total_pnl

        results.append({
            "date": day.date(),
            "portfolio_value": portfolio_value,
            "total_pnl": total_pnl,
            "pnl_shift": pnl_shift
        })

        prev_total_pnl = total_pnl

    return results

@app.get("/401k/daily/")
def get_daily_401k_pnl(
    days: int = Query(1, description="Number of business days back to calculate PnL"),
    db: Session = Depends(get_db)
):
    results = []
    etfs = crud.get_etfs(db)
    today = date.today()

    # Fetch holidays from DB
    db_holidays = crud.get_holidays(db)
    holidays_dates = [h.holiday_date for h in db_holidays]
    holidays_pd = pd.to_datetime(holidays_dates)

    # Generate last N business days
    business_days = pd.bdate_range(
        end=today,
        periods=days,
        freq="C",
        holidays=holidays_pd
    ).to_pydatetime().tolist()

    prev_total_pnl = None

    for day in business_days:
        total_pnl = 0
        portfolio_value = 0

        for etf in etfs:
            price_today = crud.get_price_by_etf_and_date(db, etf_id=etf.id, date=day.date())
            if price_today:
                portfolio_value += price_today.close_price * etf.shares
                total_pnl += (price_today.close_price - etf.inception_price) * etf.shares

        # Email alert only for today
        if day.date() == today and total_pnl >= 2000:
            send_pnl_alert(total_pnl)

        pnl_shift = None
        if prev_total_pnl is not None:
            pnl_shift = total_pnl - prev_total_pnl

        results.append({
            "date": day.date(),
            "portfolio_value": portfolio_value,
            "total_pnl": total_pnl,
            "pnl_shift": pnl_shift
        })

        prev_total_pnl = total_pnl

    return results


@app.get("/stocks/daily/")
def get_daily_stock_prices(
    stock: str = Query(..., description="Ticker symbol, e.g. AAPL"),
    days: int = Query(1, description="Number of business days back to fetch Daily Stock Price"),
    db: Session = Depends(get_db)
):
    results = []

    print('Fetching Daily prices for the stock', stock, " For ", days, " Days")
    today = date.today()

    # Fetch holidays from DB
    db_holidays = crud.get_holidays(db)
    holidays_dates = [h.holiday_date for h in db_holidays]
    holidays_pd = pd.to_datetime(holidays_dates)

    # Generate last N business days
    business_days = pd.bdate_range(
        end=today,
        periods=days,
        freq="C",
        holidays=holidays_pd
    ).to_pydatetime().tolist()
    #print(business_days)
    stock = crud.get_stock_by_symbol(db=db, symbol=stock)

    previous_value = None

    for day in business_days:
        current_stock = crud.get_price_by_stock_and_date(db, stock_id=stock.id, date=day.date())
        #print(current_stock)
        if current_stock :
            price_today = current_stock.close_price
            value_shift = None
            if previous_value is not None:
                value_shift = price_today - previous_value
            #print("Adding results to list ", date, " :: ", price_today, " :: ", value_shift)
            results.append({
                "date": day.date(),
                "stock_value": price_today,
                "value_shift": value_shift
            })

            previous_value = price_today
    print('Fetching Daily prices for the stock', stock, " For ", days, " Days is complete and returning")
    return results


@app.get("/etf/daily/")
def get_daily_etf_prices(
    etf: str = Query(..., description="Ticker symbol, e.g. AAPL"),
    days: int = Query(1, description="Number of business days back to fetch Daily ETF Price"),
    db: Session = Depends(get_db)
):
    results = []

    print('Fetching Daily prices for the ETF', etf, " For ", days, " Days")
    today = date.today()

    # Fetch holidays from DB
    db_holidays = crud.get_holidays(db)
    holidays_dates = [h.holiday_date for h in db_holidays]
    holidays_pd = pd.to_datetime(holidays_dates)

    # Generate last N business days
    business_days = pd.bdate_range(
        end=today,
        periods=days,
        freq="C",
        holidays=holidays_pd
    ).to_pydatetime().tolist()
    #print(business_days)
    etf = crud.get_etf_by_symbol(db=db, symbol=etf)

    previous_value = None

    for day in business_days:
        current_etf = crud.get_price_by_etf_and_date(db, etf_id=etf.id, date=day.date())
        #print(current_stock)
        if current_etf :
            price_today = current_etf.close_price
            value_shift = None
            if previous_value is not None:
                value_shift = price_today - previous_value
            #print("Adding results to list ", date, " :: ", price_today, " :: ", value_shift)
            results.append({
                "date": day.date(),
                "etf_value": price_today,
                "value_shift": value_shift
            })

            previous_value = price_today
    print('Fetching Daily prices for the stock', etf, " For ", days, " Days is complete and returning")
    return results


@app.post("/fetch-prices/")
def fetch_prices_on_demand(
        area: str = Query(..., description="Portfolio Area to fetch prices"),
        db: Session = Depends(get_db)):
    """
    Trigger the daily price fetcher on demand.
    """
    try:
        if area == "Equities":
            price_fetcher.fetch_and_store_prices_intraday(db)
        elif area == "401k":
            price_fetcher.fetch_and_store_etf_prices_intraday(db)
        else:
            print("Area is not recognized")
            return {"status": "error", "message": "Area is not recognized"}
        return {"status": "success", "message": "Prices updated successfully"}
    except Exception as e:
        return {"status": "error", "message": e}

@app.get("/portfolio/")
def get_portfolio_details(db: Session = Depends(get_db)):
    today = date.today()
    yesterday = today - timedelta(days=1)
    stocks = crud.get_stocks(db)

    if not stocks:
        raise HTTPException(status_code=404, detail="No stocks found in portfolio")

    portfolio_value = 0.0
    total_pnl = 0.0
    total_daily_pnl = 0.0
    stock_details = []

    for stock in stocks:
        # Get today's price, fallback to most recent before today
        price_today = crud.get_price_by_stock_and_date(db, stock_id=stock.id, date=today)
        if not price_today:
            price_today = crud.get_latest_price_before_date(db, stock_id=stock.id, end_date=today)

        # Get yesterday's price, fallback to most recent before yesterday
        price_yesterday = crud.get_price_by_stock_and_date(db, stock_id=stock.id, date=yesterday)
        if not price_yesterday:
            price_yesterday = crud.get_latest_price_before_date(db, stock_id=stock.id, end_date=yesterday)

        if not price_today:
            # Skip stock if no price at all
            stock_details.append({
                "symbol": stock.symbol,
                "inception_price": stock.inception_price,
                "inception_date": stock.inception_date,
                "stock_value": None,
                "pnl_per_stock": None,
                "previous_price": None,
                "daily_pnl": None
            })
            continue

        value_per_stock = price_today.close_price * stock.shares
        pnl_per_stock = (price_today.close_price - stock.inception_price) * stock.shares

        # Daily PnL using previous day's price
        if price_yesterday:
            daily_pnl = (price_today.close_price - price_yesterday.close_price) * stock.shares
        else:
            daily_pnl = 0.0

        portfolio_value += value_per_stock
        total_pnl += pnl_per_stock
        total_daily_pnl += daily_pnl

        change_percentage = round((price_today.close_price - stock.inception_price) / stock.inception_price * 100, 2)

        print("Change Percentage for",stock.symbol, "is: ", change_percentage)
        stock_details.append({
            "symbol": stock.symbol,
            "todays_price": round(price_today.close_price, 2),
            "previous_price": round(price_yesterday.close_price, 2) if price_yesterday else None,
            "stock_value": round(value_per_stock, 2),
            "daily_pnl": round(daily_pnl, 2),
            "pnl_per_stock": round(pnl_per_stock, 2),
            "inception_price": stock.inception_price,
            "inception_date": stock.inception_date,
            "shares": stock.shares,
            "investment_amount": stock.shares * stock.inception_price,
            "change_percentage": change_percentage
        })

    return {
        "date": today,
        "portfolioValue": round(portfolio_value, 2),
        "totalPnl": round(total_pnl, 2),
        "totalDailyPnl": round(total_daily_pnl, 2),
        "stockDetails": stock_details
    }

@app.get("/401k/")
def get_401k_details(db: Session = Depends(get_db)):
    today = date.today()  - timedelta(days=1)
    yesterday = today - timedelta(days=1)
    etfs = crud.get_etfs(db)

    if not etfs:
        raise HTTPException(status_code=404, detail="No stocks found in portfolio")

    portfolio_value = 0.0
    total_pnl = 0.0
    total_daily_pnl = 0.0
    etf_details = []

    for etf in etfs:
        # Get today's price, fallback to most recent before today
        price_today = crud.get_price_by_etf_and_date(db, etf_id=etf.id, date=today)
        if not price_today:
            logging.info("Today's price not found and falling back to the most recent price")
            price_today = crud.get_latest_etf_price_before_date(db, etf_id=etf.id, end_date=today)

        # Get yesterday's price, fallback to most recent before yesterday
        price_yesterday = crud.get_price_by_etf_and_date(db, etf_id=etf.id, date=yesterday)
        if not price_yesterday:
            price_yesterday = crud.get_latest_etf_price_before_date(db, etf_id=etf.id, end_date=yesterday)

        if not price_today:
            # Skip stock if no price at all
            etf_details.append({
                "account": etf.account_id,
                "account_name": etf.account.name,
                "account_owner": etf.account.owner_name,
                "symbol": etf.symbol,
                "inception_price": etf.inception_price,
                "inception_date": etf.inception_date,
                "etf_value": None,
                "pnl_per_etf": None,
                "previous_price": None,
                "daily_pnl": None
            })
            continue

        value_per_etf = price_today.close_price * etf.shares
        pnl_per_etf = (price_today.close_price - etf.inception_price) * etf.shares

        # Daily PnL using previous day's price
        if price_yesterday:
            daily_pnl = (price_today.close_price - price_yesterday.close_price) * etf.shares
        else:
            daily_pnl = 0.0

        portfolio_value += value_per_etf
        total_pnl += pnl_per_etf
        total_daily_pnl += daily_pnl

        change_percentage = round((price_today.close_price - etf.inception_price) / etf.inception_price * 100, 2)

        print("Change Percentage for",etf.symbol, "is: ", change_percentage)
        etf_details.append({
            "account": etf.account_id,
            "account_name": etf.account.name,
            "account_owner": etf.account.owner_name,
            "symbol": etf.symbol,
            "todays_price": round(price_today.close_price, 2),
            "previous_price": round(price_yesterday.close_price, 2) if price_yesterday else None,
            "etf_value": round(value_per_etf, 2),
            "daily_pnl": round(daily_pnl, 2),
            "pnl_per_etf": round(pnl_per_etf, 2),
            "inception_price": etf.inception_price,
            "inception_date": etf.inception_date,
            "shares": etf.shares,
            "investment_amount": etf.shares * etf.inception_price,
            "change_percentage": change_percentage
        })

    from collections import defaultdict

    etf_map = defaultdict(list)

    for item in etf_details:
        etf_map[item["account_name"]].append(item)

    return {
        "date": today,
        "portfolioValue": round(portfolio_value, 2),
        "totalPnl": round(total_pnl, 2),
        "totalDailyPnl": round(total_daily_pnl, 2),
        "etfDetails": etf_map
    }