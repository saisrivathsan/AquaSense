"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ShieldCheck,
  Globe,
  Waves,
  Navigation,
  CloudRain,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function ApiKeyModal({ isOpen, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 10 }}
          className="bg-[#0f172a] border border-white/15 text-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#0b0f15]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-eco-500/20 text-eco-400 rounded-2xl border border-eco-500/30">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-white">100% Free & Open-Source Stack</h3>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[10px] font-black uppercase tracking-wider">
                    0 Keys Needed
                  </span>
                </div>
                <p className="text-xs text-gray-400">AquaSense operates fully without any paid Google Maps keys or credit cards</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-4 text-xs">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>Zero Billing Required — Fully Active</span>
              </div>
              <p className="text-gray-300 leading-relaxed">
                All map views, geotagging, rainfall telemetry, and topography elevation models are powered by free, community-backed open APIs.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-eco-400 font-black">
                  <Globe className="w-4 h-4" />
                  <span>Leaflet + OpenStreetMap</span>
                </div>
                <p className="text-gray-400 leading-relaxed">
                  Interactive real-time map rendering with Dark Matter & OpenStreetMap tiles, custom animated water issue symbols, and clustering.
                </p>
              </div>

              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-cyan-400 font-black">
                  <Waves className="w-4 h-4" />
                  <span>Open-Meteo 90m DEM</span>
                </div>
                <p className="text-gray-400 leading-relaxed">
                  Worldwide Digital Elevation Model calculating terrain slope deltas to predict low-lying neighborhood flash flood zones.
                </p>
              </div>

              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-rose-400 font-black">
                  <Navigation className="w-4 h-4" />
                  <span>OSRM Road Graph</span>
                </div>
                <p className="text-gray-400 leading-relaxed">
                  Open Source Routing Machine providing dynamic safe evacuation navigation avoiding flooded streets.
                </p>
              </div>

              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-black">
                  <CloudRain className="w-4 h-4" />
                  <span>Open-Meteo Weather</span>
                </div>
                <p className="text-gray-400 leading-relaxed">
                  Live monsoon rain rates (mm/hr), humidity, and weather codes without any API keys or rate charges.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-white/10 bg-[#0b0f15] flex items-center justify-between">
            <span className="text-[11px] text-gray-400">AquaSense SIH1291 • Clean Open Stack</span>
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-eco-500 hover:bg-eco-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-eco transition"
            >
              Close & View Live Map
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}