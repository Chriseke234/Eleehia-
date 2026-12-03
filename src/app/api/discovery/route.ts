import { NextResponse } from "next/server";
import { searchDiscoveryCatalog } from "@/modules/discovery/service";

/**
 * GET /api/discovery
 * Publicly discoverable directory of verified Nigerian hospitals, clinics,
 * laboratories, pharmacies, and healthcare professionals.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const state = searchParams.get("state") ?? "all";
  const orgType = searchParams.get("type") ?? "all";

  const results = searchDiscoveryCatalog({ query, state, orgType });
  return NextResponse.json(results, { status: 200 });
}
