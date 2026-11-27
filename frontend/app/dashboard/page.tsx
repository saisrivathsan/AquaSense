"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronDown,
  CloudRain,
  Filter,
  Layers,
  List,
  Navigation,
  RefreshCw,
  Shield,
  Wifi,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Key,
  Info,
  MapPin,
  Globe,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Share2,
  Maximize2,
  Minimize2,
  Waves,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { cn, SEVERITY_CONFIG, formatRelativeTime } from "@/lib/utils";
import type { IssueCategory, IssueStatus, PredictionZone, RoadClosure, Severity, WaterReport } from "@/types";
import ReportDrawer from "@/components/map/ReportDrawer";
import FilterPanel from "@/components/map/FilterPanel";
import StatsBar from "@/components/map/StatsBar";
import EmergencyRoutingPanel from "@/components/map/EmergencyRoutingPanel";
import ApiKeyModal from "@/components/ApiKeyModal";
import OpenMeteoModal from "@/components/map/OpenMeteoModal";

// ─── Dynamically import Leaflet Map (SSR Disabled for browser window compatibility) ───
const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[520px] rounded-3xl bg-[#0f172a] border border-white/10 flex flex-col items-center justify-center gap-3 text-white">
      <div className="w-8 h-8 rounded-full border-2 border-eco-500 border-t-transparent animate-spin" />
      <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
        Mounting Leaflet OpenStreetMap Engine…
      </span>
    </div>
  ),
});

// ─── Filter Types ─────────────────────────────────────────────────────────────
interface MapFilters {
  severities: Severity[];
  statuses: IssueStatus[];
  categories: IssueCategory[];
  dateRange: string;
}

const DEFAULT_FILTERS: MapFilters = {
  severities: ["low", "medium", "high", "critical"],
  statuses: ["pending", "validated", "in_progress"],
  categories: ["flooding", "waterlogging", "water_quality", "drainage", "contamination"],
  dateRange: "7d",
};

