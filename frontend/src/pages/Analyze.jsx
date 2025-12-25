import React, { useCallback, useState } from "react";
import api from "../api";
import TickerAutocomplete from "../components/TickerAutocomplete";
import * as H from "./js/helper.jsx";

/* ---------------- component ---------------- */

export default function Analyze() {
  const [ticker, setTicker] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [reasonsOpen, setReasonsOpen] = useState(false);

  const runAnalyze = useCallback(
    async (sym) => {
      const tk = (sym || ticker || "").toUpperCase().trim();
      if (!tk) return;
      setErr("");
      setData(null);
      setLoading(true);
      try {
        const { data } = await api.get("/analyze", { params: { ticker: tk } });
        setData(data);
      } catch (e) {
        setErr(e?.response?.data?.detail || "Analysis failed");
      } finally {
        setLoading(false);
      }
    },
    [ticker]
  );

  const handleSubmit = useCallback(() => runAnalyze(ticker), [runAnalyze, ticker]);

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800 antialiased">
      <main className="mx-auto max-w-7xl px-4 py-6">
        <h1 className="text-2xl font-semibold tracking-tight mb-4">Analyze Ticker</h1>

        <div className="flex flex-col sm:flex-row gap-3">
          <TickerAutocomplete
            value={ticker}
            onChange={setTicker}
            onSelect={runAnalyze}      // analyze immediately when picked
            closeOnSelect={true}       // ensures dropdown closes after pick
          />

          <button
            onClick={handleSubmit}
            disabled={loading || !ticker.trim()}
            className="mt-3 px-4 py-2 rounded bg-black text-white disabled:opacity-60"
          >
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>

        {err && <div className="mt-3 text-red-600 text-sm">{err}</div>}

        {data && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Header card: Ticker + Company + As of */}
            <div className="bg-white rounded-xl p-4 shadow-sm col-span-1">
              <div className="text-gray-500 text-sm">Ticker</div>
              <div className="text-2xl font-bold text-gray-900">{data.ticker}</div>

              <div className="text-gray-500 mt-3 text-sm">Company</div>
              <div className="text-base font-medium text-gray-900">
                {data.company || data.name || data.longName || "—"}
              </div>

              <div className="text-gray-500 mt-3 text-sm">As of</div>
              <div className="text-sm text-gray-900">{H.fmtAsOf(data.as_of)}</div>
            </div>

            {/* Investment Safety */}
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <div className="text-gray-500 text-sm">Investment Safety</div>
              <div className="flex items-center gap-2">
                {H.safetyIcon(typeof data.score === "number" ? data.score : 0)}
                <div className={`text-xl font-bold ${H.scoreClass(data.score)}`}>
                  {data.investment_safety} {typeof data.score === "number" ? `(${data.score}/100)` : ""}
                </div>
              </div>

              <div className="mt-2 text-sm flex items-center gap-2">
                <H.Tip label="Latest close (or last price)">
                  <span className="underline decoration-dotted underline-offset-4">Price:</span>
                </H.Tip>{" "}
                <span className="font-medium">{H.fmtCurrency(data.price)}</span>

                {data.change !== null && data.change_pct !== null && (
                  <span
                    className={`text-sm font-semibold flex items-center gap-1 ${
                      data.change > 0 ? "text-green-600" : data.change < 0 ? "text-red-600" : "text-gray-600"
                    }`}
                  >
                    {data.change > 0 ? "▲" : data.change < 0 ? "▼" : ""}
                    {data.change > 0 ? "+" : ""}
                    {data.change?.toFixed?.(2)}
                    {" "}
                    ({data.change_pct?.toFixed?.(2)}%)
                  </span>
                )}
              </div>

              <div className="mt-1 text-xs text-gray-600">
                Prev Close: {H.fmtCurrency(data.prev_close)}
              </div>

              <div className="mt-1 text-sm">
                <H.Tip label="50-day vs 200-day simple moving averages">
                  <span className="underline decoration-dotted underline-offset-4">Trend:</span>
                </H.Tip>{" "}
                <span className={data.averages?.trend_up ? "text-green-600" : "text-red-600"}>
                  {data.averages?.trend_up ? "Uptrend (50D > 200D)" : "Neutral/Down"}
                </span>
              </div>
            </div>

            {/* Day Trading */}
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <div className="text-gray-500 text-sm">Day Trading</div>

              <div className="flex items-center gap-2">
                {H.suitabilityIcon(data.day_trading_suitability)}
                <div className={`text-xl font-bold ${H.suitabilityClass(data.day_trading_suitability)}`}>
                  {data.day_trading_suitability || "—"}
                </div>
              </div>

              <div className="mt-2 text-sm text-gray-600">
                <H.Tip label="Average daily volume (3 months)">
                  <span className="underline decoration-dotted underline-offset-4">Avg Vol (3m):</span>
                </H.Tip>{" "}
                {data.liquidity?.avg_volume_3m?.toLocaleString?.() || "—"}
              </div>
              <div className="mt-1 text-sm text-gray-600">
                <H.Tip label="Average True Range, 14 periods">
                  <span className="underline decoration-dotted underline-offset-4">ATR(14):</span>
                </H.Tip>{" "}
                {typeof data.volatility?.atr14 === "number" ? data.volatility.atr14.toFixed(2) : "—"}
                {typeof data.volatility?.atr_ratio === "number"
                  ? ` (${(data.volatility.atr_ratio * 100).toFixed(2)}% of price)`
                  : ""}
              </div>
            </div>

            {/* Details + Reasons */}
            <div className="bg-white rounded-xl p-4 shadow-sm col-span-1 lg:col-span-3">
              <h4 className="text-base font-semibold text-gray-900 mb-2">Details</h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="font-medium mb-1 text-gray-900">Averages</div>
                  <div>50D SMA: {data.averages?.sma50?.toFixed ? data.averages.sma50.toFixed(2) : "—"}</div>
                  <div>200D SMA: {data.averages?.sma200?.toFixed ? data.averages.sma200.toFixed(2) : "—"}</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="font-medium mb-1 text-gray-900">Valuation</div>
                  <div>P/E: {data.valuation?.pe ?? "—"}</div>
                  <div>P/B: {data.valuation?.pb ?? "—"}</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="font-medium mb-1 text-gray-900">Fundamentals</div>
                  <div>
                    Profit Margin:{" "}
                    <H.Tip label="Net profit / revenue">
                      <span
                        className={`underline decoration-dotted underline-offset-4 ${H.posNegClass(
                          data.fundamentals?.profit_margin
                        )}`}
                      >
                        {H.fmtPct(data.fundamentals?.profit_margin)}
                      </span>
                    </H.Tip>
                  </div>
                  <div>
                    Dividend Yield:{" "}
                    <H.Tip label="Annual dividend / price">
                      <span
                        className={`underline decoration-dotted underline-offset-4 ${H.posNegClass(
                          data.fundamentals?.dividend_yield
                        )}`}
                      >
                        {H.fmtPct(data.fundamentals?.dividend_yield)}
                      </span>
                    </H.Tip>
                  </div>
                  <div>
                    Debt/Equity:{" "}
                    <H.Tip label="Total debt / shareholders' equity (lower is generally better)">
                      <span className="underline decoration-dotted underline-offset-4">
                        {data.fundamentals?.debt_to_equity ?? "—"}
                      </span>
                    </H.Tip>
                  </div>
                </div>
              </div>

              {/* Accordion: Why this rating? */}
              {Array.isArray(data.reasons) && data.reasons.length > 0 && (
                <div className="mt-4 border-t pt-3">
                  <button
                    type="button"
                    onClick={() => setReasonsOpen((v) => !v)}
                    className="w-full flex items-center justify-between text-left"
                    aria-expanded={reasonsOpen}
                  >
                    <span className="font-semibold text-gray-900">Why this rating?</span>
                    <H.IconChevron open={reasonsOpen} />
                  </button>

                  <div
                    className={`overflow-hidden transition-all duration-300 ease-in-out ${
                      reasonsOpen ? "max-h-96 mt-2" : "max-h-0"
                    }`}
                  >
                    <ul className="space-y-1 text-sm mt-1">
                      {data.reasons.map((r, i) => {
                        const isObj = r && typeof r === "object";
                        const text = isObj ? r.text ?? "" : String(r ?? "");
                        const sent = isObj ? r.sentiment ?? H.inferSentiment(text) : H.inferSentiment(text);
                        return (
                          <li key={i} className={`flex items-start gap-2 ${H.sentimentClass(sent)}`}>
                            <span className="text-base leading-5">{H.sentimentIcon(sent)}</span>
                            <span>{text}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* How we compute the ratings */}
            <div className="bg-white rounded-xl p-4 shadow-sm col-span-1 lg:col-span-3">
              <h4 className="text-base font-semibold text-gray-900 mb-3">How we compute the ratings</h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Investment Safety explanation */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    {H.scoreBand(typeof data.score === "number" ? data.score : 0).Icon({
                      className: H.scoreBand(data.score).cls,
                    })}
                    <div className="text-sm text-gray-700">Investment Safety</div>
                    <H.Badge className={H.scoreBand(data.score).cls + " bg-white/70 border border-current"}>
                      {H.scoreBand(data.score).label} {typeof data.score === "number" ? `(${data.score}/100)` : ""}
                    </H.Badge>
                  </div>

                  <ul className="text-sm leading-6 list-disc ml-5">
                    <li>
                      <span className="font-medium">Trend & Momentum:</span> Uptrend if{" "}
                      <span className="font-mono">50D &gt; 200D</span>; down/neutral otherwise.
                    </li>
                    <li>
                      <span className="font-medium">Profitability:</span> Positive{" "}
                      <span className="font-mono">profit margin</span> and consistent earnings improve safety.
                    </li>
                    <li>
                      <span className="font-medium">Leverage:</span> Lower{" "}
                      <span className="font-mono">Debt/Equity</span> generally increases safety.
                    </li>
                    <li>
                      <span className="font-medium">Valuation:</span> Reasonable{" "}
                      <span className="font-mono">P/E</span> and <span className="font-mono">P/B</span> relative to peers
                      are favored.
                    </li>
                    <li>
                      <span className="font-medium">Dividend policy:</span> Stable, sustainable{" "}
                      <span className="font-mono">dividend yield</span> slightly boosts safety.
                    </li>
                  </ul>

                  <div className="mt-3 text-xs text-gray-600">
                    <span className="font-medium">Bands:</span>{" "}
                    <span className="text-green-600">High ≥ 70</span> ·{" "}
                    <span className="text-amber-600">Moderate 40–69</span> ·{" "}
                    <span className="text-red-600">Low &lt; 40</span>
                  </div>
                </div>

                {/* Day Trading explanation */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    {H.suitabilityIcon(data.day_trading_suitability)}
                    <div className="text-sm text-gray-700">Day Trading Suitability</div>
                    <H.Badge className={H.suitabilityClass(data.day_trading_suitability) + " bg-white/70 border border-current"}>
                      {data.day_trading_suitability || "—"}
                    </H.Badge>
                  </div>

                  <ul className="text-sm leading-6 list-disc ml-5">
                    <li>
                      <span className="font-medium">Liquidity:</span> Higher{" "}
                      <span className="font-mono">Avg Vol (3m)</span> → easier entries/exits, tighter spreads.
                    </li>
                    <li>
                      <span className="font-medium">Volatility:</span> Balanced{" "}
                      <span className="font-mono">ATR(14)</span> and <span className="font-mono">ATR/Price</span> offers
                      tradable swings.
                    </li>
                    <li>
                      <span className="font-medium">Trend structure:</span> Clear intraday trends and levels are preferred
                      over chop.
                    </li>
                    <li>
                      <span className="font-medium">Event risk:</span> Earnings/halts/news can add opportunity but increase
                      risk; suitability leans conservative unless liquidity is strong.
                    </li>
                  </ul>

                  <div className="mt-3 text-xs text-gray-600">
                    <span className="font-medium">Interpretation:</span>{" "}
                    <span className="text-green-600">High/Good</span> = liquid with tradable ranges ·{" "}
                    <span className="text-amber-600">Moderate/Mixed</span> = selective setups ·{" "}
                    <span className="text-red-600">Low/Poor</span> = avoid for most intraday strategies.
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-medium text-gray-700">Legend:</span>
                <span className="inline-flex items-center gap-1 text-green-600">
                  <H.IconGood className="text-green-600" /> Good / High
                </span>
                <span className="inline-flex items-center gap-1 text-amber-600">
                  <H.IconWarn className="text-amber-600" /> Moderate / Neutral
                </span>
                <span className="inline-flex items-center gap-1 text-red-600">
                  <H.IconBad className="text-red-600" /> Low / Poor
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
