import React from "react";

export default function StatCard({ title, value, color }) {
  return (
    <div className="bg-card p-4 rounded-xl shadow-md flex flex-col">
      <div className="text-gray-400 text-sm">{title}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
