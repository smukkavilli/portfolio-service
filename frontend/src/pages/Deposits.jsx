import React, { useState, useEffect } from "react";
import api from "../api";
import StatCard from "../components/StatCard";

export default function Deposits() {
  const [deposits, setDeposits] = useState([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    api.get("/deposits/").then(res => {
      setDeposits(res.data);
      const sum = res.data.reduce((acc, d) => acc + d.amount, 0);
      setTotal(sum);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Deposits</h2>
        <button
          className="bg-accent hover:bg-blue-500 text-white px-4 py-2 rounded-lg"
          onClick={() => alert("Add deposit form coming soon!")}
        >
          + Add Deposit
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Total Deposits" value={`$${total.toLocaleString()}`} color="text-accent" />
        <StatCard title="Number of Entries" value={deposits.length} color="text-green-400" />
        <StatCard title="Last Updated" value={new Date().toLocaleDateString()} color="text-gray-400" />
      </div>

      <div className="bg-card p-6 rounded-xl shadow-md">
        <h3 className="text-lg font-semibold mb-4">Deposit History</h3>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-700 text-gray-400">
              <th className="pb-2">Date</th>
              <th className="pb-2">Amount</th>
              <th className="pb-2">Source</th>
            </tr>
          </thead>
          <tbody>
            {deposits.length > 0 ? (
              deposits.map((d, i) => (
                <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/40">
                  <td className="py-2">{new Date(d.date).toLocaleDateString()}</td>
                  <td className="py-2">${d.amount.toLocaleString()}</td>
                  <td className="py-2">{d.source || "—"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="3" className="py-4 text-center text-gray-500">
                  No deposits found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
