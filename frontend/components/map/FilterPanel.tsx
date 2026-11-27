"use client";

import React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { IssueCategory, IssueStatus, Severity } from "@/types";
import type { MapFilters } from "@/app/dashboard/page";

const SEVERITIES: Severity[]      = ["low", "medium", "high", "critical"];
const STATUSES:   IssueStatus[]   = ["pending", "validated", "in_progress", "resolved", "rejected"];
const CATEGORIES: IssueCategory[] = ["flooding", "waterlogging", "water_quality", "drainage", "contamination"];
const DATE_RANGES = ["24h", "7d", "30d", "all"] as const;

const SEVERITY_COLORS: Record<Severity, string> = {
  low:      "bg-green-500",
  medium:   "bg-yellow-500",
  high:     "bg-orange-500",
  critical: "bg-red-500",
};

interface Props {
  filters:      MapFilters;
  onChange:     (f: MapFilters) => void;
  reportCount:  number;
  onClose:      () => void;
}

export default function FilterPanel({ filters, onChange, reportCount, onClose }: Props) {
  function toggle<T extends string>(arr: T[], val: T): T[] {
    return arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];
  }

  return (
    <div className="p-5 space-y-6 text-gray-200">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Filters</h2>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-800 transition">
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-sm text-gray-400">
        Showing <strong className="text-white">{reportCount}</strong> reports
      </p>

      {/* Severity */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Severity</h3>
        <div className="grid grid-cols-2 gap-2">
          {SEVERITIES.map((s) => (
            <button
              key={s}
              onClick={() => onChange({ ...filters, severities: toggle(filters.severities, s) })}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-sm capitalize transition border",
                filters.severities.includes(s)
                  ? "border-brand-500 bg-brand-500/10 text-white"
                  : "border-gray-700 text-gray-400 hover:border-gray-600"
              )}
            >
              <span className={cn("w-2 h-2 rounded-full", SEVERITY_COLORS[s])} />
              {s}
            </button>
          ))}
        </div>
      </section>

      {/* Status */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Status</h3>
        <div className="space-y-2">
          {STATUSES.map((s) => (
            <label key={s} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.statuses.includes(s)}
                onChange={() => onChange({ ...filters, statuses: toggle(filters.statuses, s) })}
                className="w-4 h-4 accent-brand-500"
              />
              <span className="text-sm capitalize text-gray-300">{s.replace("_", " ")}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Category */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Category</h3>
        <div className="space-y-2">
          {CATEGORIES.map((c) => (
            <label key={c} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.categories.includes(c)}
                onChange={() => onChange({ ...filters, categories: toggle(filters.categories, c) })}
                className="w-4 h-4 accent-brand-500"
              />
              <span className="text-sm capitalize text-gray-300">{c.replace("_", " ")}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Date range */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Date Range</h3>
        <div className="grid grid-cols-4 gap-1">
          {DATE_RANGES.map((d) => (
            <button
              key={d}
              onClick={() => onChange({ ...filters, dateRange: d })}
              className={cn(
                "py-1.5 rounded-lg text-xs font-medium transition",
                filters.dateRange === d
                  ? "bg-brand-600 text-white"
                  : "bg-gray-800 text-gray-400 hover:bg-gray-700"
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </section>

      {/* Reset */}
      <button
        onClick={() =>
          onChange({
            severities: [...SEVERITIES],
            statuses:   ["pending", "validated", "in_progress"],
            categories: [...CATEGORIES],
            dateRange:  "7d",
          })
        }
        className="w-full py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-sm text-gray-300 transition"
      >
        Reset Filters
      </button>
    </div>
  );
}
