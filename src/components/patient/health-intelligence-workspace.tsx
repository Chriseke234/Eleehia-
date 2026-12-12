"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  FileHeart,
  FileText,
  HelpCircle,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Pencil,
  Send,
  Settings,
  ShieldAlert,
  Stethoscope,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import type { AuthenticatedActor } from "@/types/domain";
import type { ConversationTurn, EleehiaAIResponse } from "@/modules/ai/engine";
import type {
  ConversationSummary,
  PersistedConversationMessage,
} from "@/modules/ai/conversations/service";
import type { ProfileUpdateSuggestion } from "@/modules/ai/personalisation/engine";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { clearAllOfflineHealthData } from "@/lib/sync/offline-sync";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  type AttachedMedicalDocument,
  formatDocumentFileSize,
  MedicalDocumentCapture,
} from "@/components/patient/medical-document-capture";
import { FacilityRecommendationCard } from "@/components/patient/facility-recommendation-card";
import { cn } from "@/lib/utilities/format";

const SUGGESTED_PROMPTS = [
  {
    title: "Help me understand my symptoms.",
    subtitle: "Describe what you feel for clear guidance and warning signs",
  },
  {
    title: "Explain my medical test results.",
    subtitle: "Paste lab numbers or upload a photo or PDF report",
  },
  {
    title: "Find a hospital for my medical needs.",
    subtitle: "Match verified facilities by specialty, area, and budget",
  },
  {
    title: "Help me understand my medication.",
    subtitle: "Check usage, side effects, and safety precautions",
  },
  {
    title: "What specialist should I see?",
    subtitle: "Identify the right type of doctor for your concern",
  },
  {
    title: "Help me understand my health records.",
    subtitle: "Review your saved health context in plain language",
  },
] as const;

const SIDEBAR_NAV_LINKS = [
  { label: "Health Records", href: "/patient/records", icon: FileHeart },
  { label: "Appointments", href: "/patient/appointments", icon: Calendar },
  { label: "Find Healthcare", href: "/discover", icon: Building2 },
  { label: "My Health Profile", href: "/patient/profile", icon: UserCheck },
  { label: "Settings", href: "/patient/privacy", icon: Settings },
] as const;

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachmentName?: string | null;
  structuredResponse?: EleehiaAIResponse | null;
}

export interface HealthIntelligenceWorkspaceProps {
  actor: AuthenticatedActor;
  initialConversations: ConversationSummary[];
  hasProfileContext: boolean;
}

/**
 * Full-screen, ChatGPT / Claude / Gemini-inspired Personalised Health Intelligence
 * Workspace (Phases 2, 3, 5, 6, 8) retaining Eleehia's warm paper & botanical identity.
 */
