"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Shield,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Search,
  Download,
  Eye,
  RefreshCw,
  Award,
  ChevronRight,
  TrendingUp,
  MapPin,
  Sparkles,
  ExternalLink,
  Layers,
  Building2,
  Lock,
  Ban,
  ArrowRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { cn, SEVERITY_CONFIG, TRUST_CONFIG, formatRelativeTime, getIncidentImage } from "@/lib/utils";
import type { IssueCategory, IssueStatus, Severity, WaterReport } from "@/types";
import { useAuth } from "@/lib/auth-context";

const STATUS_OPTIONS: { value: IssueStatus; label: string; color: string; badge: string }[] = [
  { value: "pending", label: "Pending Review", color: "text-amber-400", badge: "bg-amber-500/10 border-amber-500/30 text-amber-300" },
  { value: "validated", label: "Official Validated", color: "text-blue-400", badge: "bg-blue-500/10 border-blue-500/30 text-blue-300" },
  { value: "in_progress", label: "Dispatch Active", color: "text-purple-400", badge: "bg-purple-500/10 border-purple-500/30 text-purple-300" },
  { value: "resolved", label: "Fixed & Resolved", color: "text-emerald-400", badge: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" },
  { value: "rejected", label: "Dismissed / Fake", color: "text-red-400", badge: "bg-red-500/10 border-red-500/30 text-red-300" },
];

const SEVERITY_PIE_COLORS = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#f97316",
  critical: "#ef4444",
};

