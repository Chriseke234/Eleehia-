import { EleehiaAIPanel } from "@/components/patient/eleehia-ai-panel";

export default function PatientAICompanionPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Personal Health Guide
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Ask about symptoms, lab numbers, or medications in plain English and
          prepare clear questions for your next doctor visit.
        </p>
      </div>

      <EleehiaAIPanel defaultMode="companion" />
    </div>
  );
}
