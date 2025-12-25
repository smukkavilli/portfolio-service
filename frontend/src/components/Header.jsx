// Placeholder for Header.jsx
import React from "react";

export default function Header() {
  return (
    <header className="flex justify-between items-center p-4 border-b border-gray-700 bg-dark">
      <h1 className="text-xl font-semibold">Portfolio Dashboard</h1>
      <div className="text-gray-400">{new Date().toDateString()}</div>
    </header>
  );
}
