import React, { useState } from "react";
import api from "../api";

export default function FetchPricesButton({ onComplete, area }) {
  const [loading, setLoading] = useState(false);

  const handleFetch = async () => {
    setLoading(true);
    try {
      await api.post("/fetch-prices", null, {
        params: { area }
      });
      //alert("Daily prices updated successfully!");

      // 👇 Call parent refresh if provided
      if (onComplete) {
        onComplete(area);
      }
    } catch (error) {
      console.error("Error fetching prices:", error);
      alert("Failed to update prices. Check the server logs.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleFetch}
      disabled={loading}
      className={`px-4 py-2 rounded-lg text-white ${
        loading ? "bg-gray-400" : "bg-accent hover:bg-blue-500"
      }`}
    >
      {loading ? "Fetching..." : "Fetch Prices"}
    </button>
  );
}
