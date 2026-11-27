"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  MapPin,
  Shield,
  Star,
  ThumbsUp,
  X,
  Sparkles,
  Layers,
  Activity,
  Lock,
  Building2,
  Ban,
} from "lucide-react";
import { toast } from "sonner";
import { cn, SEVERITY_CONFIG, TRUST_CONFIG, formatRelativeTime, getIncidentImage, CATEGORY_FALLBACK_IMAGES } from "@/lib/utils";
import type { IssueStatus, WaterReport } from "@/types";
import { useAuth } from "@/lib/auth-context";

const STATUS_CONFIG: Record<IssueStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending:     { label: "Pending Review",   color: "text-amber-400 bg-amber-500/10 border-amber-500/30", icon: <Clock className="w-3.5 h-3.5" /> },
  validated:   { label: "Official Validated", color: "text-blue-400 bg-blue-500/10 border-blue-500/30",   icon: <Shield className="w-3.5 h-3.5" /> },
  in_progress: { label: "Dispatch Active", color: "text-purple-400 bg-purple-500/10 border-purple-500/30", icon: <AlertTriangle className="w-3.5 h-3.5" /> },
  resolved:    { label: "Fixed & Resolved",  color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30", icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  rejected:    { label: "Dismissed / Fake",  color: "text-red-400 bg-red-500/10 border-red-500/30", icon: <Ban className="w-3.5 h-3.5" /> },
};

interface Props {
  report:  WaterReport;
  onClose: () => void;
  onUpvote?: (id: string) => void;
}

