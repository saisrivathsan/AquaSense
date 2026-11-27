"use client";

import React, { useEffect, useState } from "react";
import { CloudRain, Sparkles, Mountain, TrendingUp } from "lucide-react";
import OpenMeteoModal from "@/components/map/OpenMeteoModal";
import { cn } from "@/lib/utils";

interface Weather {
  city: string;
  temp: number;
  feelsLike: number;
  rain: number;
  humidity: number;
  windSpeed: number;
  elevationMeters: number;
  description: string;
  floodRisk: string;
  severity: "critical" | "high" | "medium" | "low";
}

export default function WeatherBadge() {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/weather")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setWeather(d))
      .catch(() => {});
  }, []);

  if (!weather) return null;

  const isSevere = weather.severity === "critical" || weather.severity === "high" || weather.rain >= 7;

  return (
    <>
      <button
        onClick={() => setModalOpen(true)}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition border group shadow-md",
          isSevere
            ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25"
            : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white"
        )}
        title="Click to view Open-Meteo Hydro-Meteorological Dashboard & 90m Elevation"
      >
        <div className="relative">
          <CloudRain className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
          {isSevere && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          )}
        </div>
        <span>{weather.temp}°C</span>
        {weather.rain > 0 ? (
          <span className="text-cyan-400 font-extrabold flex items-center gap-0.5">
            <span>· {weather.rain} mm/h</span>
          </span>
        ) : (
          <span className="text-gray-400">· {weather.description}</span>
        )}
        <span className="hidden xl:inline text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 rounded border border-cyan-500/40">
          90M DEM
        </span>
      </button>

      <OpenMeteoModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