// ─── Main Map Dashboard ───────────────────────────────────────────────────────
export default function MapDashboard() {
  const [reports, setReports] = useState<WaterReport[]>([]);
  const [predictionZones, setPredictionZones] = useState<PredictionZone[]>([]);
  const [roadClosures, setRoadClosures] = useState<RoadClosure[]>([]);
  const [selectedReport, setSelectedReport] = useState<WaterReport | null>(null);
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_FILTERS);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showPredictions, setShowPredictions] = useState(true);
  const [showClosures, setShowClosures] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [showRouting, setShowRouting] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showOpenMeteoModal, setShowOpenMeteoModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeRoutePolyline, setActiveRoutePolyline] = useState<[number, number][] | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [repRes, zoneRes, roadRes] = await Promise.all([
        fetch("/api/reports", { cache: "no-store", headers: { "Pragma": "no-cache" } }),
        fetch("/api/predictions", { cache: "no-store" }),
        fetch("/api/road-closures", { cache: "no-store" }),
      ]);

      if (repRes.ok) {
        const serverReports = await repRes.json();
        let mergedReports = [...serverReports];
        if (typeof window !== "undefined") {
          try {
            const local = JSON.parse(localStorage.getItem("aquasense_user_reports") || "[]");
            if (Array.isArray(local)) {
              local.forEach((lr) => {
                if (lr && lr.id && !mergedReports.some((r) => r.id === lr.id)) {
                  mergedReports.unshift(lr);
                }
              });
            }
          } catch {}
        }
        setReports(mergedReports);

        if (typeof window !== "undefined") {
          try {
            const newlyCreatedId = localStorage.getItem("aquasense_newly_submitted_id");
            if (newlyCreatedId) {
              const target = mergedReports.find((r) => r.id === newlyCreatedId);
              if (target) {
                setSelectedReport(target);
                toast.success(`📍 Focusing on your reported incident: "${target.title}"`);
                localStorage.removeItem("aquasense_newly_submitted_id");
              }
            }
          } catch {}
        }
      }
      if (zoneRes.ok) setPredictionZones(await zoneRes.json());
      if (roadRes.ok) setRoadClosures(await roadRes.json());
    } catch {
      toast.error("Failed to load map telemetry data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);

  const heroSlides = [
    {
      tag: "DISASTER RESPONSE",
      title: "Urban Flood & Runoff Mapping",
      desc: "Crowdsourcing real-time ground waterlogging reports, cross-referenced with satellite elevation grids to forecast neighborhood flash floods.",
      img: "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=1200&q=80",
      accent: "CRITICAL SECTOR 12",
    },
    {
      tag: "TOPOGRAPHY INTELLIGENCE",
      title: "Predictive Inundation Zones",
      desc: "Combining Open-Meteo Elevation API with monsoon rain rates to flag low-lying residential clusters 4 hours before drainage overflow.",
      img: "https://images.unsplash.com/photo-1516214104703-d870798883c5?auto=format&fit=crop&w=1200&q=80",
      accent: "ML CONFIDENCE 94%",
    },
  ];

  const criticalCount = useMemo(
    () => reports.filter((r) => r.severity === "critical").length,
    [reports]
  );

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (!filters.severities.includes(r.severity)) return false;
      if (!filters.statuses.includes(r.status)) return false;
      if (!filters.categories.includes(r.category)) return false;
      return true;
    });
  }, [reports, filters]);

  return (
    <div className="min-h-screen bg-[#0b0f15] text-white flex flex-col font-sans overflow-x-hidden">
      {/* Top Navigation */}
      <Navbar criticalCount={criticalCount} />

      {/* Main Grid Wrapper with Right Rail (Inspired by Image 1 & 2) */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-y-auto p-4 lg:p-8 space-y-8">
          {/* ─── EDITORIAL SPLIT HERO SECTION (Image 1 & 2 Style) ─── */}
          {!isMapExpanded && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
              {/* Left Column: Visual Card with Floating Glass Overlays & Pagination */}
              <div className="xl:col-span-5 relative min-h-[380px] lg:min-h-[460px] rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col justify-between p-6 group">
                <div
                  className="absolute inset-0 bg-cover bg-center transition-all duration-700 group-hover:scale-105"
                  style={{ backgroundImage: `url(${heroSlides[activeHeroSlide].img})` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f15] via-[#0b0f15]/50 to-transparent" />
                </div>

                {/* Top Glass Badge */}
                <div className="relative z-10 flex items-center justify-between">
                  <div className="glass-pill px-3.5 py-1.5 rounded-full flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-eco-500 animate-ping" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-eco-400">
                      {heroSlides[activeHeroSlide].tag}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-white/80 glass-pill px-2.5 py-1 rounded-full">
                    {heroSlides[activeHeroSlide].accent}
                  </span>
                </div>

                {/* Bottom Title & Pagination Control */}
                <div className="relative z-10 space-y-4">
                  <div>
                    <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight">
                      {heroSlides[activeHeroSlide].title}
                    </h2>
                    <p className="text-xs lg:text-sm text-gray-300 mt-2 line-clamp-2 leading-relaxed">
                      {heroSlides[activeHeroSlide].desc}
                    </p>
                  </div>

                  {/* PREV | NEXT Editorial Pagination */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div className="flex items-center gap-1.5">
                      {heroSlides.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveHeroSlide(idx)}
                          className={cn(
                            "h-1.5 rounded-full transition-all",
                            activeHeroSlide === idx ? "w-6 bg-eco-500" : "w-1.5 bg-white/30"
                          )}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-gray-300">
                      <button
                        onClick={() =>
                          setActiveHeroSlide((curr) => (curr === 0 ? heroSlides.length - 1 : curr - 1))
                        }
                        className="hover:text-eco-400 transition"
                      >
                        PREV
                      </button>
                      <span className="text-gray-600">|</span>
                      <button
                        onClick={() =>
                          setActiveHeroSlide((curr) => (curr === heroSlides.length - 1 ? 0 : curr + 1))
                        }
                        className="hover:text-eco-400 transition"
                      >
                        NEXT
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Editorial Metric Cards (Image 1 Style) */}
              <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {/* Solid Lime Civic Trust Card */}
                <div className="bg-[#74a12f] text-[#0b0f15] rounded-3xl p-6 lg:p-8 flex flex-col justify-between shadow-xl relative overflow-hidden group">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0b0f15]" />
                      <span className="text-[11px] font-black uppercase tracking-widest text-[#0b0f15]/80">
                        COMMUNITY TRUST VERIFICATION
                      </span>
                    </div>
                    <h3 className="text-2xl lg:text-3xl font-black leading-tight tracking-tight">
                      +10 PTS PER VERIFIED REPORT
                    </h3>
                    <p className="text-xs font-semibold text-[#0b0f15]/80 leading-relaxed">
                      AI Anti-Spam gates evaluate EXIF metadata, GPS geotags, and computer vision classification to award civic trust credentials.
                    </p>
                  </div>

                  <div className="pt-6 flex items-center justify-between">
                    <Link
                      href="/report"
                      className="px-5 py-2.5 bg-[#0b0f15] hover:bg-[#12171e] text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider transition flex items-center gap-2"
                    >
                      <span>Report Water Issue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <span className="text-3xl font-black tracking-tighter opacity-20">AQUA</span>
                  </div>
                </div>

                {/* Dark Editorial Runoff Prediction Card */}
                <div className="bg-[#111824] border border-white/10 text-white rounded-3xl p-6 lg:p-8 flex flex-col justify-between shadow-xl relative">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-eco-400">
                        TOPOGRAPHY ML
                      </span>
                      <span className="text-3xl font-black text-gray-700">02</span>
                    </div>
                    <h3 className="text-xl lg:text-2xl font-black leading-tight">
                      Predictive Elevation Gradient
                    </h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      Open-Meteo Worldwide 90m Elevation Grid flags low-lying sectors before monsoon runoff accumulates.
                    </p>
                  </div>

                  <div className="pt-6 border-t border-white/10 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">LOW-LYING BASINS</span>
                      <span className="text-sm font-black text-eco-400">{predictionZones.length} Active Corridors</span>
                    </div>
                    <button
                      onClick={() => setShowPredictions((p) => !p)}
                      className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold transition"
                    >
                      {showPredictions ? "Hide Zones" : "Show Zones"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── MASSIVE INTERACTIVE LEAFLET OPENSTREETMAP CANVAS ─── */}
          <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#0b0f15] min-h-[600px] flex flex-col">
            {/* Top Toolbar */}
            <div className="p-4 bg-[#0f172a]/95 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 z-20">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowFilters((p) => !p)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-extrabold uppercase tracking-wider text-gray-200 transition"
                >
                  <Filter className="w-3.5 h-3.5 text-eco-400" />
                  <span>Filter Incidents</span>
                </button>

                <div className="h-4 w-px bg-white/15 hidden sm:block" />

                <div className="hidden sm:flex items-center gap-2 text-xs text-gray-400">
                  <span>Showing</span>
                  <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded-md">
                    {filteredReports.length}
                  </span>
                  <span>of {reports.length} crowdsourced issues</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchData}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition"
                  title="Refresh Telemetry"
                >
                  <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin text-eco-400")} />
                </button>

                <button
                  onClick={() => setIsMapExpanded((p) => !p)}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition"
                  title={isMapExpanded ? "Collapse View" : "Expand Fullscreen"}
                >
                  {isMapExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Real-time Interactive Leaflet + OpenStreetMap Map Engine */}
            <div className="w-full flex-1 min-h-[580px] relative z-10">
              <LeafletMap
                reports={filteredReports}
                zones={predictionZones}
                closures={roadClosures}
                showHeatmap={showHeatmap}
                showPredictions={showPredictions}
                showClosures={showClosures}
                selectedReport={selectedReport}
                onSelectReport={setSelectedReport}
                activeRoutePolyline={activeRoutePolyline}
              />
            </div>

            {/* Layer Control Pill Group (Right Side) */}
            <div className="absolute top-20 right-4 flex flex-col gap-2 z-[1000]">
              <button
                onClick={() => setShowHeatmap((p) => !p)}
                className={cn(
                  "px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 glass-card shadow-lg transition",
                  showHeatmap ? "bg-eco-500 text-white border-eco-400 shadow-eco" : "text-gray-300 hover:bg-white/10"
                )}
              >
                <span>🔥</span>
                <span className="hidden sm:inline">Water Glow</span>
              </button>

              <button
                onClick={() => setShowPredictions((p) => !p)}
                className={cn(
                  "px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 glass-card shadow-lg transition",
                  showPredictions ? "bg-eco-500 text-white border-eco-400 shadow-eco" : "text-gray-300 hover:bg-white/10"
                )}
              >
                <span>⛰️</span>
                <span className="hidden sm:inline">Elevation ML</span>
              </button>

              <button
                onClick={() => setShowClosures((p) => !p)}
                className={cn(
                  "px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 glass-card shadow-lg transition",
                  showClosures ? "bg-eco-500 text-white border-eco-400 shadow-eco" : "text-gray-300 hover:bg-white/10"
                )}
              >
                <span>🚫</span>
                <span className="hidden sm:inline">Road Blocks</span>
              </button>

              <button
                onClick={() => setShowOpenMeteoModal(true)}
                className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 glass-card shadow-lg transition bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30"
                title="Open Live Open-Meteo Hydro-Meteorological Dashboard"
              >
                <span>🌊</span>
                <span className="hidden sm:inline">Open-Meteo DEM</span>
              </button>
            </div>

            {/* Emergency Safe Route Trigger Button */}
            <button
              onClick={() => setShowRouting((p) => !p)}
              className="absolute bottom-6 right-6 flex items-center gap-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-2xl shadow-rose-600/40 transition z-[1000]"
            >
              <Zap className="w-4 h-4" />
              <span>OSRM SAFE EVACUATION ROUTE</span>
            </button>
          </div>
        </div>

        {/* ─── RIGHT VERTICAL EDITORIAL TELEMETRY RAIL (Image 1 Style) ─── */}
        <div className="hidden 2xl:flex w-16 bg-[#0f141c] border-l border-white/10 flex-col items-center justify-between py-8 text-gray-400 select-none">
          <div className="flex flex-col items-center gap-4">
            <span className="w-2.5 h-2.5 rounded-full bg-eco-500 shadow-[0_0_10px_#84cc16]" />
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">SYS</span>
          </div>

          <div className="vertical-rl flex items-center gap-8 text-[11px] font-extrabold uppercase tracking-widest text-gray-400 hover:text-white transition">
            <span>LEAFLET + OSM</span>
            <span>•</span>
            <span>OPEN-METEO 90M</span>
            <span>•</span>
            <span>OSRM ROUTER</span>
          </div>

          <button
            onClick={() => {
              if (typeof window !== "undefined") {
                if (navigator.share) {
                  navigator.share({ title: "AquaSense Map", url: window.location.href });
                } else {
                  navigator.clipboard.writeText(window.location.href);
                  toast.success("Link copied to clipboard!");
                }
              }
            }}
            className="p-3 text-gray-400 hover:text-white rounded-xl hover:bg-white/5 transition"
            title="Share Dashboard"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Sidebar */}
      <AnimatePresence>
        {showFilters && (
          <motion.aside
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-20 bottom-0 left-0 w-80 bg-[#0f141c] border-r border-white/10 overflow-y-auto z-40 shadow-2xl"
          >
            <FilterPanel
              filters={filters}
              onChange={setFilters}
              reportCount={reports.length}
              onClose={() => setShowFilters(false)}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Emergency Routing Panel */}
      <AnimatePresence>
        {showRouting && (
          <EmergencyRoutingPanel
            closures={roadClosures}
            onClose={() => setShowRouting(false)}
            onRouteCalculated={(polyline) => {
              setActiveRoutePolyline(polyline);
            }}
          />
        )}
      </AnimatePresence>

      <OpenMeteoModal open={showOpenMeteoModal} onClose={() => setShowOpenMeteoModal(false)} />

      {/* Report Drawer for Detailed Inspector */}
      <AnimatePresence>
        {selectedReport && (
          <ReportDrawer
            report={selectedReport}
            onClose={() => setSelectedReport(null)}
            onUpvote={(id) => {
              setReports((prev) =>
                prev.map((r) =>
                  r.id === id ? { ...r, upvotes: r.upvotes + 1 } : r
                )
              );
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}