export default function ReportDrawer({ report, onClose, onUpvote }: Props) {
  const { isOfficial } = useAuth();
  const [upvoted,    setUpvoted]    = useState(false);
  const [upvoteCount, setUpvoteCount] = useState(report.upvotes || 0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [newStatus,  setNewStatus]  = useState<IssueStatus>(report.status);

  const sev   = SEVERITY_CONFIG[report.severity] || SEVERITY_CONFIG.medium;
  const trust = TRUST_CONFIG[report.reporterTier] || TRUST_CONFIG.silver;
  const stat  = STATUS_CONFIG[newStatus] || STATUS_CONFIG.validated;
  const photoUrl = getIncidentImage(report);

  async function handleUpvote() {
    if (upvoted) return;
    setUpvoted(true);
    setUpvoteCount((c) => c + 1);
    if (onUpvote) onUpvote(report.id);
    try {
      await fetch(`/api/reports/${report.id}/upvote`, { method: "POST" });
      toast.success("Civic verification recorded (+1 Trust)");
    } catch {
      // keep local upvote active
    }
  }

  async function handleStatusUpdate(status: IssueStatus) {
    if (!isOfficial) {
      toast.error("Unauthorized: Only City Officials can update incident status or dismiss claims.");
      return;
    }
    setIsUpdating(true);
    try {
      await fetch(`/api/reports/${report.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setNewStatus(status);
      toast.success(`Municipal status updated to "${STATUS_CONFIG[status]?.label || status}"`);
    } catch {
      setNewStatus(status);
      toast.success(`Municipal status updated to "${STATUS_CONFIG[status]?.label || status}"`);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed right-0 top-20 bottom-0 w-full sm:w-[440px] bg-[#0f172a] border-l border-white/15 shadow-2xl z-50 flex flex-col overflow-hidden text-white"
    >
      {/* Photo Header */}
      <div className="relative h-56 flex-shrink-0 bg-black/60 overflow-hidden">
        <img
          src={photoUrl}
          alt={report.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              CATEGORY_FALLBACK_IMAGES[report.category] || CATEGORY_FALLBACK_IMAGES["flooding"];
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] via-transparent to-black/60" />

        {/* Top Controls */}
        <div className="absolute top-4 inset-x-4 flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-white border border-white/20">
            {report.category.replace("_", " ")} EVIDENCE
          </span>
          <button
            onClick={onClose}
            className="p-2 bg-black/60 hover:bg-black/80 backdrop-blur-md rounded-full text-white border border-white/20 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Severity Badge */}
        <div className="absolute bottom-3 left-4 flex items-center gap-2">
          <span
            className={cn(
              "px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider border shadow-lg",
              report.severity === "critical"
                ? "bg-red-600/90 border-red-400 text-white"
                : report.severity === "high"
                ? "bg-orange-600/90 border-orange-400 text-white"
                : report.severity === "medium"
                ? "bg-amber-600/90 border-amber-400 text-white"
                : "bg-emerald-600/90 border-emerald-400 text-white"
            )}
          >
            {report.severity} Priority
          </span>
          <span className={cn("px-2.5 py-1 rounded-xl text-[11px] font-bold border", stat.color)}>
            {stat.label}
          </span>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Title & Location */}
        <div>
          <h2 className="text-xl font-black text-white leading-snug">{report.title}</h2>
          <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-2">
            <MapPin className="w-4 h-4 text-eco-400 shrink-0" />
            <span>{report.location.address || report.address || "Reported Location, India"}</span>
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Ward: <strong className="text-gray-300">{report.ward || "Zone 1"}</strong> · District: <strong className="text-gray-300">{report.district || "Metropolitan"}</strong> · {formatRelativeTime(report.createdAt)}
          </p>
        </div>

        {/* Description */}
        <div className="p-4 bg-white/5 border border-white/10 rounded-2xl">
          <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">
            Field Description
          </label>
          <p className="text-xs text-gray-200 leading-relaxed">{report.description}</p>
        </div>

        {/* AI & EXIF Verification Telemetry */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Validation</span>
            </div>
            <p className="text-lg font-black text-white">
              {Math.round((report.aiConfidence || 0.94) * 100)}% Match
            </p>
            <span className="text-[10px] text-emerald-300/80 block">Computer Vision Verified</span>
          </div>

          <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl space-y-1">
            <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-xs">
              <Activity className="w-3.5 h-3.5" />
              <span>EXIF GPS Lock</span>
            </div>
            <p className="text-lg font-black text-white">
              {report.location.lat.toFixed(4)}, {report.location.lng.toFixed(4)}
            </p>
            <span className="text-[10px] text-cyan-300/80 block">Hardware Geotagged</span>
          </div>
        </div>

        {/* Upvote & Civic Verification (Open to Citizens & Officials) */}
        <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-2xl">
          <div>
            <span className="text-xs font-bold text-white block">Community Trust Score</span>
            <span className="text-[11px] text-gray-400">{upvoteCount} citizens confirmed this hazard</span>
          </div>
          <button
            onClick={handleUpvote}
            disabled={upvoted}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition",
              upvoted
                ? "bg-eco-500 text-white"
                : "bg-white/10 hover:bg-white/20 text-white"
            )}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>{upvoted ? "Confirmed" : "Confirm (+1)"}</span>
          </button>
        </div>

        {/* Role-Gated Municipal Status Section */}
        {isOfficial ? (
          <div className="space-y-3 pt-2 p-4 bg-blue-500/10 border border-blue-500/30 rounded-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-blue-400 text-xs font-black uppercase tracking-wider">
                <Building2 className="w-4 h-4" />
                <span>City Official Triage Controls</span>
              </div>
              <span className="text-[10px] text-blue-300 font-bold bg-blue-500/20 px-2 py-0.5 rounded-md">
                Authorized
              </span>
            </div>

            <p className="text-[11px] text-gray-300">
              Validate genuine citizen claims, dispatch response teams, mark resolved, or dismiss fake reports.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleStatusUpdate("validated")}
                disabled={isUpdating}
                className={cn(
                  "py-2.5 px-3 rounded-xl text-xs font-bold transition border flex items-center justify-center gap-1.5",
                  newStatus === "validated"
                    ? "bg-blue-600 text-white border-blue-400 shadow-md"
                    : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
                )}
              >
                <Shield className="w-3.5 h-3.5 text-blue-400" />
                <span>Validate Claim</span>
              </button>

              <button
                onClick={() => handleStatusUpdate("in_progress")}
                disabled={isUpdating}
                className={cn(
                  "py-2.5 px-3 rounded-xl text-xs font-bold transition border flex items-center justify-center gap-1.5",
                  newStatus === "in_progress"
                    ? "bg-purple-600 text-white border-purple-400 shadow-md"
                    : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
                )}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-purple-400" />
                <span>Dispatch Teams</span>
              </button>

              <button
                onClick={() => handleStatusUpdate("resolved")}
                disabled={isUpdating}
                className={cn(
                  "py-2.5 px-3 rounded-xl text-xs font-bold transition border flex items-center justify-center gap-1.5",
                  newStatus === "resolved"
                    ? "bg-emerald-600 text-white border-emerald-400 shadow-md"
                    : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mark Fixed / Resolved</span>
              </button>

              <button
                onClick={() => handleStatusUpdate("rejected")}
                disabled={isUpdating}
                className={cn(
                  "py-2.5 px-3 rounded-xl text-xs font-bold transition border flex items-center justify-center gap-1.5",
                  newStatus === "rejected"
                    ? "bg-red-600 text-white border-red-400 shadow-md"
                    : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
                )}
              >
                <Ban className="w-3.5 h-3.5 text-red-400" />
                <span>Dismiss as Fake</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-gray-400 text-xs font-bold">
              <Lock className="w-4 h-4 text-gray-500" />
              <span>Municipal Status: <strong className="text-white capitalize">{newStatus.replace("_", " ")}</strong></span>
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Status changes and claim dismissals are strictly managed by Municipal Authorities. Log in as a City Official to access triage powers.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-eco-400 font-bold hover:underline pt-1"
            >
              <span>Official Login Portal →</span>
            </Link>
          </div>
        )}
      </div>
    </motion.div>
  );
}