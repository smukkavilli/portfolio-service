import React, { useEffect, useState } from "react";
import api from "../api";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

export default function Chart401k({ refresh }) {
  const [data, setData] = useState([]);
  const [days, setDays] = useState(30);

  useEffect(() => {
    api.get(`/401k/daily/?days=${days}`)
      .then(res => setData(res.data ?? []))
      .catch(err => console.error("Error loading chart data:", err));
  }, [days, refresh]);

  /** --------------------------
   * Safe normalized data
   * -------------------------- */
  const safeData = (data ?? []).map(d => ({
    date: d.date,
    portfolio_value: Number(d.portfolio_value ?? 0),
    pnl_shift: Number(d.pnl_shift ?? 0),
    total_pnl: Number(d.total_pnl ?? 0)
  })).filter((d, idx, arr) => {
    // Remove last item only if its total_pnl is invalid
    if (idx === arr.length - 1) {
      return !(d.total_pnl === 0); // keep if total_pnl is valid, remove if 0 from invalid
    }
    return true; // keep all other items
  });

  /** --------------------------
   * Custom Dot (color-coded)
   * -------------------------- */
  const CustomDot = ({ cx, cy, index }) => {
    if (index === 0) return <circle cx={cx} cy={cy} r={5} fill="#8884d8" />;

    const curr = safeData[index];
    const prev = safeData[index - 1];

    const color = curr.portfolio_value >= prev.portfolio_value ? "green" : "red";

    return (
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={color}
        stroke="#000"
        strokeWidth={1}
      />
    );
  };

  /** --------------------------
   * Custom Tooltip
   * -------------------------- */
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const row = payload[0]?.payload;

      return (
        <div className="bg-dark border border-gray-600 p-2 rounded">
          <p><strong>Date:</strong> {label}</p>
          <p><strong>Total PNL:</strong> {row.total_pnl.toFixed(2)}</p>
          <p><strong>Portfolio Value:</strong> {row.portfolio_value.toFixed(2)}</p>
          <p>
            <strong>PnL Change:</strong>{" "}
            <span style={{ color: row.pnl_shift >= 0 ? "green" : "red" }}>
              {row.pnl_shift >= 0 ? "+" : ""}
              {row.pnl_shift.toFixed(2)}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-card p-4 rounded-xl shadow-md">
      {/* Chart Header */}
      <div className="flex justify-between mb-3">
        <h2 className="text-lg font-semibold">Portfolio Performance</h2>

        <select
          value={days}
          onChange={e => setDays(Number(e.target.value))}
          className="bg-dark border border-gray-600 p-2 rounded"
        >
          <option value={5}>5 Days</option>
          <option value={10}>10 Days</option>
          <option value={30}>1 Month</option>
          <option value={90}>3 Months</option>
          <option value={180}>6 Months</option>
          <option value={365}>1 Year</option>
          <option value={730}>2 Years</option>
          <option value={1000}>3 Years</option>
        </select>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={safeData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="date" fontSize={12} stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" domain={["auto", "auto"]} />
          <Tooltip content={<CustomTooltip />} />

          <Line
            type="monotone"
            dataKey="portfolio_value"
            stroke="#82ca9d"
            strokeWidth={2}
            connectNulls
            isAnimationActive={false}
            dot={<CustomDot />}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
