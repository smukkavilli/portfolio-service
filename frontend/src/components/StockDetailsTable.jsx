import { Link } from "react-router-dom";

export default function StockDetailsTable({ stocks = [] }) {
  if (!stocks.length) {
    return (
      <div className="bg-white dark:bg-gray-800 shadow rounded-xl p-4 text-center text-gray-500">
        No stock details available.
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-xl p-4 mt-6 overflow-x-auto">
      <h3 className="text-lg font-semibold mb-3 text-gray-700 dark:text-gray-200">
        Stock Details
      </h3>
      <table className="min-w-full text-sm text-left border border-gray-800">
        <thead>
          <tr className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
            <th rowspan="2" className="py-2 px-4 border-r border border-gray-600">Symbol</th>
            <th colspan="4" align="center" className="px-4 py-2 border border-r border-gray-600">Price</th>
            <th colspan="2" align="center" className="px-4 py-2 border sborder-r border-gray-600">PNL</th>
            
            <th rowspan="2" className="py-2 px-4 border-r border border-gray-600">Total Value</th>
            <th colspan="5" align="center" className="px-4 py-2 border border-r border-gray-600">Investment</th>
            
            
          </tr>
          <tr className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
            <th className="px-4 py-2 border border-gray-600">Current</th>
            <th className="px-4 py-2 border border-gray-600">Previous</th>
            <th className="px-4 py-2 border border-gray-600">Change</th>
            <th className="px-4 py-2 border border-r border-gray-600">Change %</th>
            <th rowspan="2" className="px-4 py-2 border border-gray-600">Current</th>
            <th rowspan="2" className="py-2 px-4 border border-r border-gray-600">Total</th>  
            <th rowspan="2" className="py-2 px-4 border border-gray-600">Price</th>
            <th rowspan="2" className="py-2 px-4 border border-gray-600">Date</th>
            <th rowspan="2" className="px-4 py-2 border border-gray-600">Volume</th>
            <th rowspan="2" className="px-4 py-2 border border-gray-600">Amount</th>
            <th rowspan="2" className="px-4 py-2 border-r border border-gray-600">Change %</th>
          </tr>
          
        </thead>
        <tbody>
          {stocks.map((s, idx) => (
            <tr
              key={idx}
              className={`border-b hover:bg-gray-50 dark:hover:bg-gray-700 transition ${
                s.daily_pnl >= 0 ? "text-green-600" : "text-red-500"
              }`}
            >
              <td className="py-2 px-4 border-r border-gray-600">
                <Link to={`/stock/${s.symbol}`} 
                className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800"  >
                  {s.symbol}
                </Link></td>
              <td className="px-4 py-2 border">${s.todays_price.toFixed(2)}</td>
              <td className="px-4 py-2 border">${s.previous_price.toFixed(2)}</td>
              <td className="px-4 py-2 border">${ (s.todays_price - s.previous_price).toFixed(2) }</td>
              <td className="px-4 py-2 border-r border-gray-600">{ ((s.todays_price - s.previous_price)/s.previous_price*100).toFixed(2) } %</td>
              <td className="px-4 py-2 border">${s.daily_pnl.toFixed(2)}</td>
              <td className="px-4 py-2 border-r border-gray-600">${s.pnl_per_stock.toFixed(2)}</td>
              <td className="py-2 px-4 border-r border-gray-600">${s.stock_value.toFixed(2)}</td>
              <td className="py-2 px-4 border">${s.inception_price.toFixed(2)}</td>
              <td className="py-2 px-4 border">{s.inception_date}</td>
              <td className="py-2 px-4 border">{s.shares}</td>
              <td className="py-2 px-4 border">${s.investment_amount.toFixed(2)}</td>
              <td className="py-2 px-4 border-r border-gray-600">{s.change_percentage.toFixed(2)} %</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
