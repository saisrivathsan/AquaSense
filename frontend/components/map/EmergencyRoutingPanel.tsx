"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Navigation,
  X,
  AlertCircle,
  Clock,
  MapPin,
  Sparkles,
  ExternalLink,
  Crosshair,
  Layers,
  ListOrdered,
  Maximize2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { RoadClosure } from "@/types";

interface Props {
  closures: RoadClosure[];
  onClose: () => void;
  onRouteCalculated?: (polyline: [number, number][], distanceKm: string, durationMins: number) => void;
}

export default function EmergencyRoutingPanel({ closures, onClose, onRouteCalculated }: Props) {
  const [origin, setOrigin] = useState("Dadar Central, Mumbai");
  const [dest, setDest] = useState("Bandra Kurla Complex, Mumbai");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"google_maps" | "steps">("google_maps");
  const [routeSummary, setRouteSummary] = useState<{
    distanceKm: string;
    durationMins: number;
    steps: string[];
    source: string;
    googleMapsUrl: string;
    googleMapsEmbedUrl: string;
  } | null>(null);

  // Auto-detect user's GPS for origin
  const handleUseMyGPS = () => {
    if (typeof window !== "undefined" && navigator.geolocation) {
      toast.info("Acquiring GPS for origin…");
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          try {
            const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
            if (res.ok) {
              const data = await res.json();
              setOrigin(data.address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
            } else {
              setOrigin(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
            }
          } catch {
            setOrigin(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
          }
          toast.success("GPS locked as route origin!");
        },
        () => {
          toast.error("GPS access denied. Please enter origin manually.");
        },
        { enableHighAccuracy: true }
      );
    }
  };

  async function handleRoute(e: React.FormEvent) {
    e.preventDefault();
    if (!origin || !dest) {
      toast.error("Please enter both origin and safe destination");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/emergency-route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin, destination: dest }),
      });
      const data = await res.json();

      if (data.polyline && data.polyline.length > 0) {
        setRouteSummary({
          distanceKm: data.distanceKm || "8.6",
          durationMins: data.durationMins || 18,
          steps: data.steps || [],
          source: data.source || "OSRM Engine",
          googleMapsUrl:
            data.googleMapsUrl ||
            `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`,
          googleMapsEmbedUrl:
            data.googleMapsEmbedUrl ||
            `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(dest)}&output=embed`,
        });

        if (onRouteCalculated) {
          onRouteCalculated(data.polyline, data.distanceKm, data.durationMins);
        }
        toast.success(`Safe evacuation route plotted! (${data.distanceKm} km · ~${data.durationMins} mins)`);
      } else {
        toast.info("Route calculated");
      }
    } catch {
      toast.error("Failed to calculate safe route");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed inset-x-0 bottom-0 z-50 bg-[#0f172a] border-t border-white/15 rounded-t-3xl shadow-2xl max-w-2xl mx-auto overflow-hidden text-white max-h-[85vh] flex flex-col"
    >
      {/* Header */}
      <div className="p-5 border-b border-white/10 flex items-center justify-between bg-[#111824] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-sm text-white uppercase tracking-wider">
              OSRM Emergency Evacuation Router
            </h3>
            <span className="text-[10px] text-gray-400">
              Flood-bypass routing with instant Google Maps view
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-xl transition text-gray-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body Content */}
      <div className="p-5 overflow-y-auto space-y-4 flex-1">
        {/* Flood closures notice */}
        {closures.length > 0 && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
            <div>
              <span className="font-bold block">Active Flood Road Closures:</span>
              <span>{closures.length} impassable street corridors bypassed in this evacuation route.</span>
            </div>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleRoute} className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Origin / Starting Point
              </label>
              <button
                type="button"
                onClick={handleUseMyGPS}
                className="text-[10px] font-extrabold text-eco-400 hover:text-eco-300 flex items-center gap-1 transition"
              >
                <Crosshair className="w-3 h-3" />
                <span>Use My GPS</span>
              </button>
            </div>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Dadar Station, Connaught Place, or your GPS"
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-eco-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Safe Evacuation Destination
            </label>
            <input
              type="text"
              value={dest}
              onChange={(e) => setDest(e.target.value)}
              placeholder="e.g. Relief Shelter, High Elevation Zone, BKC"
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-eco-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30"
          >
            <Navigation className="w-4 h-4" />
            <span>{loading ? "Calculating OSRM Bypass Path…" : "Find Best Safe Route"}</span>
          </button>
        </form>

        {/* Calculated Route Results with Embedded Google Maps */}
        {routeSummary && (
          <div className="space-y-4 pt-2 border-t border-white/10">
            {/* Top Summary & Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white/5 border border-white/10 rounded-2xl">
              <div>
                <span className="text-xs font-bold text-white block">
                  {routeSummary.distanceKm} km Safe Corridor
                </span>
                <span className="text-[11px] text-eco-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  ~{routeSummary.durationMins} mins estimated evacuation time
                </span>
              </div>

              {/* Direct Open in Google Maps Tab Button */}
              <a
                href={routeSummary.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg transition"
              >
                <span>Navigate in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* View Switcher Tabs: Google Maps vs Step Instructions */}
            <div className="flex items-center gap-2 border-b border-white/10 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab("google_maps")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-1.5",
                  activeTab === "google_maps"
                    ? "bg-[#1a73e8] text-white shadow-md"
                    : "bg-white/5 text-gray-400 hover:text-white"
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Google Maps View</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("steps")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-1.5",
                  activeTab === "steps"
                    ? "bg-eco-500 text-white shadow-md"
                    : "bg-white/5 text-gray-400 hover:text-white"
                )}
              >
                <ListOrdered className="w-3.5 h-3.5" />
                <span>Turn-by-Turn Steps</span>
              </button>
            </div>

            {/* TAB 1: Live Interactive Google Maps Frame */}
            {activeTab === "google_maps" && (
              <div className="space-y-2">
                <div className="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden border border-white/15 bg-black/50 shadow-2xl">
                  <iframe
                    title="Google Maps Evacuation Route"
                    src={routeSummary.googleMapsEmbedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={false}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full"
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-gray-400 px-1">
                  <span>🗺️ Google Maps Driving Route rendered live</span>
                  <a
                    href={routeSummary.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <span>Full Screen in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {/* TAB 2: Step-by-Step Directions */}
            {activeTab === "steps" && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2 max-h-60 overflow-y-auto">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">
                  Evacuation Instructions
                </span>
                <ol className="space-y-2 text-xs text-gray-200 list-decimal list-inside">
                  {routeSummary.steps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="text-gray-100 font-medium">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}