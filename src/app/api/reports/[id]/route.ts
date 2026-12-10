import { NextResponse } from "next/server";
import {
  decodeCompactReportToken,
  encodeCompactReportToken,
  getReportRecord,
} from "@/lib/database/report-store";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("r");

  const stored = await getReportRecord(id);
  if (stored) {
    return NextResponse.json({
      report: stored,
      shareToken: encodeCompactReportToken(stored),
    });
  }

  if (token) {
    const decoded = decodeCompactReportToken(token);
    if (decoded && decoded.id === id) {
      return NextResponse.json({
        report: decoded,
        shareToken: token,
        restoredFromToken: true,
      });
    }
  }

  return NextResponse.json(
    { error: `Report '${id}' not found` },
    { status: 404 }
  );
}
