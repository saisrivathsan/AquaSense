import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json([
    {
      id: "closure-mumbai-1",
      polyline: [
        { lat: 19.0750, lng: 72.8750 },
        { lat: 19.0775, lng: 72.8785 },
        { lat: 19.0800, lng: 72.8820 },
      ],
      reason: "Severe Waterlogging & Submerged Roadway",
      severity: "critical",
      reportIds: ["1"],
      createdAt: new Date().toISOString(),
    },
    {
      id: "closure-delhi-1",
      polyline: [
        { lat: 28.6670, lng: 77.2290 },
        { lat: 28.6692, lng: 77.2315 },
        { lat: 28.6720, lng: 77.2350 },
      ],
      reason: "Yamuna Floodplain Spillover on Ring Road Underpass",
      severity: "critical",
      reportIds: ["2"],
      createdAt: new Date().toISOString(),
    },
    {
      id: "closure-blr-1",
      polyline: [
        { lat: 12.9240, lng: 77.6740 },
        { lat: 12.9260, lng: 77.6762 },
        { lat: 12.9280, lng: 77.6790 },
      ],
      reason: "Bellandur Service Road Waist-Deep Flooding",
      severity: "high",
      reportIds: ["3"],
      createdAt: new Date().toISOString(),
    },
    {
      id: "closure-chn-1",
      polyline: [
        { lat: 12.9790, lng: 80.2150 },
        { lat: 12.9815, lng: 80.2180 },
        { lat: 12.9840, lng: 80.2210 },
      ],
      reason: "Velachery Storm Canal Backsurge",
      severity: "high",
      reportIds: ["4"],
      createdAt: new Date().toISOString(),
    },
  ]);
}