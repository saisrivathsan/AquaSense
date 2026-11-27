import { NextResponse } from "next/server";
import { ALL_INDIA_REPORTS } from "@/app/api/reports/route";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await req.json();
    const { status } = body;

    const report = ALL_INDIA_REPORTS.find((r) => String(r.id) === String(id));
    if (report) {
      report.status = status;
      report.updatedAt = new Date().toISOString();
      return NextResponse.json(report);
    }
    return NextResponse.json({ id, status, updated: true });
  } catch (err) {
    return NextResponse.json({ error: "Failed to update status" }, { status: 500 });
  }
}