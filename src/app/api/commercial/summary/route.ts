import { NextResponse } from "next/server";
import { requireApiAdminPermission } from "@/lib/security/portal-guard";
import { getPlatformFinancialSummary } from "@/modules/commercial/reporting";

export async function GET() {
  const auth = await requireApiAdminPermission("financial_operations");
  if (!auth.ok) return auth.response;

  const summary = await getPlatformFinancialSummary(auth.actor);
  if (!summary) {
    return NextResponse.json(
      { error: "Unable to load financial summary." },
      { status: 500 }
    );
  }

  return NextResponse.json({ summary });
}
