"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CloudRain,
  Key,
  Menu,
  Search,
  Shield,
  User,
  X,
  Building2,
  LogOut,
  Compass,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ApiKeyModal from "@/components/ApiKeyModal";
import WeatherBadge from "@/components/map/WeatherBadge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

interface Props {
  criticalCount?: number;
}

export default function Navbar({ criticalCount = 0 }: Props) {
  const pathname = usePathname();
  const { user, role, isOfficial, isPlanner, logout } = useAuth();
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dynamic navigation links:
  // Includes Live Map, Report Incident, City Planners OS, and Municipal Triage (for officials)
  const navLinks = [
    { href: "/dashboard", label: "Live Map" },
    { href: "/report", label: "Report Incident" },
    { href: "/planner", label: "City Planners" },
    ...(isOfficial ? [{ href: "/admin", label: "Municipal Triage" }] : []),
  ];

  return (
    <>
      <nav className="h-20 flex-shrink-0 flex items-center justify-between px-4 lg:px-8 bg-[#0f141c]/95 backdrop-blur-xl border-b border-white/10 z-40 sticky top-0">
        {/* Brand Logo */}
        <div className="flex items-center gap-6 lg:gap-8">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-11 h-11 bg-white text-darkrail-950 font-black rounded-full flex items-center justify-center text-lg shadow-lg group-hover:scale-105 transition-all">
              <span className="text-eco-600 font-extrabold text-xl">A</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-white font-extrabold text-lg tracking-tight uppercase">AquaSense</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-eco-500/20 text-eco-400 border border-eco-500/30">
                  SIH1291
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium tracking-wide">Urban Water & Climate Intelligence</p>
            </div>
          </Link>

          {/* Centered Navigation Links */}
          <div className="hidden md:flex items-center gap-6 lg:gap-8 pl-2">
            {navLinks.map(({ href, label }) => {
              const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "relative py-2 text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-1.5",
                    active ? "text-white" : "text-gray-400 hover:text-gray-200"
                  )}
                >
                  {href === "/planner" && <span className="text-cyan-400">🌡</span>}
                  <span>{label}</span>
                  {active && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-eco-500 rounded-full"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right Section Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Critical Incident Alert Pill (Visible to Officials or on Dashboard) */}
          {criticalCount > 0 && isOfficial && (
            <Link
              href="/admin"
              className="hidden sm:flex items-center gap-2 bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold px-3 py-1.5 rounded-full hover:bg-red-500/25 transition"
            >
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>{criticalCount} Critical</span>
            </Link>
          )}

          {/* Weather Widget */}
          <div className="hidden xl:block">
            <WeatherBadge />
          </div>

          {/* Role Indicator & Portal Switcher */}
          {isOfficial ? (
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 hover:bg-blue-500/30 transition"
                title={`Logged in as ${user?.name} (${user?.badgeNumber})`}
              >
                <Building2 className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline">City Official</span>
              </Link>
              <button
                onClick={logout}
                className="p-2 rounded-xl text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition"
                title="Switch to Public Citizen"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isPlanner ? (
            <div className="flex items-center gap-2">
              <Link
                href="/planner"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition"
                title={`Logged in as ${user?.name} (${user?.department})`}
              >
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">City Planner</span>
              </Link>
              <button
                onClick={logout}
                className="p-2 rounded-xl text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition"
                title="Switch to Public Citizen"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition"
              title="Switch Portal (Citizen / Official / Planner)"
            >
              <User className="w-3.5 h-3.5 text-eco-400" />
              <span className="hidden sm:inline">Portals</span>
            </Link>
          )}

          {/* API Key Modal Button */}
          <button
            onClick={() => setShowKeyModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 transition"
            title="Open Source Stack Info"
          >
            <Key className="w-3.5 h-3.5 text-eco-400" />
            <span className="hidden lg:inline">Open Stack</span>
          </button>

          {/* Report Issue Button (Accessible to all roles) */}
          <Link
            href="/report"
            className="flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 bg-eco-500 hover:bg-eco-600 text-white font-bold text-xs rounded-xl shadow-eco transition-all hover:scale-[1.02]"
          >
            <span className="hidden sm:inline">+ REPORT ISSUE</span>
            <span className="sm:hidden">+ REPORT</span>
            <ArrowRight className="w-4 h-4 hidden sm:inline" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen((p) => !p)}
            className="md:hidden p-2 text-gray-400 hover:text-white rounded-xl bg-white/5 border border-white/10"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#0f141c] border-b border-white/10 px-4 py-4 space-y-3 z-30"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider",
                    pathname === href ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
                  )}
                >
                  {label}
                </Link>
              ))}

              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-eco-400 hover:bg-white/5 flex items-center justify-between"
              >
                <span>Current Role: {isOfficial ? "City Official" : isPlanner ? "City Planner" : "Public Citizen"}</span>
                <span>Switch Portal →</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ApiKeyModal open={showKeyModal} onClose={() => setShowKeyModal(false)} />
    </>
  );
}