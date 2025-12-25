/* ---------------- helpers ---------------- */

export const   fmtCurrency = (n) =>
  typeof n === "number" ? n.toLocaleString(undefined, { style: "currency", currency: "USD" }) : "—";

export const   fmtPct = (n) => (typeof n === "number" ? `${(n * 100).toFixed(2)}%` : "—");

export const   fmtAsOf = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
};

export const   scoreClass = (score) => {
  if (typeof score !== "number") return "text-gray-900";
  if (score >= 70) return "text-green-600";
  if (score >= 40) return "text-amber-600";
  return "text-red-600";
};

export const   suitabilityClass = (s) => {
  if (!s) return "text-gray-900";
  const   t = s.toLowerCase();
  if (t.includes("high") || t.includes("good") || t.includes("suitable") || t.includes("yes")) return "text-green-600";
  if (t.includes("moderate") || t.includes("mixed")) return "text-amber-600";
  return "text-red-600";
};

export const   posNegClass = (n) => {
  if (typeof n !== "number") return "text-gray-900";
  return n > 0 ? "text-green-600" : n < 0 ? "text-red-600" : "text-gray-900";
};

// Sentiment utils
export const   sentimentClass = (s) => {
  const   v = String(s || "").toLowerCase();
  if (["pos", "positive", "good"].includes(v)) return "text-green-600";
  if (["neg", "negative", "bad"].includes(v)) return "text-red-600";
  return "text-amber-600"; // neutral
};
export const   sentimentIcon = (s) => {
  const   v = String(s || "").toLowerCase();
  if (["pos", "positive", "good"].includes(v)) return "▲";
  if (["neg", "negative", "bad"].includes(v)) return "▼";
  return "●";
};
export const   inferSentiment = (text) => {
  if (!text) return "neu";
  const   t = text.toLowerCase();
  if (/^\s*\+/.test(t) || /uptrend|beat|beats|strong|improv|growth|higher|increase|bull|breakout|support/.test(t))
    return "pos";
  if (/^\s*-/.test(t) || /downtrend|miss|weak|declin|lower|decrease|bear|breakdown|resistance|risk/.test(t))
    return "neg";
  if (/(50d\s*>\s*200d|golden\s*cross)/.test(t)) return "pos";
  if (/(50d\s*<\s*200d|death\s*cross)/.test(t)) return "neg";
  return "neu";
};

// Inline SVG icons
export const   IconGood = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`w-5 h-5 ${props.className || ""}`}>
    <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
  </svg>
);
export const   IconWarn = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`w-5 h-5 ${props.className || ""}`}>
    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
  </svg>
);
export const   IconBad = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`w-5 h-5 ${props.className || ""}`}>
    <path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z" />
  </svg>
);
export const   IconChevron = ({ open }) => (
  <svg viewBox="0 0 24 24" className={`w-5 h-5 transform transition-transform ${open ? "rotate-180" : "rotate-0"}`}>
    <path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
  </svg>
);

// Icon pickers
export const   safetyIcon = (score) =>
  score >= 70 ? <IconGood className="text-green-600" /> : score >= 40 ? <IconWarn className="text-amber-600" /> : <IconBad className="text-red-600" />;

export const   suitabilityIcon = (s) => {
  const   t = String(s || "").toLowerCase();
  if (t.includes("high") || t.includes("good") || t.includes("suitable") || t.includes("yes"))
    return <IconGood className="text-green-600" />;
  if (t.includes("moderate") || t.includes("mixed")) return <IconWarn className="text-amber-600" />;
  return <IconBad className="text-red-600" />;
};

// Tooltip
export const   Tip = ({ label, children }) => (
  <span className="relative group inline-flex items-center">
    {children}
    <span
      className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[125%] whitespace-nowrap
                 rounded bg-gray-900 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100
                 transition-opacity shadow"
    >
      {label}
    </span>
  </span>
);

// Score band + Badge
export const   scoreBand = (score = 0) => {
  if (score >= 70) return { label: "High", cls: "text-green-600", Icon: IconGood };
  if (score >= 40) return { label: "Moderate", cls: "text-amber-600", Icon: IconWarn };
  return { label: "Low", cls: "text-red-600", Icon: IconBad };
};

export const   Badge = ({ children, className = "" }) => (
  <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 ${className}`}>{children}</span>
);
