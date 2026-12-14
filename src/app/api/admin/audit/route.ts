import { getAdminSnapshot } from "@/modules/administration/service";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  try {
    const auth = await requireApiPortalAccess("admin");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "admin_operation",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/admin/audit",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many requests. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const snapshot = await getAdminSnapshot();

    return privateJsonResponse(
      {
        aiSafetyEvents: snapshot.aiSafetyEvents,
        auditLogs: snapshot.recentAuditLogs,
        metrics: snapshot.metrics,
      },
      { status: 200, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to refresh safety and audit logs." },
      { status: 500 }
    );
  }
}
