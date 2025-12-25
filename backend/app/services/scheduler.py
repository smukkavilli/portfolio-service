# backend/app/services/scheduler.py
from apscheduler.schedulers.background import BackgroundScheduler
from .price_fetcher import fetch_and_store_prices
from ..database import SessionLocal
from ..routers.tickers import router as tickers_router, refresh_symbols

from pytz import timezone

scheduler = BackgroundScheduler(timezone=timezone("America/Chicago"))


def scheduled_price_fetch():
    """Wrapper function to provide a DB session to the fetcher."""
    fetch_and_store_prices()

def start_scheduler():
    # Runs daily at 6 PM (18:00) server time
    hour = 18
    minute = 14
    scheduler.add_job(scheduled_price_fetch, 'cron', hour=hour, minute=minute)
    #scheduler.start()

    scheduler.add_job(refresh_symbols, "cron", hour=hour, minute=minute, id="refresh_symbols_csv", replace_existing=True)
    scheduler.start()
    print(f"Scheduler started. Price fetching is scheduled for {hour}:{minute} daily.")
    print(f"Scheduler started. Symbol Refresh fetching is scheduled for {hour}:{minute} daily.")


def shutdown_scheduler():
    scheduler.shutdown(wait=False)