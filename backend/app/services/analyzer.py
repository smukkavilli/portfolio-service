# app/services/analyze.py
from __future__ import annotations
from datetime import datetime, timezone
import math
import numpy as np
import pandas as pd
import yfinance as yf

def iso_now_utc():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

def safe_float(x):
    try:
        return float(x)
    except Exception:
        return None

def band_label(score: float) -> str:
    if score is None:
        return "Unknown"
    if score >= 70:
        return "High"
    if score >= 40:
        return "Moderate"
    return "Low"

# def daytrade_label(score: float) -> str:
#     if score is None:
#         return "—"
#     if score >= 70:
#         return "High / Good"
#     if score >= 40:
#         return "Moderate / Mixed"
#     return "Low / Poor"

def z_clip01(x, lo, hi):
    """Map x to [0,1] between lo..hi, clamp out of range."""
    if x is None:
        return None
    if hi == lo:
        return 0.5
    v = (x - lo) / (hi - lo)
    return max(0.0, min(1.0, float(v)))

def bell01(x, center, width):
    """Bell-shaped score in [0,1] peaking at center, width ~stdev."""
    if x is None:
        return None
    return float(math.exp(-0.5 * ((x - center) / width) ** 2))


def daytrade_label(score: float) -> str:
    if score is None:
        return "—"
    if score >= 70:
        return "High / Good"
    if score >= 40:
        return "Moderate / Mixed"
    return "Low / Poor"