export function HealthIntelligenceWorkspace({
  actor,
  initialConversations,
  hasProfileContext,
}: HealthIntelligenceWorkspaceProps) {
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);

  const [conversations, setConversations] =
    React.useState<ConversationSummary[]>(initialConversations);
  const [activeConversationId, setActiveConversationId] = React.useState<
    string | null
  >(null);
  const [messages, setMessages] = React.useState<ChatMessageItem[]>([]);
  const [loadingConversation, setLoadingConversation] = React.useState(false);

  // Rename state
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");

  // Composer state
  const [input, setInput] = React.useState("");
  const [includeMyRecords, setIncludeMyRecords] = React.useState(true);
  const [showAttachmentTray, setShowAttachmentTray] = React.useState(false);
  const [attachedDoc, setAttachedDoc] =
    React.useState<AttachedMedicalDocument | null>(null);
  const [saveToVault, setSaveToVault] = React.useState(false);
  const [documentType, setDocumentType] = React.useState("lab_report");
  const [documentTitle, setDocumentTitle] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Track which progressive profile suggestions have been confirmed or dismissed
  const [handledSuggestions, setHandledSuggestions] = React.useState<
    Record<string, "saved" | "dismissed" | "saving">
  >({});

  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const threadEndRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  function clearAttachment() {
    setAttachedDoc(null);
    setSaveToVault(false);
    setDocumentTitle("");
    setShowAttachmentTray(false);
  }

  function handleStartNewConversation() {
    setActiveConversationId(null);
    setMessages([]);
    setError(null);
    setInput("");
    clearAttachment();
    setMobileDrawerOpen(false);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function handleSelectConversation(id: string) {
    setError(null);
    setLoadingConversation(true);
    setMobileDrawerOpen(false);

    try {
      const res = await fetch(`/api/patient/conversations/${id}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setError("Unable to open that conversation right now.");
        return;
      }
      const data = (await res.json()) as {
        conversation: ConversationSummary;
        messages: PersistedConversationMessage[];
      };
      setActiveConversationId(data.conversation.id);
      setMessages(
        data.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          attachmentName: m.attachmentName,
          structuredResponse: m.structuredResponse,
        }))
      );
    } catch {
      setError("Network error while loading your conversation.");
    } finally {
      setLoadingConversation(false);
    }
  }

  async function handleSaveRename(id: string) {
    const clean = renameDraft.trim();
    if (clean.length < 2) {
      setRenamingId(null);
      return;
    }

    try {
      const res = await fetch(`/api/patient/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: clean }),
      });
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, title: clean } : c))
        );
      }
    } finally {
      setRenamingId(null);
    }
  }

  async function handleDeleteConversation(id: string) {
    try {
      const res = await fetch(`/api/patient/conversations/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeConversationId === id) {
          handleStartNewConversation();
        }
      }
    } catch {
      setError("Unable to delete conversation right now.");
    }
  }

  async function handleConfirmProfileSuggestion(
    suggestion: ProfileUpdateSuggestion
  ) {
    setHandledSuggestions((prev) => ({ ...prev, [suggestion.id]: "saving" }));
    try {
      const res = await fetch("/api/patient/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(suggestion.patch),
      });
      if (res.ok) {
        setHandledSuggestions((prev) => ({ ...prev, [suggestion.id]: "saved" }));
      } else {
        setHandledSuggestions((prev) => {
          const next = { ...prev };
          delete next[suggestion.id];
          return next;
        });
        setError("Could not save that detail to your profile right now.");
      }
    } catch {
      setHandledSuggestions((prev) => {
        const next = { ...prev };
        delete next[suggestion.id];
        return next;
      });
    }
  }

  async function handleSignOut() {
    await clearAllOfflineHealthData();
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }

  async function sendMessage(
    overrideText?: string,
    overrideDoc?: AttachedMedicalDocument | null
  ) {
    const textToSend = (overrideText ?? input).trim();
    const docToSend = overrideDoc !== undefined ? overrideDoc : attachedDoc;

    if ((!textToSend && !docToSend) || sending) return;

    setError(null);
    setSending(true);

    const userDisplayText =
      textToSend ||
      (docToSend ? `Uploaded medical document: ${docToSend.file.name}` : "");

    const optimisticUserMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: "user",
      content: userDisplayText,
      attachmentName: docToSend?.file.name ?? null,
    };

    const recentHistory: ConversationTurn[] = messages.slice(-6).map((m) => ({
      role: m.role,
      content:
        m.role === "assistant" && m.structuredResponse
          ? `${m.structuredResponse.headline}: ${m.structuredResponse.summary}`.slice(
              0,
              1200
            )
          : m.content.slice(0, 1200),
    }));

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setInput("");
    clearAttachment();

    try {
      let res: Response;
      const effectiveMode = docToSend ? "document_reader" : "companion";

      if (docToSend) {
        const formData = new FormData();
        formData.append("mode", effectiveMode);
        formData.append("message", textToSend);
        formData.append("includeMyRecords", String(includeMyRecords));
        formData.append("saveToVault", String(saveToVault));
        formData.append("documentType", documentType);
        formData.append("captureSource", docToSend.captureSource);
        if (activeConversationId) {
          formData.append("conversationId", activeConversationId);
        }
        if (recentHistory.length > 0) {
          formData.append("conversationHistory", JSON.stringify(recentHistory));
        }
        formData.append("file", docToSend.file);

        res = await fetch("/api/ai/companion", {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch("/api/ai/companion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: effectiveMode,
            message: textToSend,
            includeMyRecords,
            ...(activeConversationId
              ? { conversationId: activeConversationId }
              : {}),
            ...(recentHistory.length > 0
              ? { conversationHistory: recentHistory }
              : {}),
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to process your question right now.");
        return;
      }

      const aiResponse = data as EleehiaAIResponse;

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: aiResponse.summary,
          structuredResponse: aiResponse,
        },
      ]);

      // Update sidebar conversation list if persisted in Supabase
      if (aiResponse.conversationId) {
        const convId = aiResponse.conversationId;
        const convTitle =
          aiResponse.conversationTitle || userDisplayText.slice(0, 56);
        setActiveConversationId(convId);
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === convId);
          const nowIso = new Date().toISOString();
          if (exists) {
            return [
              {
                ...prev.find((c) => c.id === convId)!,
                title: convTitle,
                updatedAt: nowIso,
              },
              ...prev.filter((c) => c.id !== convId),
            ];
          }
          return [
            {
              id: convId,
              title: convTitle,
              lastIntent: aiResponse.intent ?? null,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
            ...prev,
          ];
        });
      }
    } catch {
      setError("Network error while contacting Eleehia Health Guide.");
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-[#F4F6F3] text-slate-800">
      {/* Top Logo & Collapse */}
      <div className="flex h-14 items-center justify-between border-b border-slate-200/80 px-4">
        <BrandLogo href="/patient" size="sm" />
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* New Conversation CTA */}
      <div className="p-3">
        <button
          type="button"
          onClick={handleStartNewConversation}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#2E6B4E] px-3.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#24553E] cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          <span>New conversation</span>
        </button>
      </div>

      {/* Recent Conversations */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-4">
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Recent Conversations
          </p>
          {conversations.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-slate-500">
              Your private conversations will appear here.
            </p>
          ) : (
            <div className="space-y-0.5">
              {conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                const isRenaming = renamingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className={cn(
                      "group flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs transition-colors",
                      isActive
                        ? "bg-white font-semibold text-[#1D4E38] shadow-2xs ring-1 ring-slate-200/80"
                        : "text-slate-700 hover:bg-white/70"
                    )}
                  >
                    <MessageSquare
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        isActive ? "text-[#2E6B4E]" : "text-slate-400"
                      )}
                      aria-hidden="true"
                    />

                    {isRenaming ? (
                      <input
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onBlur={() => void handleSaveRename(conv.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") void handleSaveRename(conv.id);
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                        className="min-w-0 flex-1 rounded border border-[#2E6B4E] bg-white px-1.5 py-0.5 text-xs text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleSelectConversation(conv.id)}
                        className="min-w-0 flex-1 truncate text-left cursor-pointer"
                      >
                        {conv.title}
                      </button>
                    )}

                    {!isRenaming && (
                      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(conv.id);
                            setRenameDraft(conv.title);
                          }}
                          aria-label={`Rename ${conv.title}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteConversation(conv.id)}
                          aria-label={`Delete ${conv.title}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <div className="space-y-1 border-t border-slate-200/80 pt-3">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Care Workspace
          </p>
          <nav aria-label="Health workspace navigation" className="space-y-0.5">
            {SIDEBAR_NAV_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-white hover:text-[#1D4E38]"
                >
                  <Icon
                    className="h-4 w-4 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Patient Footer */}
      <div className="border-t border-slate-200/80 p-3">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-2.5 py-2 ring-1 ring-slate-200/70">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2E6B4E] text-[11px] font-semibold text-white">
              {actor.fullName
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">
                {actor.fullName}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                {hasProfileContext
                  ? "Profile personalisation active"
                  : "Personal Health Account"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            aria-label="Sign out"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#FAFBF9]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-slate-200/80 transition-[width] duration-200 ease-out lg:block",
          sidebarCollapsed ? "w-0 overflow-hidden border-r-0" : "w-72"
        )}
      >
        {!sidebarCollapsed && sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Conversational Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Calm Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 bg-[#FAFBF9]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                className="hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:flex cursor-pointer"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-950">
                Eleehia Health Guide
              </p>
              <p className="hidden truncate text-[11px] text-slate-500 sm:block">
                Personalised health guidance, report explanations &amp; verified
                care navigation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/patient/profile"
              className="hidden h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#C6DFD2] hover:text-[#1D4E38] sm:inline-flex"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              <span>Health Profile</span>
            </Link>
            {messages.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleStartNewConversation}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">New Chat</span>
              </Button>
            )}
          </div>
        </header>

        {/* Scrollable Conversation Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-3xl">
            {loadingConversation ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Loading your conversation...
              </div>
            ) : messages.length === 0 ? (
              /* Welcome Screen (Phase 2) */
              <div className="flex flex-col items-center justify-center py-8 sm:py-14 space-y-8">
                <div className="max-w-xl space-y-3 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E] ring-1 ring-[#C6DFD2]">
                    <Stethoscope className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
                    How can I help with your health today?
                  </h1>
                  <p className="text-pretty text-sm leading-relaxed text-slate-600">
                    I am your personal Eleehia healthcare guide. Ask about
                    symptoms, medications, or lab reports, upload or scan a
                    document, or find verified hospitals suited to your needs.
                  </p>
                </div>

                {/* 6 Suggested Prompts */}
                <div className="grid w-full gap-2.5 sm:grid-cols-2">
                  {SUGGESTED_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => void sendMessage(item.title, null)}
                      className="group rounded-2xl border border-slate-200/90 bg-white p-4 text-left transition-all duration-150 hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/30 hover:shadow-2xs cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-[#1D4E38]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {item.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Conversation Messages */
              <div className="space-y-8 pb-6">
                {messages.map((msg) => {
                  if (msg.role === "user") {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#EAF3EE] px-4 py-3 text-sm leading-relaxed text-slate-900 ring-1 ring-[#C6DFD2]/80 sm:max-w-[75%]">
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                          {msg.attachmentName && (
                            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-medium text-[#1D4E38]">
                              <FileText className="h-3 w-3" aria-hidden="true" />
                              {msg.attachmentName}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  }

                  const resp = msg.structuredResponse;
                  if (!resp) {
                    return (
                      <div
                        key={msg.id}
                        className="text-sm leading-relaxed text-slate-800"
                      >
                        {msg.content}
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="space-y-4">
                      {/* Emergency Urgent Banner */}
                      {resp.redFlagDetected && (
                        <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-950">
                          <AlertTriangle
                            className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
                            aria-hidden="true"
                          />
                          <div className="space-y-1">
                            <p className="text-sm font-semibold">
                              Urgent Medical Attention Recommended
                            </p>
                            <p className="text-xs leading-relaxed">
                              Please seek emergency care immediately or call{" "}
                              <strong>112</strong> (or <strong>767</strong> in
                              Lagos). Do not wait for a routine appointment.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Assistant Editorial Response Header & Main Plain-English Summary */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2E6B4E] text-white">
                            <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                          </div>
                          <h3 className="font-editorial text-lg font-normal text-slate-950">
                            {resp.headline}
                          </h3>
                        </div>

                        <p className="text-sm leading-relaxed text-slate-800">
                          {resp.summary}
                        </p>

                        {resp.uploadedDocument && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3.5 py-2 text-xs text-[#1D4E38]">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              {resp.uploadedDocument.fileName} (
                              {formatDocumentFileSize(
                                resp.uploadedDocument.sizeBytes
                              )}
                              )
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px]">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              {resp.uploadedDocument.vaultNotice}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Structured Medical Explanations */}
                      {resp.keyFindings.length > 0 && (
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {resp.keyFindings.map((finding, idx) => (
                            <div
                              key={`${finding.label}-${idx}`}
                              className="rounded-2xl border border-slate-200/90 bg-white p-3.5 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-900">
                                  {finding.label}
                                </p>
                                <Badge
                                  variant={
                                    finding.status === "urgent"
                                      ? "destructive"
                                      : finding.status === "attention"
                                        ? "warning"
                                        : finding.status === "normal"
                                          ? "default"
                                          : "info"
                                  }
                                >
                                  {finding.value || finding.status}
                                </Badge>
                              </div>
                              <p className="text-xs leading-relaxed text-slate-600">
                                {finding.explanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Verified Hospital Recommendation Cards (Phase 5) */}
                      {resp.facilityRecommendations &&
                        resp.facilityRecommendations.length > 0 && (
                          <div className="space-y-2.5">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2E6B4E]">
                              Recommended Verified Facilities
                              {resp.recommendedSpecialty
                                ? ` · ${resp.recommendedSpecialty}`
                                : ""}
                            </p>
                            <div className="grid gap-3 sm:grid-cols-2">
                              {resp.facilityRecommendations.map((fac) => (
                                <FacilityRecommendationCard
                                  key={fac.id}
                                  facility={fac}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                      {/* Honest Fallback When No Verified Facility Exists */}
                      {resp.recommendationFallback && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                          <p className="text-xs font-semibold text-slate-900">
                            Care Navigation Note
                          </p>
                          <p className="text-xs leading-relaxed text-slate-600">
                            {resp.recommendationFallback}
                          </p>
                          {resp.broadenSearchSuggested && (
                            <Link
                              href="/discover"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3 text-xs font-semibold text-[#1D4E38] hover:bg-[#EAF3EE]"
                            >
                              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Broaden Search in Find Healthcare
                            </Link>
                          )}
                        </div>
                      )}

                      {/* Contextual Follow-Up Questions (One-Tap Interactive Chips) */}
                      {resp.followUpQuestions &&
                        resp.followUpQuestions.length > 0 && (
                          <div className="space-y-2 rounded-2xl border border-[#C6DFD2]/80 bg-[#EAF3EE]/35 p-4">
                            <p className="text-xs font-semibold text-[#1D4E38]">
                              To give you more tailored guidance:
                            </p>
                            <ul className="space-y-1.5 text-xs text-slate-700">
                              {resp.followUpQuestions.map((q) => (
                                <li
                                  key={q}
                                  className="flex items-start justify-between gap-2"
                                >
                                  <span className="leading-relaxed">{q}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setInput(`Regarding "${q}": `);
                                      textareaRef.current?.focus();
                                    }}
                                    className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2E6B4E] ring-1 ring-[#C6DFD2] hover:bg-[#EAF3EE] cursor-pointer"
                                  >
                                    Reply
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {/* Progressive Profile Update Confirmations (Phase 3) */}
                      {resp.profileUpdateSuggestions &&
                        resp.profileUpdateSuggestions.length > 0 && (
                          <div className="space-y-2">
                            {resp.profileUpdateSuggestions.map((sug) => {
                              const state = handledSuggestions[sug.id];
                              if (state === "dismissed") return null;
                              return (
                                <div
                                  key={sug.id}
                                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center"
                                >
                                  <div className="space-y-0.5">
                                    <p className="text-xs font-semibold text-slate-900">
                                      {sug.label}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {sug.description}
                                    </p>
                                  </div>
                                  {state === "saved" ? (
                                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1D4E38]">
                                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                      Saved to Profile
                                    </span>
                                  ) : (
                                    <div className="flex shrink-0 items-center gap-2">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                          setHandledSuggestions((p) => ({
                                            ...p,
                                            [sug.id]: "dismissed",
                                          }))
                                        }
                                      >
                                        Not Now
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        disabled={state === "saving"}
                                        className="bg-[#2E6B4E] hover:bg-[#24553E]"
                                        onClick={() =>
                                          void handleConfirmProfileSuggestion(
                                            sug
                                          )
                                        }
                                      >
                                        {state === "saving"
                                          ? "Saving..."
                                          : "Save to Profile"}
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {/* Next Steps & Questions for Doctor */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2">
                          <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-[#2E6B4E]"
                              aria-hidden="true"
                            />
                            Recommended Next Steps
                          </h4>
                          <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-4">
                            {resp.nextSteps.map((step) => (
                              <li key={step} className="leading-relaxed">
                                {step}
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2">
                          <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <HelpCircle
                              className="h-3.5 w-3.5 text-[#2E6B4E]"
                              aria-hidden="true"
                            />
                            Questions for Your Doctor
                          </h4>
                          <ul className="space-y-1.5 text-xs text-slate-700">
                            {resp.questionsForDoctor.map((q) => (
                              <li key={q} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#2E6B4E] shrink-0" />
                                <span className="leading-relaxed">{q}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Clinical Guidelines & Calm Safety Footer */}
                      <div className="space-y-2 pt-1">
                        {resp.evidenceSources &&
                          resp.evidenceSources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-medium text-slate-500">
                                Guidelines referenced:
                              </span>
                              {resp.evidenceSources.map((src) => (
                                <Badge key={src} variant="secondary">
                                  {src}
                                </Badge>
                              ))}
                            </div>
                          )}
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          {resp.safetyDisclaimer}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {sending && (
                  <div className="flex items-center gap-2.5 text-xs text-slate-500">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3EE] text-[#2E6B4E]">
                      <Stethoscope className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                    </div>
                    <span>Reviewing your question and relevant health context...</span>
                  </div>
                )}

                <div ref={threadEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Pinned Bottom Message Composer */}
        <div className="shrink-0 border-t border-slate-200/80 bg-[#FAFBF9]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:px-6">
          <div className="mx-auto max-w-3xl space-y-2.5">
            {error && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {error}
                </span>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  aria-label="Dismiss error"
                  className="text-rose-600 hover:text-rose-900 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {(showAttachmentTray || attachedDoc) && (
              <MedicalDocumentCapture
                compact
                attached={attachedDoc}
                onAttach={(doc) => setAttachedDoc(doc)}
                onClear={clearAttachment}
                onValidationError={setError}
                documentType={documentType}
                onDocumentTypeChange={setDocumentType}
                saveToVault={saveToVault}
                onSaveToVaultChange={setSaveToVault}
                showVaultToggle={true}
                title={documentTitle}
                onTitleChange={setDocumentTitle}
                showTitleInput={false}
              />
            )}

            <form
              onSubmit={handleFormSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xs focus-within:border-[#2E6B4E] focus-within:ring-2 focus-within:ring-[#2E6B4E]/15"
            >
              <textarea
                ref={textareaRef}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder={
                  attachedDoc
                    ? "Ask a question about your attached medical report (optional)..."
                    : "Message Eleehia Health Guide — ask about symptoms, lab results, medicines, or verified hospitals..."
                }
                className="max-h-36 w-full resize-none bg-transparent px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-1.5 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAttachmentTray((v) => !v)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer",
                      showAttachmentTray || attachedDoc
                        ? "bg-[#EAF3EE] text-[#1D4E38]"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    )}
                  >
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Attach or Scan Report</span>
                  </button>

                  <label className="hidden cursor-pointer items-center gap-1.5 text-[11px] text-slate-500 select-none sm:inline-flex">
                    <input
                      type="checkbox"
                      checked={includeMyRecords}
                      onChange={(e) => setIncludeMyRecords(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#2E6B4E] focus:ring-[#2E6B4E]"
                    />
                    <span>Use my health records</span>
                  </label>
                </div>

                <Button
                  type="submit"
                  size="sm"
                  disabled={(!input.trim() && !attachedDoc) || sending}
                  className="h-8 rounded-xl bg-[#2E6B4E] px-3.5 hover:bg-[#24553E]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{sending ? "Sending..." : "Send"}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
