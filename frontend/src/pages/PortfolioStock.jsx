import React, { useEffect, useState } from "react";
import api from "../api";
import StatCard from "../components/StatCard";
import PortfolioStocksChart from "../components/PortfolioStocksChart";
import FetchPricesButton from "../components/FetchPricesButton";
import StockDetailsTable from "../components/StockDetailsTable";

export default function PortfolioStock() {
  const [portfolio, setPortfolio] = useState({
    portfolioValue: 0,
    totalPnl: 0,
    totalDailyPnl: 0,
    stockDetails: []
  });
  
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [chartRefresh, setChartRefresh] = useState(0);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get("/portfolio/");
      setPortfolio(res.data);
      setLastUpdated(new Date().toLocaleString());
      setChartRefresh(r => r + 1);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Portfolio Overview</h2>

        <div className="text-right">
          {lastUpdated && (
            <p className="text-sm text-gray-400">
              Last updated: <span className="font-medium">{lastUpdated}</span>
            </p>
          )}
          <FetchPricesButton onComplete={fetchData} area="Equities"/>
        </div>
      </div>

      {loading && <p className="text-gray-400">Refreshing data...</p>}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Portfolio Value" value={`$${portfolio.portfolioValue}`} color="text-accent" />

        <StatCard
          title="Today's PNL"
          value={`$${portfolio.totalDailyPnl}`}
          color={portfolio.totalDailyPnl >= 0 ? "text-green-400" : "text-red-400"}
        />

        <StatCard
          title="Portfolio Change"
          value={`$${portfolio.totalPnl}`}
          color={portfolio.totalPnl >= 0 ? "text-green-400" : "text-red-400"}
        />

        <StatCard title="Date" value={new Date().toLocaleDateString()} color="text-gray-400" />
      </div>

      {/* Chart */}
      <PortfolioStocksChart refresh={chartRefresh} />
      
      {/* Table */}
      <StockDetailsTable stocks={portfolio.stockDetails} />

    </div>
  );
}
