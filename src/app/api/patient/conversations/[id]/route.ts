import { z } from "zod";
import {
  deletePatientConversation,
  getPatientConversationWithMessages,
  renamePatientConversation,
} from "@/modules/ai/conversations/service";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";

export const dynamic = "force-dynamic";

const renameSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(120),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const result = await getPatientConversationWithMessages(auth.actor, id);
  if (!result.ok) {
    return privateJsonResponse({ error: result.error }, { status: result.status });
  }

  return privateJsonResponse(
    {
      conversation: result.conversation,
      messages: result.messages,
    },
    { status: 200 }
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = renameSchema.safeParse(body);
  if (!parsed.success) {
    return privateJsonResponse(
      { error: "Please provide a valid conversation title." },
      { status: 400 }
    );
  }

  const result = await renamePatientConversation(auth.actor, id, parsed.data.title);
  if (!result.ok) {
    return privateJsonResponse({ error: result.error }, { status: result.status });
  }

  return privateJsonResponse({ id, title: result.title }, { status: 200 });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const result = await deletePatientConversation(auth.actor, id);
  if (!result.ok) {
    return privateJsonResponse({ error: result.error }, { status: result.status });
  }

  return privateJsonResponse({ deleted: true, id }, { status: 200 });
}
