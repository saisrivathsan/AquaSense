import { NextResponse } from "next/server";
export async function POST() {
  // Mock AI response — in prod this calls the FastAPI backend
  await new Promise(r => setTimeout(r, 1500)); // simulate inference delay
  return NextResponse.json({
    isWaterIssue: true, confidence: 0.89, severity: "high",
    message: "✅ Water issue detected — high severity flooding confirmed"
  });
}
