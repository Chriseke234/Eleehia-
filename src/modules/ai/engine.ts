import { z } from "zod";
import { orchestrateEleehiaAI } from "@/modules/ai/orchestrator";
import type {
  LLMAttachment,
  LLMProvider,
  ProvenanceContextItem,
} from "@/modules/ai/types";
import type { ProgressivePatientProfile } from "@/modules/health-records/patient-profile";
import type {
  PatientIntent,
  ProfileUpdateSuggestion,
} from "@/modules/ai/personalisation/engine";
import type {
  CareLevel,
  FacilityRecommendation,
} from "@/modules/ai/recommendations/facility-matcher";
import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";

/**
 * Eleehia AI Public Facade (Backwards-Compatible Entry Point)
 * Delegates to the Hybrid AI Orchestrator (Engine C), combining:
 * - Engine A: Existing Eleehia deterministic clinical intelligence engine
 * - Engine B: Provider-independent LLM engine (Gemini / OpenAI / Anthropic)
 * - Optional minimised PHR & Supabase RAG context (Phase 3 & 4)
 * - Automatic fallback to Engine A if any external LLM is unavailable or fails
 */

export const conversationTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(1500),
});

export type ConversationTurn = z.infer<typeof conversationTurnSchema>;

export const aiCompanionRequestSchema = z.object({
  mode: z.enum(["companion", "document_reader"]),
  message: z
    .string()
    .trim()
    .min(3, "Please enter a question, symptom description, or document text.")
    .max(6000, "Input is too long. Please keep it under 6,000 characters."),
  includeMyRecords: z.boolean().optional().default(false),
  conversationId: z.string().uuid().optional(),
  conversationHistory: z.array(conversationTurnSchema).max(8).optional(),
  patientContext: z
    .object({
      ageGroup: z.string().optional(),
      isPregnant: z.boolean().optional(),
      knownAllergies: z.array(z.string()).optional(),
    })
    .optional(),
});

export type EleehiaAIRequest = z.infer<typeof aiCompanionRequestSchema>;

export interface EleehiaAIResponse {
  engineVersion: string;
  mode: "companion" | "document_reader";
  urgencyLevel: "routine" | "prompt_review" | "urgent_care_escalation";
  redFlagDetected: boolean;
  headline: string;
  summary: string;
  keyFindings: Array<{
    label: string;
    value?: string;
    status: "normal" | "attention" | "urgent" | "info";
    explanation: string;
  }>;
  questionsForDoctor: string[];
  nextSteps: string[];
  evidenceSources: string[];
  knowledgeTopicsMatched: string[];
  safetyDisclaimer: string;
  provenanceTag: "ai_extracted";
  latencyMs: number;
  intent?: PatientIntent;
  personalisationNotes?: string[];
  followUpQuestions?: string[];
  profileUpdateSuggestions?: ProfileUpdateSuggestion[];
  careLevel?: CareLevel;
  recommendedSpecialty?: string;
  facilityRecommendations?: FacilityRecommendation[];
  recommendationFallback?: string | null;
  broadenSearchSuggested?: boolean;
  conversationId?: string | null;
  conversationTitle?: string;
  uploadedDocument?: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    savedToVault: boolean;
    documentId?: string;
    vaultNotice?: string;
  };
}

export async function runEleehiaAI(params: {
  request: Omit<EleehiaAIRequest, "includeMyRecords"> & {
    includeMyRecords?: boolean;
  };
  actorUserId: string | null;
  extraContext?: ProvenanceContextItem[];
  patientProfile?: ProgressivePatientProfile | null;
  attachments?: LLMAttachment[];
  providersOverride?: LLMProvider[];
  catalogOverride?: {
    institutions: DiscoveryHospital[];
    doctors: DiscoveryDoctor[];
  };
}): Promise<EleehiaAIResponse> {
  return orchestrateEleehiaAI({
    request: {
      ...params.request,
      includeMyRecords: params.request.includeMyRecords ?? false,
    },
    actorUserId: params.actorUserId,
    extraContext: params.extraContext,
    patientProfile: params.patientProfile,
    attachments: params.attachments,
    providersOverride: params.providersOverride,
    catalogOverride: params.catalogOverride,
  });
}
