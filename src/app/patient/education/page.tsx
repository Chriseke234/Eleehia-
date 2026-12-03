import { HEALTH_EDUCATION_ARTICLES } from "@/modules/education/service";
import { EducationHub } from "@/components/patient/education-hub";

export default function PatientEducationPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Health Education Hub
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Clinician-reviewed health guides designed to help you understand your
          health and prepare for medical visits.
        </p>
      </div>

      <EducationHub articles={HEALTH_EDUCATION_ARTICLES} />
    </div>
  );
}