export default function AdminPortalPage() {
  const { user, isOfficial, loginAsOfficial } = useAuth();
  const [reports, setReports] = useState<WaterReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWard, setSelectedWard] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("all");
  const [inspectReport, setInspectReport] = useState<WaterReport | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reports", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setReports(data);
      }
    } catch {
      toast.error("Failed to load municipal reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Update Status handler
  const handleUpdateStatus = async (reportId: string, newStatus: IssueStatus) => {
    if (!isOfficial) {
      toast.error("Unauthorized: City Official credentials required.");
      return;
    }
    setUpdatingId(reportId);
    try {
      const res = await fetch(`/api/reports/${reportId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r))
        );
        if (inspectReport?.id === reportId) {
          setInspectReport((prev) => (prev ? { ...prev, status: newStatus } : null));
        }
        toast.success(`Report #${reportId} updated to "${newStatus.replace("_", " ")}"`);
      } else {
        throw new Error();
      }
    } catch {
      toast.error("Failed to update resolution status");
    } finally {
      setUpdatingId(null);
    }
  };

  // Administrative unique wards
  const wards = useMemo(() => {
    const set = new Set<string>();
    reports.forEach((r) => {
      if (r.ward) set.add(r.ward);
    });
    return Array.from(set);
  }, [reports]);

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (selectedWard !== "all" && r.ward !== selectedWard) return false;
      if (selectedStatus !== "all" && r.status !== selectedStatus) return false;
      if (selectedSeverity !== "all" && r.severity !== selectedSeverity) return false;
      if (
        searchQuery &&
        !r.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !r.address.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [reports, selectedWard, selectedStatus, selectedSeverity, searchQuery]);

  // Key KPI stats
  const stats = useMemo(() => {
    const critical = reports.filter((r) => r.severity === "critical").length;
    const pending = reports.filter((r) => r.status === "pending").length;
    const resolved = reports.filter((r) => r.status === "resolved").length;
    const rejected = reports.filter((r) => r.status === "rejected").length;
    const total = reports.length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { critical, pending, resolved, rejected, total, resolutionRate };
  }, [reports]);

  // Chart data
  const severityChartData = useMemo(() => {
    const counts = { low: 0, medium: 0, high: 0, critical: 0 };
    reports.forEach((r) => {
      if (counts[r.severity] !== undefined) counts[r.severity]++;
    });
    return [
      { name: "Low", value: counts.low, fill: SEVERITY_PIE_COLORS.low },
      { name: "Medium", value: counts.medium, fill: SEVERITY_PIE_COLORS.medium },
      { name: "High", value: counts.high, fill: SEVERITY_PIE_COLORS.high },
      { name: "Critical", value: counts.critical, fill: SEVERITY_PIE_COLORS.critical },
    ];
  }, [reports]);

  const wardChartData = useMemo(() => {
    const map: Record<string, number> = {};
    reports.forEach((r) => {
      const w = r.ward || "Unassigned";
      map[w] = (map[w] || 0) + 1;
    });
    return Object.entries(map)
      .map(([ward, count]) => ({ ward, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [reports]);

  // Export GeoJSON
  const handleExportGeoJSON = () => {
    const geojson = {
      type: "FeatureCollection",
      features: filteredReports.map((r) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [r.location.lng, r.location.lat],
        },
        properties: {
          id: r.id,
          title: r.title,
          category: r.category,
          severity: r.severity,
          status: r.status,
          address: r.address,
          ward: r.ward,
          district: r.district,
          createdAt: r.createdAt,
        },
      })),
    };
    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aquasense-telemetry-${new Date().toISOString().split("T")[0]}.geojson`;
    a.click();
    toast.success("Spatial GeoJSON dataset exported successfully");
  };

  // ─── GATE: ACCESS RESTRICTED TO PUBLIC CITIZENS ─────────────────────────────
  if (!isOfficial) {
    return (
      <div className="min-h-screen bg-[#0b0f15] text-white flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0f172a] rounded-3xl p-8 max-w-lg w-full text-center border border-white/15 shadow-2xl space-y-6"
          >
            <div className="w-16 h-16 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-400 bg-blue-500/10 border border-blue-500/30 px-3 py-1 rounded-full">
                MUNICIPAL OFFICIAL GATEWAY
              </span>
              <h1 className="text-2xl lg:text-3xl font-black text-white">Access Restricted</h1>
              <p className="text-xs text-gray-400 leading-relaxed">
                This portal is strictly reserved for Municipal Corporation Officials and Disaster Response Teams to resolve issues, validate citizen claims, and dismiss false reports.
              </p>
            </div>

            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-xs text-gray-300 text-left space-y-2">
              <div className="flex items-center gap-2 text-eco-400 font-bold">
                <span>Public Citizen Privileges:</span>
              </div>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                You can freely explore the live map, inspect water hazards, track flood predictions, upvote verified risks, and submit ground reports.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/dashboard"
                className="flex-1 py-3.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 transition font-bold text-xs uppercase tracking-wider text-center"
              >
                Back to Live Map
              </Link>
              <button
                onClick={() => {
                  loginAsOfficial();
                  toast.success("Unlocked City Official Privileges");
                }}
                className="flex-1 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-600/30 transition flex items-center justify-center gap-2"
              >
                <Shield className="w-4 h-4" />
                <span>Log In as City Official</span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // ─── CITY OFFICIAL MUNICIPAL DASHBOARD ───────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0b0f15] text-white flex flex-col font-sans">
      <Navbar criticalCount={stats.critical} />

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-8 space-y-8">
        {/* Official Authority Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-blue-950/40 via-[#0f172a] to-[#111824] border border-blue-500/30 rounded-3xl shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl lg:text-2xl font-black text-white">Municipal Operations & Triage</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-500/20 text-blue-300 border border-blue-500/40">
                  CITY OFFICIAL
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Badge: <strong className="text-blue-300 font-mono">{user?.badgeNumber || "OFFICIAL-DISASTER-101"}</strong> · Dept: <strong className="text-gray-200">{user?.department || "Flood Control Authority"}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExportGeoJSON}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-gray-200 transition"
            >
              <Download className="w-4 h-4 text-eco-400" />
              <span>Export GeoJSON</span>
            </button>
            <button
              onClick={fetchReports}
              disabled={loading}
              className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition shadow-lg"
              title="Refresh Telemetry"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* Top 4 KPI Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#111824] border border-white/10 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
              <span>Critical Alerts</span>
              <AlertTriangle className="w-4 h-4 text-red-400" />
            </div>
            <p className="text-2xl lg:text-3xl font-black text-red-400">{stats.critical}</p>
            <span className="text-[10px] text-red-400/80 font-medium">Life-safety priority</span>
          </div>

          <div className="p-5 rounded-2xl bg-[#111824] border border-white/10 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
              <span>Pending Review</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl lg:text-3xl font-black text-amber-400">{stats.pending}</p>
            <span className="text-[10px] text-amber-400/80 font-medium">Citizen submissions</span>
          </div>

          <div className="p-5 rounded-2xl bg-[#111824] border border-white/10 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
              <span>Fixed & Resolved</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl lg:text-3xl font-black text-emerald-400">{stats.resolved}</p>
            <span className="text-[10px] text-emerald-400/80 font-medium">Mitigated hazards</span>
          </div>

          <div className="p-5 rounded-2xl bg-[#111824] border border-white/10 space-y-1 shadow-lg">
            <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
              <span>Dismissed Fake</span>
              <Ban className="w-4 h-4 text-red-400" />
            </div>
            <p className="text-2xl lg:text-3xl font-black text-gray-300">{stats.rejected}</p>
            <span className="text-[10px] text-gray-400 font-medium">Spam filtered out</span>
          </div>
        </div>

        {/* Incident Triage Queue Table */}
        <div className="bg-[#111824] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <h2 className="text-lg font-black text-white">Incident Triage & Resolution Queue</h2>
              <p className="text-xs text-gray-400">Validate genuine claims, mark fixed, or dismiss fake submissions</p>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search headline or street…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 w-44"
                />
              </div>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-gray-300 focus:outline-none focus:border-blue-500"
              >
                <option value="all" className="bg-[#0f172a]">All Statuses</option>
                <option value="pending" className="bg-[#0f172a]">Pending Review</option>
                <option value="validated" className="bg-[#0f172a]">Validated</option>
                <option value="in_progress" className="bg-[#0f172a]">Dispatch Active</option>
                <option value="resolved" className="bg-[#0f172a]">Fixed & Resolved</option>
                <option value="rejected" className="bg-[#0f172a]">Dismissed / Fake</option>
              </select>

              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-gray-300 focus:outline-none focus:border-blue-500"
              >
                <option value="all" className="bg-[#0f172a]">All Severities</option>
                <option value="critical" className="bg-[#0f172a]">Critical</option>
                <option value="high" className="bg-[#0f172a]">High</option>
                <option value="medium" className="bg-[#0f172a]">Medium</option>
                <option value="low" className="bg-[#0f172a]">Low</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-[#0b0f15] text-gray-400 uppercase font-black text-[10px] tracking-wider border-b border-white/10">
                <tr>
                  <th className="py-3.5 px-4">Photo Evidence & Incident</th>
                  <th className="py-3.5 px-4">Location / Ward</th>
                  <th className="py-3.5 px-4">Severity</th>
                  <th className="py-3.5 px-4">Current Status</th>
                  <th className="py-3.5 px-4 text-center">Municipal Actions</th>
                  <th className="py-3.5 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 bg-white/[0.02]">
                {filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-500">
                      No reports match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((report) => {
                    const sev = SEVERITY_CONFIG[report.severity];
                    const stat = STATUS_OPTIONS.find((s) => s.value === report.status) || STATUS_OPTIONS[0];
                    const imgUrl = getIncidentImage(report);

                    return (
                      <tr key={report.id} className="hover:bg-white/5 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={imgUrl}
                              alt={report.title}
                              className="w-12 h-12 object-cover rounded-xl border border-white/10 shrink-0"
                            />
                            <div>
                              <p className="font-bold text-white leading-tight">{report.title}</p>
                              <p className="text-[11px] text-gray-400 capitalize">{report.category.replace("_", " ")}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-eco-400 shrink-0" />
                            <div>
                              <span className="font-medium text-gray-200 block">{report.ward || "Zone 1"}</span>
                              <span className="text-[10px] text-gray-400 truncate max-w-[140px] block">
                                {report.address}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase",
                              sev.bgColor,
                              sev.color
                            )}
                          >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: sev.hex }} />
                            {sev.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={cn("px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase border", stat.badge)}>
                            {stat.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {/* 1-Click Municipal Authority Actions */}
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleUpdateStatus(report.id, "validated")}
                              disabled={updatingId === report.id || report.status === "validated"}
                              className={cn(
                                "px-2 py-1 rounded-lg text-[10px] font-bold border transition",
                                report.status === "validated"
                                  ? "bg-blue-600 text-white border-blue-400 opacity-60"
                                  : "bg-white/5 hover:bg-blue-600/30 text-blue-300 border-blue-500/30"
                              )}
                              title="Validate Claim"
                            >
                              Validate
                            </button>

                            <button
                              onClick={() => handleUpdateStatus(report.id, "in_progress")}
                              disabled={updatingId === report.id || report.status === "in_progress"}
                              className={cn(
                                "px-2 py-1 rounded-lg text-[10px] font-bold border transition",
                                report.status === "in_progress"
                                  ? "bg-purple-600 text-white border-purple-400 opacity-60"
                                  : "bg-white/5 hover:bg-purple-600/30 text-purple-300 border-purple-500/30"
                              )}
                              title="Dispatch Response Team"
                            >
                              Dispatch
                            </button>

                            <button
                              onClick={() => handleUpdateStatus(report.id, "resolved")}
                              disabled={updatingId === report.id || report.status === "resolved"}
                              className={cn(
                                "px-2 py-1 rounded-lg text-[10px] font-bold border transition",
                                report.status === "resolved"
                                  ? "bg-emerald-600 text-white border-emerald-400 opacity-60"
                                  : "bg-white/5 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/30"
                              )}
                              title="Mark Fixed & Resolved"
                            >
                              Fix
                            </button>

                            <button
                              onClick={() => handleUpdateStatus(report.id, "rejected")}
                              disabled={updatingId === report.id || report.status === "rejected"}
                              className={cn(
                                "px-2 py-1 rounded-lg text-[10px] font-bold border transition",
                                report.status === "rejected"
                                  ? "bg-red-600 text-white border-red-400 opacity-60"
                                  : "bg-white/5 hover:bg-red-600/30 text-red-300 border-red-500/30"
                              )}
                              title="Dismiss as Fake / Spam"
                            >
                              Dismiss
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setInspectReport(report)}
                            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition"
                            title="Inspect Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Inspect Modal */}
      {inspectReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0f172a] border border-white/15 text-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl space-y-4 p-6"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-400" />
                <h3 className="font-bold text-white text-base">Incident #{inspectReport.id}</h3>
              </div>
              <button onClick={() => setInspectReport(null)} className="text-gray-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <img
              src={getIncidentImage(inspectReport)}
              alt={inspectReport.title}
              className="w-full h-48 object-cover rounded-2xl border border-white/10"
            />

            <div>
              <h4 className="font-bold text-white text-lg">{inspectReport.title}</h4>
              <p className="text-xs text-gray-300 mt-1">{inspectReport.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-white/5 p-4 rounded-2xl border border-white/10">
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Location</span>
                <strong className="text-white">{inspectReport.ward || "Zone 1"}, {inspectReport.district}</strong>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">AI Severity Match</span>
                <strong className="text-emerald-400">
                  {Math.round((inspectReport.aiConfidence || 0.94) * 100)}% Verified
                </strong>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">EXIF Geotag Lock</span>
                <strong className="text-cyan-400 font-mono">
                  {inspectReport.location.lat.toFixed(4)}, {inspectReport.location.lng.toFixed(4)}
                </strong>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Municipal Status</span>
                <strong className="text-amber-300 uppercase font-bold">{inspectReport.status}</strong>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setInspectReport(null)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-xs font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}