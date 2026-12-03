import { NextResponse } from "next/server";
import { getLiveDiscoveryCatalog } from "@/modules/discovery/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const state = searchParams.get("state") ?? "all";
  const orgType = searchParams.get("type") ?? "all";

  const results = await getLiveDiscoveryCatalog({ query, state, orgType });
  return NextResponse.json(results, { status: 200 });
}
