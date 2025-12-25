import React, { useState } from "react";

export default function Settings() {
  const [email, setEmail] = useState("user@example.com");
  const [threshold, setThreshold] = useState(2000);
  const [theme, setTheme] = useState("dark");

  const handleSave = () => {
    alert("Settings saved successfully!");
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Settings</h2>

      <div className="bg-card p-6 rounded-xl shadow-md space-y-6 max-w-lg">
        <div>
          <label className="block text-gray-400 text-sm mb-1">Notification Email</label>
          <input
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full p-2 rounded bg-dark border border-gray-700 text-gray-200"
          />
        </div>

        <div>
          <label className="block text-gray-400 text-sm mb-1">PnL Alert Threshold ($)</label>
          <input
            type="number"
            value={threshold}
            onChange={e => setThreshold(Number(e.target.value))}
            className="w-full p-2 rounded bg-dark border border-gray-700 text-gray-200"
          />
        </div>

        <div>
          <label className="block text-gray-400 text-sm mb-1">Theme</label>
          <select
            value={theme}
            onChange={e => setTheme(e.target.value)}
            className="w-full p-2 rounded bg-dark border border-gray-700 text-gray-200"
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>

        <button
          onClick={handleSave}
          className="bg-accent hover:bg-blue-500 text-white px-4 py-2 rounded-lg"
        >
          Save Settings
        </button>
      </div>
    </div>
  );
}
