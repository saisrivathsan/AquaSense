"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CloudRain,
  X,
  Wind,
  Droplets,
  Gauge,
  Mountain,
  Compass,
  TrendingUp,
  AlertTriangle,
  MapPin,
  RefreshCw,
  Sparkles,
  Crosshair,
  ShieldAlert,
  Clock,
  Thermometer,
  Layers,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface HourlyPoint {
  time: string;
  rain: number;
  rainProb: number;
  temp: number;
}

interface WeatherData {
  city: string;
  coords: { lat: number; lng: number };
  temp: number;
  feelsLike: number;
  rain: number;
  totalRain24h: number;
  maxRainProb24h: number;
  humidity: number;
  windSpeed: number;
  windDir: number;
  pressure: number;
  cloudCover: number;
  elevationMeters: number;
  description: string;
  severity: "critical" | "high" | "medium" | "low";
  floodRisk: string;
  hourly: HourlyPoint[];
  source: string;
}

const PRESET_CITIES = [
  { name: "Mumbai Metropolitan", lat: 19.0760, lng: 72.8777, tag: "Coastal Basin" },
  { name: "Delhi (Yamuna Basin)", lat: 28.6139, lng: 77.2090, tag: "River Floodplain" },
  { name: "Bengaluru Tech Hub", lat: 12.9716, lng: 77.5946, tag: "Lake Catchment" },
  { name: "Chennai Coastal", lat: 13.0827, lng: 80.2707, tag: "Lowland Stormwater" },
  { name: "Guwahati Valley", lat: 26.1445, lng: 91.7362, tag: "Brahmaputra Floodplain" },
  { name: "Kolkata Delta", lat: 22.5726, lng: 88.3639, tag: "Tidal Lowlands" },
  { name: "Hyderabad", lat: 17.3850, lng: 78.4867, tag: "Musi River Basin" },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function OpenMeteoModal({ open, onClose }: Props) {
  const [selectedCity, setSelectedCity] = useState(PRESET_CITIES[0]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeChart, setActiveChart] = useState<"rain_vol" | "rain_prob">("rain_vol");

  const fetchWeatherData = useCallback(async (lat: number, lng: number, city: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/weather?lat=${lat}&lng=${lng}&city=${encodeURIComponent(city)}`);
      if (res.ok) {
        const data: WeatherData = await res.json();
        setWeather(data);
      }
    } catch {
      toast.error("Failed to load live Open-Meteo telemetry");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchWeatherData(selectedCity.lat, selectedCity.lng, selectedCity.name);
    }
  }, [open, selectedCity, fetchWeatherData]);

  // Use GPS location
  const handleUseGPS = () => {
    if (typeof window !== "undefined" && navigator.geolocation) {
      toast.info("Acquiring GPS coordinates for Open-Meteo query…");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lng = Number(pos.coords.longitude.toFixed(4));
          const customCity = {
            name: "Your Live GPS Location",
            lat,
            lng,
            tag: "Hardware GPS Pinpoint",
          };
          setSelectedCity(customCity);
          fetchWeatherData(lat, lng, "Your Live GPS Location");
          toast.success("Loaded Open-Meteo telemetry for your GPS position!");
        },
        () => {
          toast.error("GPS access denied. Please select a city.");
        },
        { enableHighAccuracy: true }
      );
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-[#0f172a] border border-cyan-500/30 text-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111824] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <CloudRain className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white">Open-Meteo Hydro-Meteorological Engine</h2>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  90M DEM LIVE
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Worldwide Digital Elevation Model, monsoon precipitation rates & atmospheric risk metrics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchWeatherData(selectedCity.lat, selectedCity.lng, selectedCity.name)}
              disabled={loading}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition"
              title="Refresh Telemetry"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin text-cyan-400")} />
            </button>
            <button
              onClick={onClose}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* City Selection Pills */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Select Metropolitan Basin or Query GPS
              </span>
              <button
                onClick={handleUseMyGPS}
                className="text-xs font-black text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Use My Exact GPS</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_CITIES.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setSelectedCity(c)}
                  className={cn(
                    "px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border",
                    selectedCity.name === c.name
                      ? "bg-cyan-600 text-white border-cyan-400 shadow-lg shadow-cyan-600/30"
                      : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
                  )}
                >
                  <MapPin className="w-3 h-3" />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Key Meteorological Telemetry Grid */}
          {weather && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* Rain Intensity */}
              <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl space-y-1">
                <div className="flex items-center gap-1 text-cyan-400 font-bold text-[11px] uppercase">
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>Rain Rate</span>
                </div>
                <p className="text-xl font-black text-white">{weather.rain} <span className="text-xs font-medium text-gray-400">mm/h</span></p>
                <span className="text-[9px] text-cyan-300/80 block">Current Doppler</span>
              </div>

              {/* 24h Total Accumulated Rainfall */}
              <div className="p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-2xl space-y-1">
                <div className="flex items-center gap-1 text-blue-400 font-bold text-[11px] uppercase">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>24h Inflow</span>
                </div>
                <p className="text-xl font-black text-white">{weather.totalRain24h} <span className="text-xs font-medium text-gray-400">mm</span></p>
                <span className="text-[9px] text-blue-300/80 block">Accumulated Depth</span>
              </div>

              {/* Open-Meteo 90m DEM Elevation */}
              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-1">
                <div className="flex items-center gap-1 text-emerald-400 font-bold text-[11px] uppercase">
                  <Mountain className="w-3.5 h-3.5" />
                  <span>Ground Height</span>
                </div>
                <p className="text-xl font-black text-white">{weather.elevationMeters} <span className="text-xs font-medium text-gray-400">m</span></p>
                <span className="text-[9px] text-emerald-300/80 block">Open-Meteo 90m DEM</span>
              </div>

              {/* Barometric Pressure (Cyclone & Depression Index) */}
              <div className="p-3.5 bg-purple-500/10 border border-purple-500/30 rounded-2xl space-y-1">
                <div className="flex items-center gap-1 text-purple-400 font-bold text-[11px] uppercase">
                  <Gauge className="w-3.5 h-3.5" />
                  <span>Pressure</span>
                </div>
                <p className="text-xl font-black text-white">{weather.pressure} <span className="text-xs font-medium text-gray-400">hPa</span></p>
                <span className="text-[9px] text-purple-300/80 block">{weather.pressure < 1005 ? "Low Pressure Cell" : "Stable Pressure"}</span>
              </div>

              {/* Temperature & Humidity */}
              <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-1">
                <div className="flex items-center gap-1 text-amber-400 font-bold text-[11px] uppercase">
                  <Thermometer className="w-3.5 h-3.5" />
                  <span>Temperature</span>
                </div>
                <p className="text-xl font-black text-white">{weather.temp}°C</p>
                <span className="text-[9px] text-amber-300/80 block">Feels like {weather.feelsLike}°C</span>
              </div>

              {/* Wind Speed & Direction */}
              <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl space-y-1">
                <div className="flex items-center gap-1 text-rose-400 font-bold text-[11px] uppercase">
                  <Wind className="w-3.5 h-3.5" />
                  <span>Wind Velocity</span>
                </div>
                <p className="text-xl font-black text-white">{weather.windSpeed} <span className="text-xs font-medium text-gray-400">km/h</span></p>
                <span className="text-[9px] text-rose-300/80 block">Dir {weather.windDir}° SW</span>
              </div>
            </div>
          )}

          {/* Real-Time Flood Runoff Alert Card */}
          {weather && (
            <div
              className={cn(
                "p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg",
                weather.severity === "critical"
                  ? "bg-red-500/15 border-red-500/40 text-red-300"
                  : weather.severity === "high"
                  ? "bg-orange-500/15 border-orange-500/40 text-orange-300"
                  : "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
              )}
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-black/40 rounded-xl">
                  <ShieldAlert className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-xs font-black uppercase tracking-wider block text-white">
                    {weather.floodRisk}
                  </span>
                  <span className="text-[11px] text-gray-300">
                    Location: {weather.city} · Elevation {weather.elevationMeters}m above MSL
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right text-xs">
                <strong className="text-white block">{weather.description}</strong>
                <span className="text-[10px] text-gray-400">Max Rain Probability: {weather.maxRainProb24h}%</span>
              </div>
            </div>
          )}

          {/* Interactive 24-Hour Forecast Chart */}
          {weather && weather.hourly && weather.hourly.length > 0 && (
            <div className="p-5 bg-white/5 border border-white/10 rounded-3xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h3 className="font-black text-sm text-white">24-Hour Hourly Precipitation & Flood Projection</h3>
                  <p className="text-[11px] text-gray-400">Hour-by-hour rain volume and probability forecast</p>
                </div>

                <div className="flex items-center p-1 bg-[#0b0f15] border border-white/10 rounded-xl">
                  <button
                    onClick={() => setActiveChart("rain_vol")}
                    className={cn(
                      "px-3 py-1 rounded-lg text-xs font-bold transition",
                      activeChart === "rain_vol"
                        ? "bg-cyan-500 text-white shadow-md"
                        : "text-gray-400 hover:text-white"
                    )}
                  >
                    Rainfall Volume (mm)
                  </button>
                  <button
                    onClick={() => setActiveChart("rain_prob")}
                    className={cn(
                      "px-3 py-1 rounded-lg text-xs font-bold transition",
                      activeChart === "rain_prob"
                        ? "bg-blue-600 text-white shadow-md"
                        : "text-gray-400 hover:text-white"
                    )}
                  >
                    Rain Probability (%)
                  </button>
                </div>
              </div>

              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  {activeChart === "rain_vol" ? (
                    <AreaChart data={weather.hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="rainGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "rgba(255,255,255,0.15)",
                          borderRadius: "12px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                        formatter={(val: number) => [`${val} mm/hr`, "Precipitation"]}
                      />
                      <Area type="monotone" dataKey="rain" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#rainGrad)" />
                    </AreaChart>
                  ) : (
                    <BarChart data={weather.hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "rgba(255,255,255,0.15)",
                          borderRadius: "12px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                        formatter={(val: number) => [`${val}%`, "Rain Probability"]}
                      />
                      <Bar dataKey="rainProb" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-[#111824] flex items-center justify-between text-xs text-gray-400 shrink-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Open-Meteo High-Resolution Worldwide API (0 API Keys • 100% Free)</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition"
          >
            Close Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );
}
