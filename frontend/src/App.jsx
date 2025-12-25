import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import PortfolioStock from "./pages/PortfolioStock";
import Portfolio401k from "./pages/Portfolio401k";
import Deposits from "./pages/Deposits";
import Settings from "./pages/Settings";
import Analyze from "./pages/Analyze";
import StockChart from "./components/SymbolChart";
import EtfChart from "./components/EtfChart";

export default function App() {
  return (
    <Router>
      <div className="flex h-screen bg-darker text-gray-100">
        <Sidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto p-6">
            <Routes>
              <Route path="/" element={<PortfolioStock />} />
              <Route path="/equity" element={<PortfolioStock />} />
              <Route path="/401k" element={<Portfolio401k />} />
              <Route path="/analyze" element={<Analyze />} />
              <Route path="/deposits" element={<Deposits />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/stock/:stock" element={<StockChart />} />
              <Route path="/etf/:etf" element={<EtfChart />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
}
