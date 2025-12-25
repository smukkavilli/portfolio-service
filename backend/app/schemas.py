# backend/app/schemas.py
from pydantic import BaseModel
from datetime import date

class StockBase(BaseModel):
    symbol: str
    name: str | None = None
    inception_price: float
    inception_date: date
    shares: float

class StockCreate(StockBase):
    pass

class Stock(StockBase):
    id: int
    class Config:
        orm_mode = True

class TradeBase(BaseModel):
    trade_date: date
    settlement_date: date | None = None
    buy_sell: str
    description: str | None = None
    symbol: str
    quantity: float
    price: float
    money_type: str | None = None
    money_amount: float | None = None
    trade_number: str

class TradeCreate(TradeBase):
    pass

class Trade(TradeBase):
    id: int
    class Config:
        orm_mode = True

class HolidayBase(BaseModel):
    holiday_date: date
    holiday_name: str

class Holiday(HolidayBase):
    id: int
    class Config:
        orm_mode = True

class AccountBase(BaseModel):
    name: str
    type: str
    balance: float

class AccountCreate(AccountBase):
    pass

class Account(AccountBase):
    id: int
    class Config:
        orm_mode = True


# backend/app/schemas.py (add at bottom)
from pydantic import BaseModel
from typing import Optional, List

class TickerAnalysis(BaseModel):
    ticker: str
    as_of: str
    price: Optional[float]
    averages: dict
    liquidity: dict
    volatility: dict
    valuation: dict
    fundamentals: dict
    score: int
    investment_safety: str
    day_trading_suitability: str
    reasons: List[str]
