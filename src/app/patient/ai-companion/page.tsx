import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { listPatientConversations } from "@/modules/ai/conversations/service";
import { getProgressivePatientProfile } from "@/modules/health-records/patient-profile";
import { HealthIntelligenceWorkspace } from "@/components/patient/health-intelligence-workspace";

export const dynamic = "force-dynamic";

export default async function PatientAICompanionPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?next=/patient/ai-companion");

  const [conversations, profile] = await Promise.all([
    listPatientConversations(actor),
    getProgressivePatientProfile(actor),
  ]);

  const hasProfileContext = Boolean(
    profile.chronicConditions.length > 0 ||
      profile.allergies.length > 0 ||
      profile.currentMedications.length > 0 ||
      profile.pregnancyStatus !== "not_specified" ||
      profile.preferredCity
  );

  return (
    <HealthIntelligenceWorkspace
      actor={actor}
      initialConversations={conversations}
      hasProfileContext={hasProfileContext}
    />
  );
}
