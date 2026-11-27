"use client";
import React from "react";
import { AlertTriangle, CheckCircle2, Map, TrendingUp } from "lucide-react";
import type { PredictionZone, WaterReport } from "@/types";

export default function StatsBar({ reports, zones }: { reports: WaterReport[]; zones: PredictionZone[] }) {
  const critical  = reports.filter(r => r.severity === "critical").length;
  const resolved  = reports.filter(r => r.status  === "resolved").length;
  const floodRisk = reports.filter(r => r.isFloodRisk).length;

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 glass rounded-2xl px-4 py-2 z-10 whitespace-nowrap text-sm">
      <Stat icon={<Map className="w-4 h-4 text-brand-500" />}    label="Total"    value={reports.length} />
      <div className="w-px h-6 bg-gray-300" />
      <Stat icon={<AlertTriangle className="w-4 h-4 text-red-500" />} label="Critical" value={critical} />
      <div className="w-px h-6 bg-gray-300" />
      <Stat icon={<TrendingUp className="w-4 h-4 text-orange-500" />} label="Flood Risk" value={floodRisk} />
      <div className="w-px h-6 bg-gray-300" />
      <Stat icon={<CheckCircle2 className="w-4 h-4 text-green-500" />} label="Resolved" value={resolved} />
      <div className="w-px h-6 bg-gray-300" />
      <Stat icon={<span className="text-yellow-500 text-base">⚠️</span>} label="Pred. Zones" value={zones.length} />
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <div>
        <p className="text-xs text-gray-500 leading-none">{label}</p>
        <p className="font-bold text-gray-800 leading-tight">{value}</p>
      </div>
    </div>
  );
}
