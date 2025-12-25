import { useState } from "react";
import { Link } from "react-router-dom";

/* ============================
   Account Summary Component
============================= */
function AccountSummary({ accountId, owner, etfs }) {
  const [expanded, setExpanded] = useState(true);

  const totals = etfs.reduce(
    (acc, s) => {
      acc.totalValue += s.etf_value || 0;
      acc.totalInvestment += s.investment_amount || 0;
      acc.dailyPnl += s.daily_pnl || 0;
      acc.totalPnl += s.pnl_per_etf || 0;
      return acc;
    },
    { totalValue: 0, totalInvestment: 0, dailyPnl: 0, totalPnl: 0 }
  );

  const roiPct =
    totals.totalInvestment
      ? ((totals.totalValue - totals.totalInvestment) / totals.totalInvestment) * 100
      : 0;

  const pnlColor =
    totals.dailyPnl >= 0 ? "text-green-600" : "text-red-600";

  return (
    <div className="mb-3">
      <div
        className="flex flex-wrap gap-4 items-center p-3 rounded-lg
                   bg-gray-50 dark:bg-gray-700/50 text-gray-800 dark:text-gray-200 cursor-pointer
                   hover:bg-gray-100 dark:hover:bg-gray-600 transition"
        onClick={() => setExpanded(!expanded)}
      >
        <span className="text-gray-600 dark:text-gray-400">
          Account:
          <span className="ml-1 text-blue-600 dark:text-blue-400 font-semibold">
            {accountId}
          </span>
        </span>

        <span className="text-gray-600 dark:text-gray-400">
          Owner:
          <span className="ml-1 text-blue-600 dark:text-blue-400 font-semibold">
            {owner}
          </span>
        </span>

        <span className="text-gray-600 dark:text-gray-400">
          Total Value:
          <span className="ml-1 font-semibold text-gray-900 dark:text-gray-100">
            ${totals.totalValue.toFixed(2)}
          </span>
        </span>

        <span className="text-gray-600 dark:text-gray-400">
          Invested:
          <span className="ml-1 font-semibold text-gray-900 dark:text-gray-100">
            ${totals.totalInvestment.toFixed(2)}
          </span>
        </span>

        <span className={`${pnlColor} font-semibold`}>
          Daily P&L:
          <span className="ml-1">${totals.dailyPnl.toFixed(2)}</span>
        </span>

        <span className={`${pnlColor} font-semibold`}>
          Total P&L:
          <span className="ml-1">${totals.totalPnl.toFixed(2)}</span>
        </span>

        <span className="text-gray-600 dark:text-gray-400">
          ROI:
          <span className="ml-1 font-semibold text-gray-900 dark:text-gray-100">
            {roiPct.toFixed(2)}%
          </span>
        </span>

        <span className="ml-auto text-sm text-gray-500 dark:text-gray-300">
          {expanded ? "▼ Collapse" : "► Expand"}
        </span>
      </div>

      {/* Render children only if expanded */}
      {expanded && (
        <div className="mt-2">{/* Table will be rendered here by parent */}</div>
      )}
    </div>
  );
}

/* ============================
   Main Table Component
============================= */
export default function EtfDetailsTable({ etfMap }) {
  if (!etfMap || Object.keys(etfMap).length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 shadow rounded-xl p-4 text-center text-gray-500">
        No ETF details available.
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-xl p-4 mt-6 overflow-x-auto">
      <h3 className="text-lg font-semibold mb-3 text-gray-700 dark:text-gray-200">
        ETF Details by Account
      </h3>

      {Object.entries(etfMap).map(([accountId, etfs]) => (
        <div key={accountId} className="mb-10">
          {/* Account Summary */}
          <AccountSummary accountId={accountId} owner={etfs[0]?.account_owner} etfs={etfs} />

          {/* ================== TABLE ================== */}
          <table className="min-w-full text-sm text-left border border-gray-800 mt-2">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold">
                <th rowSpan="2" className="px-4 py-2 border">Symbol</th>
                <th colSpan="4" className="px-4 py-2 border text-center">Price</th>
                <th colSpan="2" className="px-4 py-2 border text-center">PNL</th>
                <th rowSpan="2" className="px-4 py-2 border">Total Value</th>
                <th colSpan="5" className="px-4 py-2 border text-center">Investment</th>
              </tr>
              <tr className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold">
                <th className="px-4 py-2 border">Current</th>
                <th className="px-4 py-2 border">Previous</th>
                <th className="px-4 py-2 border">Change</th>
                <th className="px-4 py-2 border">Change %</th>
                <th className="px-4 py-2 border">Daily</th>
                <th className="px-4 py-2 border">Total</th>
                <th className="px-4 py-2 border">Price</th>
                <th className="px-4 py-2 border">Date</th>
                <th className="px-4 py-2 border">Shares</th>
                <th className="px-4 py-2 border">Amount</th>
                <th className="px-4 py-2 border">Change %</th>
              </tr>
            </thead>

            <tbody>
              {etfs.map((s, index) => {
                const dailyChange = s.todays_price - s.previous_price;
                const dailyChangePct = (dailyChange / s.previous_price) * 100;

                return (
                  <tr
                    key={`${accountId}-${s.symbol}-${index}`}
                    className={`border-b hover:bg-gray-50 dark:hover:bg-gray-700 ${
                      s.daily_pnl >= 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    <td className="px-4 py-2 border">
                      <Link
                        to={`/etf/${s.symbol}`}
                        className="text-blue-600 underline hover:text-blue-800"
                      >
                        {s.symbol}
                      </Link>
                    </td>

                    <td className="px-4 py-2 border">${s.todays_price.toFixed(2)}</td>
                    <td className="px-4 py-2 border">${s.previous_price.toFixed(2)}</td>
                    <td className="px-4 py-2 border">${dailyChange.toFixed(2)}</td>
                    <td className="px-4 py-2 border">{dailyChangePct.toFixed(2)}%</td>

                    <td className="px-4 py-2 border">${s.daily_pnl.toFixed(2)}</td>
                    <td className="px-4 py-2 border">${s.pnl_per_etf.toFixed(2)}</td>
                    <td className="px-4 py-2 border">${s.etf_value.toFixed(2)}</td>
                    <td className="px-4 py-2 border">${s.inception_price.toFixed(2)}</td>
                    <td className="px-4 py-2 border">{s.inception_date}</td>
                    <td className="px-4 py-2 border">{s.shares}</td>
                    <td className="px-4 py-2 border">${s.investment_amount.toFixed(2)}</td>
                    <td className="px-4 py-2 border">{s.change_percentage.toFixed(2)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
