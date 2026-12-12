import { z } from "zod";
import {
  createPatientConversation,
  listPatientConversations,
} from "@/modules/ai/conversations/service";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";

export const dynamic = "force-dynamic";

const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
});

export async function GET() {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const conversations = await listPatientConversations(auth.actor);
  return privateJsonResponse({ conversations }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  let title: string | undefined;
  try {
    const body = await request.json();
    const parsed = createConversationSchema.safeParse(body);
    if (parsed.success) title = parsed.data.title;
  } catch {
    // Empty body is valid for creating a new blank conversation
  }

  const created = await createPatientConversation(auth.actor, title);
  if (!created) {
    return privateJsonResponse(
      { error: "Unable to create conversation right now." },
      { status: 503 }
    );
  }

  return privateJsonResponse({ conversation: created }, { status: 201 });
}
