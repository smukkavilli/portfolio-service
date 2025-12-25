# backend/app/crud.py
from sqlalchemy.orm import Session, joinedload
from . import models, schemas
from datetime import date

# Stock CRUD
def get_stock_by_symbol(db: Session, symbol: str):
    return db.query(models.Stock).filter(models.Stock.symbol == symbol).first()

def get_stocks(db: Session):
    return db.query(models.Stock).filter(models.Stock.isactive == 'Y').all()

# ETF CRUD
def get_etf_by_symbol(db: Session, symbol: str):
    return db.query(models.Etf).filter(models.Etf.symbol == symbol).first()

def get_etfs(db: Session):
    return (
        db.query(models.Etf)
        .options(joinedload(models.Etf.account))
        .filter(models.Etf.isactive == 'Y')
        .all()
    )

    #return db.query(models.Etf).filter(models.Etf.isactive == 'Y').all()

def create_stock(db: Session, stock: schemas.StockCreate):
    db_stock = models.Stock(**stock.dict())
    db.add(db_stock)
    db.commit()
    db.refresh(db_stock)
    return db_stock

def get_trades_by_symbol(db: Session, symbol: str):
    return db.query(models.Trade).filter(models.Trade.id == symbol).all()

def get_trades(db: Session):
    return db.query(models.Trade).all()


def get_holidays(db: Session):
    return db.query(models.Holiday).all()

def get_latest_price_before_date(db: Session, stock_id: int, end_date: date):
    return (
        db.query(models.DailyPrice)
        .filter(models.DailyPrice.stock_id == stock_id, models.DailyPrice.date <= end_date)
        .order_by(models.DailyPrice.date.desc())
        .first()
    )

def create_trade(db: Session, trade: schemas.TradeCreate):
    db_trade = models.Trade(**trade.dict())
    db.add(db_trade)
    db.commit()
    db.refresh(db_trade)
    return db_trade

# Daily Price CRUD
def create_daily_price(db: Session, price_data: dict):
    try:
        #print(price_data)
        db_price = models.DailyPrice(**price_data)
        db.add(db_price)
        db.commit()
        db.refresh(db_price)
    except Exception as e:
        print( e)
    finally:
        return db_price

def delete_daily_price(db: Session, stock_id: int, price_date):
    """
    Delete a daily price for a given stock_id and date.
    Returns True if deleted, False if not found.
    """
    price = (
        db.query(models.DailyPrice)
        .filter(models.DailyPrice.stock_id == stock_id, models.DailyPrice.date == price_date)
        .first()
    )

    if not price:
        return False  # not found

    db.delete(price)
    db.commit()
    return True

def get_price_by_stock_and_date(db: Session, stock_id: int, date: date):
    return db.query(models.DailyPrice).filter(
        models.DailyPrice.stock_id == stock_id,
        models.DailyPrice.date == date
    ).first()


def get_price_by_etf_and_date(db: Session, etf_id: int, date: date):
    return db.query(models.DailyPrice).filter(
        models.DailyPrice.etf_id == etf_id,
        models.DailyPrice.date == date
    ).first()

def get_latest_etf_price_before_date(db: Session, etf_id: int, end_date: date):
    return (
        db.query(models.DailyPrice)
        .filter(models.DailyPrice.etf_id == etf_id, models.DailyPrice.date <= end_date)
        .order_by(models.DailyPrice.date.desc())
        .first()
    )

# def get_price_by_stock_name_and_date(db: Session, stock: str, date: date):
#     stock = get_stock_by_symbol(db=db, symbol=stock)
#     return get_price_by_stock_and_date(db=db, stock_id=stock.id, date=date)

# Account CRUD (examples)
def get_accounts(db: Session):
    return db.query(models.Account).all()

def create_account(db: Session, account: schemas.AccountCreate):
    db_account = models.Account(**account.dict())
    db.add(db_account)
    db.commit()
    db.refresh(db_account)
    return db_account