
# backend/app/models.py
from sqlalchemy import Column, Integer, String, Float, ForeignKey, Date
from sqlalchemy.orm import relationship, foreign
from .database import Base
from pydantic import BaseModel
from typing import Dict, List

class Stock(Base):
    __tablename__ = "stocks"
    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String, unique=True, index=True, nullable=False)
    name = Column(String)
    inception_price = Column(Float, nullable=False)
    inception_date = Column(Date, nullable=False)
    shares = Column(Float, nullable=False)
    isactive = Column(String)
    # Relationship to Trade (no FK, join via symbol)
    trades = relationship(
        "Trade",
        primaryjoin="Stock.symbol == foreign(Trade.symbol)",
        viewonly=True
    )

    # Relationship to DailyPrice (with FK)
    daily_prices = relationship("DailyPrice", back_populates="stock", cascade="all, delete-orphan")
    model_config = {
        "from_attributes": True
    }

class EtfPosition(BaseModel):
    ticker: str
    quantity: float
    price: float
    value: float
    daily_pnl: float
    total_pnl: float


class Etf(Base):
    __tablename__ = "etf"
    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String, unique=True, index=True, nullable=False)
    name = Column(String)
    inception_price = Column(Float, nullable=False)
    inception_date = Column(Date, nullable=False)
    shares = Column(Float, nullable=False)
    isactive = Column(String)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)

    account = relationship("Account", back_populates="etfs")

    # Relationship to Trade (no FK, join via symbol)
    trades = relationship(
        "Trade",
        primaryjoin="Etf.symbol == foreign(Trade.symbol)",
        viewonly=True
    )

    # Relationship to DailyPrice (with FK)
    daily_prices = relationship("DailyPrice", back_populates="etf", cascade="all, delete-orphan")
    model_config = {
        "from_attributes": True
    }


class Trade(Base):
    __tablename__ = "trades"
    id = Column(Integer, primary_key=True, autoincrement=True)

    trade_date = Column(Date, nullable=False)
    settlement_date = Column(Date, nullable=True)
    buy_sell = Column(String, nullable=False)   # "Buy" or "Sell"
    description = Column(String, nullable=True)
    symbol = Column(String, nullable=False)    # No FK
    quantity = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    money_type = Column(String, nullable=True)  # e.g. USD
    money_amount = Column(Float, nullable=True)
    trade_number = Column(String, unique=True)
    model_config = {
        "from_attributes": True
    }


class DailyPrice(Base):
    __tablename__ = "daily_prices"
    id = Column(Integer, primary_key=True, index=True)
    stock_id = Column(Integer, ForeignKey("stocks.id"))
    etf_id = Column(Integer, ForeignKey("etf.id"))
    date = Column(Date, nullable=False)
    open_price = Column(Float, nullable=False)
    close_price = Column(Float, nullable=False)

    stock = relationship("Stock", back_populates="daily_prices")
    etf = relationship("Etf", back_populates="daily_prices")
    model_config = {
        "from_attributes": True
    }


class AccountPosition(BaseModel):
    accountId: str
    accountName: str
    portfolioValue: float
    totalPnl: float
    totalDailyPnl: float
    etfDetails: Dict[str, EtfPosition]

class AccountsResponse(BaseModel):
    accounts: List[AccountPosition]

class FetchPricesRequest(BaseModel):
    area: str
    accountId: str | None = None

class Account(Base):
    __tablename__ = "accounts"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    type = Column(String, nullable=False)
    account_number = Column(String, nullable=False)
    institution = Column(String, nullable=False)
    owner_name = Column(String, nullable=False)
    etfs = relationship("Etf", back_populates="account")

    model_config = {
        "from_attributes": True
    }

class Holiday(Base):
    __tablename__ = "holidays"
    holiday_date = Column(Date, primary_key=True, index=True)
    holiday_name = Column(String, nullable=False)
    model_config = {
        "from_attributes": True
    }
