import React, { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import api from "../api";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

export default function SymbolChart() {
  const [data, setData] = useState([]);
  const [days, setDays] = useState(30);
  const { stock } = useParams();
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selected, setSelected] = useState("");      
  const [portfolio, setPortfolio] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    console.log("Stock = " + stock);
    try {
      const [res] = await Promise.all([
        api.get(`/stocks/daily/?stock=${stock}&days=${days}`)
      ]);
      //console.log(res.data)
      setData(res.data);
      setLastUpdated(new Date().toLocaleString());
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchData();
  }, [days, refresh]);

 

  const CustomDot = ({ cx, cy, index, payload, dataKey }) => {
    if (index === 0) return <circle cx={cx} cy={cy} r={5} fill="#8884d8" />;
    const prev = data[index - 1];
    const color = payload[dataKey] >= prev[dataKey] ? "green" : "red";
    return <circle cx={cx} cy={cy} r={5} fill={color} stroke="#000" strokeWidth={1} />;
  };

  const safeData = (data ?? []).map(d => ({
    date: d.date,                           // must exist
    stock_value: Number(d.stock_value),     // force number
    value_shift:  Number(d.value_shift)     // force number
  }));

  const trendData = safeData.length >= 2
  ? [
      { date: safeData[0].date, stock_value: safeData[0].stock_value },
      { date: safeData[safeData.length - 1].date, stock_value: safeData[safeData.length - 1].stock_value },
    ]
  : [];

  const trendUp = trendData[1]?.stock_value > trendData[0]?.stock_value;
  const trendColor = trendUp ? "#16a34a" : "#dc2626";

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const valueShift = payload[0]?.payload?.value_shift ?? 0;
      const stock_value = payload.find(p => p.dataKey === "stock_value")?.value ?? null;

      return (
        <div className="bg-dark border border-gray-600 p-2 rounded">
          <p><strong>Date:</strong> {label}</p>
          {stock_value !== null && <p><strong>Stock Price:</strong> {stock_value.toFixed(2)}</p>}
          <p>
            <strong>Daily Change:</strong>{" "}
            <span style={{ color: valueShift >= 0 ? "green" : "red" }}>
              {valueShift >= 0 ? "+" : ""}
              {valueShift.toFixed(2)}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };
  return (
    <div className="bg-card p-4 rounded-xl shadow-md">
      <div className="flex justify-between mb-3">
        <h2 className="text-lg font-semibold">Stock Performance for {stock}</h2>
        {lastUpdated && (
            <p className="text-sm text-white-500 mt-1">
              Last updated: <span className="font-medium">{lastUpdated}</span>
            </p>
          )}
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
      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={safeData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="date" fontSize={12} stroke="#9ca3af"  />
          <YAxis stroke="#9ca3af"  domain={['auto', 'auto']} />
          <Tooltip content={<CustomTooltip />} />
               <Line
                type="monotone"
                dataKey="stock_value"
                stroke="#82ca9d"
                strokeWidth={2}
                isAnimationActive={false}
                connectNulls
                dot={<CustomDot dataKey="stock_value" />}
              />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
