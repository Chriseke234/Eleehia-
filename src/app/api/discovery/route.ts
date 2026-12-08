import { NextResponse } from "next/server";
import { getLiveDiscoveryCatalog } from "@/modules/discovery/service";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

/**
 * GET /api/discovery
 * Public verified care directory search with distributed IP rate limiting
 * and safe short-TTL public cache headers (contains zero private PHI).
 */
export async function GET(request: Request) {
  const limit = await checkDistributedRateLimit({
    operation: "search_discovery",
    ipAddress: extractClientIp(request),
    path: "/api/discovery",
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many directory searches. Please wait a moment." },
      { status: 429, headers: buildRateLimitHeaders(limit) }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const state = searchParams.get("state") ?? "all";
  const orgType = searchParams.get("type") ?? "all";

  const results = await getLiveDiscoveryCatalog({ query, state, orgType });
  return NextResponse.json(results, {
    status: 200,
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      ...buildRateLimitHeaders(limit),
    },
  });
}
