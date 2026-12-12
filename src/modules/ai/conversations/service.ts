import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";
import type { AuthenticatedActor } from "@/types/domain";
import type { EleehiaAIResponse } from "@/modules/ai/engine";

export interface ConversationSummary {
  id: string;
  title: string;
  lastIntent: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PersistedConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachmentName: string | null;
  structuredResponse: EleehiaAIResponse | null;
  createdAt: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidConversationId(id: string | null | undefined): boolean {
  return Boolean(id && UUID_REGEX.test(id));
}

export function deriveConversationTitle(firstMessage: string): string {
  const cleaned = firstMessage.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New health conversation";
  return cleaned.length > 60 ? `${cleaned.slice(0, 57).trim()}...` : cleaned;
}

/**
 * Lists recent conversations belonging STRICTLY to the authenticated patient.
 */
export async function listPatientConversations(
  actor: AuthenticatedActor
): Promise<ConversationSummary[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("ai_conversations")
    .select("id, title, last_intent, created_at, updated_at")
    .eq("user_id", actor.userId)
    .eq("is_archived", false)
    .order("updated_at", { ascending: false })
    .limit(30);

  if (error || !data) return [];

  return data.map((row) => ({
    id: String(row.id),
    title: String(row.title || "Health conversation"),
    lastIntent: (row.last_intent as string | null) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
}

export async function createPatientConversation(
  actor: AuthenticatedActor,
  title?: string
): Promise<ConversationSummary | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  const { data, error } = await supabase
    .from("ai_conversations")
    .insert({
      user_id: actor.userId,
      patient_id: patientRow?.id ?? null,
      title: (title?.trim().slice(0, 120) || "New health conversation"),
    })
    .select("id, title, last_intent, created_at, updated_at")
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: String(data.id),
    title: String(data.title),
    lastIntent: (data.last_intent as string | null) ?? null,
    createdAt: String(data.created_at),
    updatedAt: String(data.updated_at),
  };
}

export async function getPatientConversationWithMessages(
  actor: AuthenticatedActor,
  conversationId: string
): Promise<{
  ok: true;
  conversation: ConversationSummary;
  messages: PersistedConversationMessage[];
} | { ok: false; status: number; error: string }> {
  if (!isValidConversationId(conversationId)) {
    return { ok: false, status: 400, error: "Invalid conversation ID." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, status: 503, error: "Conversation storage unavailable." };
  }

  const { data: conv } = await supabase
    .from("ai_conversations")
    .select("id, title, last_intent, created_at, updated_at")
    .eq("id", conversationId)
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!conv) {
    return { ok: false, status: 404, error: "Conversation not found." };
  }

  const { data: msgRows } = await supabase
    .from("ai_messages")
    .select("id, role, content, attachment_name, structured_response, created_at")
    .eq("conversation_id", conversationId)
    .eq("user_id", actor.userId)
    .order("created_at", { ascending: true })
    .limit(100);

  return {
    ok: true,
    conversation: {
      id: String(conv.id),
      title: String(conv.title),
      lastIntent: (conv.last_intent as string | null) ?? null,
      createdAt: String(conv.created_at),
      updatedAt: String(conv.updated_at),
    },
    messages: (msgRows ?? []).map((m) => ({
      id: String(m.id),
      role: m.role as "user" | "assistant",
      content: String(m.content),
      attachmentName: (m.attachment_name as string | null) ?? null,
      structuredResponse: (m.structured_response as EleehiaAIResponse | null) ?? null,
      createdAt: String(m.created_at),
    })),
  };
}

export async function renamePatientConversation(
  actor: AuthenticatedActor,
  conversationId: string,
  newTitle: string
): Promise<{ ok: true; title: string } | { ok: false; status: number; error: string }> {
  if (!isValidConversationId(conversationId)) {
    return { ok: false, status: 400, error: "Invalid conversation ID." };
  }
  const cleanTitle = newTitle.trim().slice(0, 120);
  if (cleanTitle.length < 2) {
    return { ok: false, status: 400, error: "Title must be at least 2 characters." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, status: 503, error: "Conversation storage unavailable." };
  }

  const { data, error } = await supabase
    .from("ai_conversations")
    .update({ title: cleanTitle, updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", actor.userId)
    .select("id, title")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, status: 404, error: "Conversation not found." };
  }

  return { ok: true, title: String(data.title) };
}

export async function deletePatientConversation(
  actor: AuthenticatedActor,
  conversationId: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!isValidConversationId(conversationId)) {
    return { ok: false, status: 400, error: "Invalid conversation ID." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, status: 503, error: "Conversation storage unavailable." };
  }

  const { data, error } = await supabase
    .from("ai_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", actor.userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, status: 404, error: "Conversation not found." };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "patient",
    action: "ai_conversation.deleted",
    resourceType: "ai_conversations",
    resourceId: conversationId,
    accessContext: "patient_self",
  });

  return { ok: true };
}

/**
 * Persists a user question and assistant response into an owned conversation,
 * creating the conversation automatically on the first message if needed.
 */
export async function persistConversationExchange(params: {
  actor: AuthenticatedActor;
  conversationId?: string | null;
  userMessage: string;
  attachmentName?: string | null;
  assistantResponse: EleehiaAIResponse;
  intent?: string | null;
}): Promise<{ conversationId: string | null; title?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { conversationId: null };

  let activeId =
    params.conversationId && isValidConversationId(params.conversationId)
      ? params.conversationId
      : null;
  let activeTitle: string | undefined;

  if (activeId) {
    const { data: existing } = await supabase
      .from("ai_conversations")
      .select("id, title")
      .eq("id", activeId)
      .eq("user_id", params.actor.userId)
      .maybeSingle();
    if (!existing) {
      activeId = null;
    } else {
      activeTitle = String(existing.title);
    }
  }

  if (!activeId) {
    activeTitle = deriveConversationTitle(params.userMessage);
    const created = await createPatientConversation(params.actor, activeTitle);
    if (!created) return { conversationId: null };
    activeId = created.id;
  }

  const nowIso = new Date().toISOString();

  await supabase.from("ai_messages").insert([
    {
      conversation_id: activeId,
      user_id: params.actor.userId,
      role: "user",
      content: params.userMessage.slice(0, 6000),
      attachment_name: params.attachmentName ?? null,
    },
    {
      conversation_id: activeId,
      user_id: params.actor.userId,
      role: "assistant",
      content: params.assistantResponse.summary.slice(0, 4000),
      structured_response: params.assistantResponse,
    },
  ]);

  const titleToSave =
    activeTitle === "New health conversation"
      ? deriveConversationTitle(params.userMessage)
      : activeTitle;

  await supabase
    .from("ai_conversations")
    .update({
      title: titleToSave,
      last_intent: params.intent ?? null,
      updated_at: nowIso,
    })
    .eq("id", activeId)
    .eq("user_id", params.actor.userId);

  return { conversationId: activeId, title: titleToSave };
}
