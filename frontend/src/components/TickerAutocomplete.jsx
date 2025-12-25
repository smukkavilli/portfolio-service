import React, { useEffect, useRef, useState } from "react";
import api from "../api";

export default function TickerAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = "Enter ticker…",
  limit = 10,
}) {
  const [q, setQ] = useState(value || "");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hi, setHi] = useState(-1); // highlighted index
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const blurTimer = useRef(null);

  // Keep in sync with parent
  useEffect(() => setQ(value || ""), [value]);

  // Debounced fetch
  useEffect(() => {
    if (!q || q.length < 1) {
      setItems([]);
      setOpen(false);
      return;
    }
    const id = setTimeout(async () => {
      setLoading(true);
      setHi(-1);
      try {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        const res = await api.get("/tickers/suggest", {
          params: { q, limit },
          signal: controller.signal,
        });
        const results = res.data?.results || [];
        setItems(results);
        setOpen(results.length > 0);
      } catch (e) {
        if (e.name !== "CanceledError" && e.name !== "AbortError") {
          console.error("suggest failed", e);
        }
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(id);
  }, [q, limit]);

  // Outside click closes
  useEffect(() => {
    const onDocClick = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const pick = (sym) => {
    const symu = (sym || "").toUpperCase();
    onChange?.(symu);
    onSelect?.(symu);
    setQ(symu);
    setOpen(false);
    // optional: refocus input if you want
    // inputRef.current?.blur();
  };

  const onKeyDown = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(items.length > 0);
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (hi >= 0 && hi < items.length) pick(items[hi].symbol);
      else if (q) pick(q);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const onBlur = () => {
    // give clicks inside the menu time to fire (onMouseDown)
    blurTimer.current = setTimeout(() => setOpen(false), 120);
  };
  const onFocus = () => {
    if (items.length > 0) setOpen(true);
    if (blurTimer.current) {
      clearTimeout(blurTimer.current);
      blurTimer.current = null;
    }
  };

  return (
    <div className="relative w-full max-w-md" ref={boxRef}>
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          const v = e.target.value.toUpperCase();
          setQ(v);
          onChange?.(v);
        }}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        onFocus={onFocus}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded border border-gray-600 bg-gray-900 text-gray-100 outline-none"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
      />

      {loading && (
        <div className="absolute right-3 top-2.5 w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
      )}

      {open && items.length > 0 && (
        <div
          className="absolute z-50 mt-1 w-full rounded border border-gray-700 bg-gray-900 shadow-lg max-h-72 overflow-auto"
          role="listbox"
        >
          {items.map((it, idx) => (
            <div
              key={`${it.symbol}-${idx}`}
              role="option"
              aria-selected={hi === idx}
              onMouseEnter={() => setHi(idx)}
              onMouseDown={(e) => {
                // use mousedown so it fires before input blur
                e.preventDefault();
                pick(it.symbol);
              }}
              className={`px-3 py-2 cursor-pointer flex justify-between gap-3 ${
                hi === idx ? "bg-gray-800" : ""
              }`}
            >
              <div>
                <div className="text-gray-100 font-medium">{it.symbol}</div>
                <div className="text-xs text-gray-400">
                  {it.name || "—"}
                </div>
              </div>
              <div className="text-xs text-gray-500">
                {it.exchange || it.type || ""}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
