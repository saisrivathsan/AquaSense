"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Shield,
  User,
  Building2,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
  MapPin,
  AlertTriangle,
  Waves,
  ShieldCheck,
  Key,
  CreditCard,
  AlertOctagon,
  Copy,
  Compass,
  TreePine,
  Thermometer,
} from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { useAuth, AUTHORIZED_GOV_OFFICIALS, AUTHORIZED_CITY_PLANNERS } from "@/lib/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { loginAsCitizen, loginAsOfficialWithAadhaar, loginAsPlannerWithAadhaar } = useAuth();

  // Citizen form state
  const [citizenName, setCitizenName] = useState("Public Citizen");

  // Official form state
  const [officialAadhaar, setOfficialAadhaar] = useState("1234-5678-9012");
  const [officialError, setOfficialError] = useState<string | null>(null);
  const [isOfficialVerifying, setIsOfficialVerifying] = useState(false);

  // Planner form state
  const [plannerAadhaar, setPlannerAadhaar] = useState("9876-5432-1098");
  const [plannerError, setPlannerError] = useState<string | null>(null);
  const [isPlannerVerifying, setIsPlannerVerifying] = useState(false);

  const handleCitizenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsCitizen(citizenName);
    router.push("/dashboard");
  };

  const handleOfficialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOfficialError(null);
    setIsOfficialVerifying(true);

    setTimeout(() => {
      const res = loginAsOfficialWithAadhaar(officialAadhaar);
      setIsOfficialVerifying(false);
      if (res.success) {
        router.push("/admin");
      } else {
        setOfficialError(res.error || "Invalid Government Official ID.");
      }
    }, 350);
  };

  const handlePlannerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPlannerError(null);
    setIsPlannerVerifying(true);

    setTimeout(() => {
      const res = loginAsPlannerWithAadhaar(plannerAadhaar);
      setIsPlannerVerifying(false);
      if (res.success) {
        router.push("/planner");
      } else {
        setPlannerError(res.error || "Invalid City Planner ID.");
      }
    }, 350);
  };

  return (
    <div className="min-h-screen bg-[#0b0f15] text-white flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-8 flex flex-col justify-center">
        {/* Header Hero */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-eco-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Aadhaar Biometric & Registry-Gated Portals</span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-black text-white tracking-tight">
            Secure Role-Based Portal Gateway
          </h1>
          <p className="text-xs lg:text-sm text-gray-400 leading-relaxed max-w-2xl mx-auto">
            Public Citizens access open crowdsourced mapping. Municipal Officials and City Planners require mandatory 12-digit Government Aadhaar verification.
          </p>
        </div>

        {/* 3 Distinct Portals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
          {/* ─── PORTAL 1: Public Citizen Portal ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-[#111824] border border-white/10 hover:border-eco-500/50 rounded-3xl p-6 shadow-2xl flex flex-col justify-between relative overflow-hidden group transition-all"
          >
            <div className="space-y-4">
              {/* Portal Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-eco-500/20 text-eco-400 border border-eco-500/30 flex items-center justify-center shadow-eco">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">Public Citizen</h2>
                    <span className="text-[11px] font-bold text-eco-400">Default Access • No Admin Rights</span>
                  </div>
                </div>
                <span className="text-[9px] font-black uppercase px-2.5 py-1 bg-eco-500/10 border border-eco-500/30 rounded-full text-eco-400">
                  PUBLIC
                </span>
              </div>

              {/* Feature Checklist */}
              <div className="space-y-2 text-xs text-gray-300">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-eco-400 mt-0.5 shrink-0" />
                  <span>Explore real-time All-India flood & waterlogging map without API keys.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-eco-400 mt-0.5 shrink-0" />
                  <span>Report localized incidents with high-accuracy satellite GPS coordinates.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-eco-400 mt-0.5 shrink-0" />
                  <span>Confirm and upvote genuine hazards to earn Civic Trust points (+10).</span>
                </div>
                <div className="flex items-start gap-2 text-gray-400">
                  <Lock className="w-4 h-4 text-gray-500 mt-0.5 shrink-0" />
                  <span>Strictly locked from modifying flood statuses or accessing municipal triage.</span>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleCitizenSubmit} className="space-y-3 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Citizen Display Name
                  </label>
                  <input
                    type="text"
                    value={citizenName}
                    onChange={(e) => setCitizenName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-eco-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-eco-500 hover:bg-eco-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-eco transition flex items-center justify-center gap-2"
                >
                  <span>Enter Citizen Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between text-[11px] text-gray-400">
              <span>Open to all residents & commuters</span>
              <span>Instant Access</span>
            </div>
          </motion.div>

          {/* ─── PORTAL 2: Government Water Official Portal (Aadhaar Gated) ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-[#0f172a] border border-blue-500/40 hover:border-blue-400 rounded-3xl p-6 shadow-2xl flex flex-col justify-between relative overflow-hidden group transition-all"
          >
            <div className="space-y-4">
              {/* Portal Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">Water Official</h2>
                    <span className="text-[11px] font-bold text-blue-400">Aadhaar Verified • Full Triage</span>
                  </div>
                </div>
                <span className="text-[9px] font-black uppercase px-2.5 py-1 bg-blue-500/20 border border-blue-500/40 rounded-full text-blue-300">
                  OFFICIAL
                </span>
              </div>

              {/* Pregiven Default Authorized Aadhaar Badge */}
              <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-2xl space-y-1 text-xs">
                <div className="flex items-center justify-between text-blue-300 font-bold">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-[11px]">Authorized Water Official ID</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOfficialAadhaar("1234-5678-9012");
                      setOfficialError(null);
                      toast.info("Auto-filled Official Aadhaar");
                    }}
                    className="text-[10px] text-blue-400 hover:text-white underline font-semibold"
                  >
                    Auto-Fill
                  </button>
                </div>
                <p className="font-mono font-black text-xs text-white tracking-widest">
                  1234-5678-9012
                </p>
                <p className="text-[10px] text-gray-300">
                  Officer: <strong className="text-blue-200">Shri Rajesh Sharma</strong> · <span className="text-gray-400">Chief Disaster Officer</span>
                </p>
              </div>

              {/* Error Alert Banner if non-authorized Aadhaar entered */}
              {officialError && (
                <div className="p-2.5 bg-red-500/15 border border-red-500/40 rounded-xl flex items-start gap-2 text-xs text-red-300">
                  <AlertOctagon className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
                  <span className="text-[11px] leading-snug">{officialError}</span>
                </div>
              )}

              {/* Aadhaar Input Form */}
              <form onSubmit={handleOfficialSubmit} className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center justify-between">
                    <span>Officer Aadhaar (12 Digits)</span>
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={officialAadhaar}
                      onChange={(e) => {
                        setOfficialAadhaar(e.target.value);
                        if (officialError) setOfficialError(null);
                      }}
                      placeholder="1234-5678-9012"
                      className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs font-mono tracking-wider focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isOfficialVerifying}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-600/30 transition flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  <span>{isOfficialVerifying ? "Verifying Official Aadhaar…" : "Verify Aadhaar & Login"}</span>
                </button>
              </form>
            </div>

            <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between text-[11px] text-gray-400">
              <span>National Disaster Registry</span>
              <span className="text-blue-400 font-semibold">Strict Aadhaar Gate</span>
            </div>
          </motion.div>

          {/* ─── PORTAL 3: City Planners Portal (Aadhaar Gated) ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-[#0a1220] border border-cyan-500/40 hover:border-cyan-400 rounded-3xl p-6 shadow-2xl flex flex-col justify-between relative overflow-hidden group transition-all"
          >
            <div className="space-y-4">
              {/* Portal Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                    <Compass className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">City Planner</h2>
                    <span className="text-[11px] font-bold text-cyan-400">Aadhaar Verified • Climate OS</span>
                  </div>
                </div>
                <span className="text-[9px] font-black uppercase px-2.5 py-1 bg-cyan-500/20 border border-cyan-500/40 rounded-full text-cyan-300">
                  PLANNER
                </span>
              </div>

              {/* Pregiven Default Authorized Aadhaar Badge */}
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl space-y-1 text-xs">
                <div className="flex items-center justify-between text-cyan-300 font-bold">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-[11px]">Authorized Planner ID</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlannerAadhaar("9876-5432-1098");
                      setPlannerError(null);
                      toast.info("Auto-filled Planner Aadhaar");
                    }}
                    className="text-[10px] text-cyan-400 hover:text-white underline font-semibold"
                  >
                    Auto-Fill
                  </button>
                </div>
                <p className="font-mono font-black text-xs text-white tracking-widest">
                  9876-5432-1098
                </p>
                <p className="text-[10px] text-gray-300">
                  Planner: <strong className="text-cyan-200">Dr. Ananya Iyer</strong> · <span className="text-gray-400">Chief Urban Climate Architect</span>
                </p>
              </div>

              {/* Error Alert Banner if non-authorized Aadhaar entered */}
              {plannerError && (
                <div className="p-2.5 bg-red-500/15 border border-red-500/40 rounded-xl flex items-start gap-2 text-xs text-red-300">
                  <AlertOctagon className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
                  <span className="text-[11px] leading-snug">{plannerError}</span>
                </div>
              )}

              {/* Aadhaar Input Form */}
              <form onSubmit={handlePlannerSubmit} className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center justify-between">
                    <span>Planner Aadhaar (12 Digits)</span>
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={plannerAadhaar}
                      onChange={(e) => {
                        setPlannerAadhaar(e.target.value);
                        if (plannerError) setPlannerError(null);
                      }}
                      placeholder="9876-5432-1098"
                      className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs font-mono tracking-wider focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isPlannerVerifying}
                  className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-cyan-600/30 transition flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  <span>{isPlannerVerifying ? "Verifying Planner Aadhaar…" : "Verify Aadhaar & Launch OS"}</span>
                </button>
              </form>
            </div>

            <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between text-[11px] text-gray-400">
              <span>Town & Country Planning Registry</span>
              <span className="text-cyan-400 font-semibold">Strict Aadhaar Gate</span>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