def analyze_ticker(ticker: str, debug: bool = False) -> dict:
    tk = ticker.upper().strip()
    t = yf.Ticker(tk)

    # --- metadata / company ---
    info = t.get_info() or {}
    company = info.get("longName") or info.get("shortName") or info.get("displayName") or tk
    sector = info.get("sector")
    industry = info.get("industry")

    # --- prices & history ---
    # Use Adj Close to include splits/dividends (prevents wrong SMAs & returns)
    hist_1y = t.history(period="1y", interval="1d", auto_adjust=True)
    hist_6m = t.history(period="6mo", interval="1d", auto_adjust=True)
    if hist_1y is None or hist_1y.empty:
        raise ValueError("No price history")

    px = hist_1y["Close"]
    last_px = float(px.iloc[-1])

    # Yesterday close (previous trading day)
    prev_close = float(px.iloc[-2]) if len(px) >= 2 else None

    # Change & % change
    chg = None
    chg_pct = None
    if prev_close:
        chg = last_px - prev_close
        chg_pct = (chg / prev_close) * 100

    # SMAs (trend)
    sma50 = float(px.rolling(50).mean().iloc[-1]) if len(px) >= 50 else None
    sma200 = float(px.rolling(200).mean().iloc[-1]) if len(px) >= 200 else None
    trend_up = bool(sma50 and sma200 and sma50 > sma200)

    # Total return (growth likes this)
    def total_return(series, days):
        if len(series) < days + 1:
            return None
        s = series.iloc[-(days + 1):]
        return float(s.iloc[-1] / s.iloc[0] - 1.0)

    ret_6m = total_return(px, 126)   # ~6 months trading days
    ret_12m = total_return(px, 252)  # ~12 months

    # --- liquidity (dollar volume) ---
    hist_3m = t.history(period="3mo", interval="1d", auto_adjust=True)
    if hist_3m is None or hist_3m.empty:
        dollar_vol_med = None
        avg_vol_3m = None
    else:
        dollar_vol = hist_3m["Close"] * hist_3m["Volume"]
        dollar_vol_med = float(dollar_vol.median())
        avg_vol_3m = float(hist_3m["Volume"].mean())

    # --- ATR (volatility) ---
    # Use a simple ATR(14) approximation: true range via high/low/prev_close
    hist_atr = t.history(period="3mo", interval="1d", auto_adjust=False)
    if hist_atr is not None and not hist_atr.empty and len(hist_atr) > 15:
        h = hist_atr["High"]
        l = hist_atr["Low"]
        c = hist_atr["Close"]
        prev_c = c.shift(1)
        tr = pd.concat([(h - l).abs(), (h - prev_c).abs(), (l - prev_c).abs()], axis=1).max(axis=1)
        atr14 = float(tr.rolling(14).mean().iloc[-1])
    else:
        atr14 = None
    atr_ratio = float(atr14 / last_px) if atr14 and last_px else None

    # --- fundamentals / valuation ---
    forward_pe = safe_float(info.get("forwardPE"))
    trailing_pe = safe_float(info.get("trailingPE"))
    peg = safe_float(info.get("pegRatio"))
    pe_use = forward_pe or trailing_pe

    profit_margin = safe_float(info.get("profitMargins"))     # Net margin
    op_margin = safe_float(info.get("operatingMargins"))      # Operating margin
    roe = safe_float(info.get("returnOnEquity"))
    d_to_e = safe_float(info.get("debtToEquity"))
    beta = safe_float(info.get("beta"))

    # Analyst consensus: 1.0 = Strong Buy, 5.0 = Sell
    rec_mean = safe_float(info.get("recommendationMean"))
    # Map 1..5 to 1..0
    analyst_score = None
    if rec_mean:
        analyst_score = z_clip01(5.0 - rec_mean, 0.0, 4.0)  # 1->1.0, 5->0.0

    # --- scoring (0..100) with caps so nothing dominates negatively ---
    # Weights tuned for growth sectors like Semis:
    W = {
        "trend": 0.30,
        "profit": 0.20,      # quality
        "valuation": 0.15,   # use PEG/forward where possible
        "liquidity": 0.15,
        "volatility": 0.10,  # sweet-spot ATR ratio
        "analyst": 0.10,
    }

    # Trend score combines SMA state + momentum (6m/12m)
    s_trend_bits = []
    if trend_up is not None:
        s_trend_bits.append(1.0 if trend_up else 0.0)
    s_trend_bits.append(z_clip01(ret_6m, 0.0, 0.6))   # 0%..+60%
    s_trend_bits.append(z_clip01(ret_12m, 0.0, 1.2))  # 0%..+120%
    s_trend = np.nanmean([x for x in s_trend_bits if x is not None]) * 100 if s_trend_bits else 50.0

    # Profitability/quality score (prefer op margin/roe if available)
    profit_parts = [
        z_clip01(op_margin, 0.0, 0.35),         # 0%..35% operating margin
        z_clip01(profit_margin, 0.0, 0.30),     # 0%..30% net margin
        z_clip01(roe, 0.0, 0.35),               # 0%..35% ROE
    ]
    profit_parts = [x for x in profit_parts if x is not None]
    s_profit = (np.nanmean(profit_parts) * 100) if profit_parts else 50.0
    s_profit = max(20.0, s_profit)  # cap downside

    # Valuation: prioritize PEG if available; otherwise forwardPE; gentle penalty.
    if peg is not None and peg > 0:
        # PEG ~1.0 is ideal (score near 100), 0.5–2.0 mapped to 1..0 gently
        s_val = z_clip01(2.0 - peg, 0.0, 1.5) * 100  # PEG 0.5->100, 1.0->~67, 2.0->~0
    elif pe_use is not None:
        # For mega-cap growth, don't punish too hard: 15..60 range maps to 1..0
        s_val = z_clip01(60.0 - pe_use, 0.0, 45.0) * 100
    else:
        s_val = 50.0
    s_val = max(30.0, s_val)  # floor so valuation alone can't flip to "negative"

    # Liquidity: median dollar volume (log scale)
    # $50M/day -> ~0.5, $200M -> ~0.8, $1B+ -> ~1.0
    if dollar_vol_med is not None:
        lv = math.log10(max(1.0, dollar_vol_med))
        s_liq = z_clip01(lv, 6.7, 9.0) * 100  # 10^6.7≈5M, 10^9≈1B
    else:
        s_liq = 50.0

    # Volatility sweet spot via ATR/Price: ~1.5%–4% is best for day trading on large caps
    if atr_ratio is not None:
        s_vol = max(
            bell01(atr_ratio * 100.0, center=2.5, width=1.2),   # peak ~2.5%
            bell01(atr_ratio * 100.0, center=3.5, width=1.6),   # allow a bit higher
        ) * 100
    else:
        s_vol = 50.0

    s_analyst = (analyst_score * 100) if analyst_score is not None else 60.0  # neutral-positive default

    # Total score
    total = (
        W["trend"] * s_trend
        + W["profit"] * s_profit
        + W["valuation"] * s_val
        + W["liquidity"] * s_liq
        + W["volatility"] * s_vol
        + W["analyst"] * s_analyst
    )

    # Day trading suitability: use liquidity + vol + trend (intraday friendliness proxy)
    day_trade = 0.45 * s_liq + 0.35 * s_vol + 0.20 * s_trend

    # Build reasons with explicit sentiment for your color UI
    reasons = []

    if trend_up:
        reasons.append({"text": "50D > 200D — Uptrend (momentum in place)", "sentiment": "pos"})
    if ret_6m is not None:
        reasons.append({
            "text": f"6-month total return {ret_6m*100:.1f}%",
            "sentiment": "pos" if ret_6m and ret_6m > 0 else "neg"
        })
    if ret_12m is not None:
        reasons.append({
            "text": f"12-month total return {ret_12m*100:.1f}%",
            "sentiment": "pos" if ret_12m and ret_12m > 0 else "neg"
        })

    if profit_margin is not None:
        reasons.append({
            "text": f"Profit margin {profit_margin*100:.1f}%",
            "sentiment": "pos" if profit_margin > 0 else "neg"
        })
    if op_margin is not None:
        reasons.append({
            "text": f"Operating margin {op_margin*100:.1f}%",
            "sentiment": "pos" if op_margin > 0 else "neg"
        })
    if roe is not None:
        reasons.append({
            "text": f"ROE {roe*100:.1f}%",
            "sentiment": "pos" if roe and roe > 0.1 else "neu"
        })

    if peg is not None:
        reasons.append({
            "text": f"PEG ratio {peg:.2f}",
            "sentiment": "pos" if 0.5 <= peg <= 2.0 else "neu"
        })
    elif pe_use is not None:
        reasons.append({
            "text": f"{'Forward' if forward_pe else 'Trailing'} P/E {pe_use:.1f}",
            "sentiment": "neu"  # don’t mark negative automatically for growth leaders
        })

    if dollar_vol_med is not None:
        reasons.append({
            "text": f"Median dollar volume ${dollar_vol_med/1e6:.0f}M/day",
            "sentiment": "pos" if dollar_vol_med >= 200e6 else "neu"
        })
    if atr_ratio is not None:
        reasons.append({
            "text": f"ATR/Price {(atr_ratio*100):.2f}%",
            "sentiment": "pos" if 1.2 <= (atr_ratio*100) <= 5.0 else "neu"
        })

    if analyst_score is not None:
        reasons.append({
            "text": f"Analyst consensus (Yahoo) mean {rec_mean:.1f} (1=Strong Buy)",
            "sentiment": "pos" if rec_mean and rec_mean <= 2.5 else "neu"
        })

    result = {
        "ticker": tk,
        "company": company,
        "sector": sector,
        "industry": industry,
        "as_of": iso_now_utc(),
        "price": last_px,
        "prev_close": prev_close,
        "change": chg,
        "change_pct": chg_pct,
        "averages": {"sma50": sma50, "sma200": sma200, "trend_up": trend_up},
        "valuation": {"pe": pe_use, "pb": safe_float(info.get("priceToBook")), "peg": peg},
        "fundamentals": {
            "profit_margin": profit_margin,
            "op_margin": op_margin,
            "return_on_equity": roe,
            "debt_to_equity": d_to_e,
        },
        "liquidity": {"avg_volume_3m": avg_vol_3m, "dollar_vol_med": dollar_vol_med},
        "volatility": {"atr14": atr14, "atr_ratio": atr_ratio, "beta": beta},
        "score": round(total, 1),
        "investment_safety": band_label(total),
        "day_trading_suitability": daytrade_label(day_trade),
        "reasons": reasons,
    }

    if debug:
        result["score_inputs"] = {
            "weights": W,
            "trend": s_trend,
            "profit": s_profit,
            "valuation": s_val,
            "liquidity": s_liq,
            "volatility": s_vol,
            "analyst": s_analyst,
            "raw": {
                "ret_6m": ret_6m, "ret_12m": ret_12m, "forward_pe": forward_pe,
                "trailing_pe": trailing_pe, "peg": peg, "dollar_vol_med": dollar_vol_med,
                "atr_ratio": atr_ratio, "rec_mean": rec_mean
            }
        }

    return result
