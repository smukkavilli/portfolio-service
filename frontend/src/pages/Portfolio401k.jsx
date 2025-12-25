import React, { useEffect, useState, useMemo } from "react";
import api from "../api";

import StatCard from "../components/StatCard";
import Portfolio401kChart from "../components/Portfolio401kChart";
import FetchPricesButton from "../components/FetchPricesButton";
import EtfDetailsTable from "../components/EtfDetailsTable";

export default function Portfolio401k() {
  // ---- State ---------------------------------------------------
  const [accounts, setAccounts] = useState([]);
  const [activeAccountId, setActiveAccountId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [chartRefresh, setChartRefresh] = useState(0);

  // ---- Derived active account ---------------------------------
  const activeAccount = useMemo(
    () => accounts.find(a => a.accountId === activeAccountId),
    [accounts, activeAccountId]
  );

  // ---- Fetch all 401k accounts --------------------------------
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get("/401k");

      const accountsData = res.data.accounts || [];
      setAccounts(accountsData);

      // Default to first account
      if (!activeAccountId && accountsData.length > 0) {
        setActiveAccountId(accountsData[0].accountId);
      }

      setLastUpdated(new Date().toLocaleString());
      setChartRefresh(r => r + 1);
    } catch (err) {
      console.error("Error fetching 401k data:", err);
    } finally {
      setLoading(false);
    }
  };

  // ---- Initial load -------------------------------------------
  useEffect(() => {
    fetchData();
  }, []);

  // ---- UI ------------------------------------------------------
  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-end">
        <h2 className="text-2xl font-bold">401K Portfolio Overview</h2>

        <div className="text-right">
          {lastUpdated && (
            <p className="text-sm text-gray-400">
              Last updated: <span className="font-medium">{lastUpdated}</span>
            </p>
          )}

          <FetchPricesButton
            area="401k"
            accountId={activeAccountId}
            onComplete={fetchData}
          />
        </div>
      </div>

      {/* Account Tabs */}
      <div className="flex border-b border-gray-700 space-x-4 overflow-x-auto">
        {accounts.map(acc => (
          <button
            key={acc.accountId}
            onClick={() => setActiveAccountId(acc.accountId)}
            className={`pb-2 px-3 text-sm font-medium border-b-2 transition whitespace-nowrap
              ${
                activeAccountId === acc.accountId
                  ? "border-accent text-accent"
                  : "border-transparent text-gray-400 hover:text-gray-200"
              }`}
          >
            {acc.accountName}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <p className="text-gray-400">Refreshing account data...</p>
      )}

      {/* Account Dashboard */}
      {activeAccount && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard
              title="Portfolio Value"
              value={`$${activeAccount.portfolioValue}`}
              color="text-accent"
            />

            <StatCard
              title="Today's PNL"
              value={`$${activeAccount.totalDailyPnl}`}
              color={
                activeAccount.totalDailyPnl >= 0
                  ? "text-green-400"
                  : "text-red-400"
              }
            />

            <StatCard
              title="401K Change"
              value={`$${activeAccount.totalPnl}`}
              color={
                activeAccount.totalPnl >= 0
                  ? "text-green-400"
                  : "text-red-400"
              }
            />

            <StatCard
              title="Date"
              value={new Date().toLocaleDateString()}
              color="text-gray-400"
            />
          </div>

          {/* Chart */}
          <Portfolio401kChart
            refresh={chartRefresh}
            accountId={activeAccount.accountId}
          />

          {/* ETF Table */}
          <EtfDetailsTable etfMap={activeAccount.etfDetails} />
        </>
      )}

      {/* Empty State */}
      {!loading && accounts.length === 0 && (
        <p className="text-gray-400">
          No 401K accounts found.
        </p>
      )}

    </div>
  );
}
