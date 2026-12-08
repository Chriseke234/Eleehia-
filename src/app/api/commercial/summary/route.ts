import {
  privateJsonResponse,
  requireApiAdminPermission,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { getPlatformFinancialSummary } from "@/modules/commercial/reporting";

export async function GET(request: Request) {
  const auth = await requireApiAdminPermission("financial_operations");
  if (!auth.ok) return auth.response;

  const limit = await checkDistributedRateLimit({
    operation: "admin_operation",
    userId: auth.actor.userId,
    ipAddress: extractClientIp(request),
    path: "/api/commercial/summary",
  });

  if (!limit.allowed) {
    return privateJsonResponse(
      { error: "Rate limit exceeded. Please wait briefly." },
      { status: 429, headers: buildRateLimitHeaders(limit) }
    );
  }

  const summary = await getPlatformFinancialSummary(auth.actor);
  if (!summary) {
    return privateJsonResponse(
      { error: "Unable to load financial summary." },
      { status: 500 }
    );
  }

  return privateJsonResponse(
    { summary },
    { status: 200, headers: buildRateLimitHeaders(limit) }
  );
}
