import { NavLink } from "react-router-dom";
import { BarChart3, DollarSign, Settings, BookImage } from "lucide-react";

export default function Sidebar() {
  const linkClasses = ({ isActive }) =>
    `flex items-center gap-3 p-2 rounded hover:text-accent ${
      isActive ? "bg-gray-800 text-accent" : "text-gray-300"
    }`;

  return (
    <aside className="w-64 bg-card border-r border-gray-700 flex flex-col">
      <div className="text-2xl font-bold p-4 border-b border-gray-700 text-accent">
        Portfolio
      </div>
      <nav className="flex flex-col p-4 space-y-2">
        <NavLink to="/" className={linkClasses}>
          <BarChart3 /> Dashboard
        </NavLink>
        <NavLink to="/equity" className={linkClasses}>
          <BarChart3 /> Equities
        </NavLink>
        <NavLink to="/401k" className={linkClasses}>
          <BarChart3 /> 401K
        </NavLink>
        <NavLink to="/analyze" className={linkClasses}>
          <BookImage />Analyze
        </NavLink>
        <NavLink to="/deposits" className={linkClasses}>
          <DollarSign /> Deposits
        </NavLink>
        <NavLink to="/settings" className={linkClasses}>
          <Settings /> Settings
        </NavLink>
      </nav>
    </aside>
  );
}
