import { EleehiaAIPanel } from "@/components/patient/eleehia-ai-panel";

export default function PatientAICompanionPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Eleehia AI Companion
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Eleehia&apos;s own safety-bounded health intelligence engine for
          understanding symptoms, lab results, and preparing for consultations.
        </p>
      </div>

      <EleehiaAIPanel defaultMode="companion" />
    </div>
  );
}
