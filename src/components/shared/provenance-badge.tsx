import {
  Building2,
  Link2,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { RecordProvenance } from "@/types/domain";

const PROVENANCE_META: Record<
  RecordProvenance,
  {
    label: string;
    variant: "default" | "info" | "secondary" | "ai" | "warning";
    Icon: typeof ShieldCheck;
  }
> = {
  institution_verified: {
    label: "Institution Verified",
    variant: "default",
    Icon: Building2,
  },
  clinician_authored: {
    label: "Clinician Authored",
    variant: "info",
    Icon: ShieldCheck,
  },
  patient_submitted: {
    label: "Patient Submitted",
    variant: "secondary",
    Icon: UserCheck,
  },
  ai_extracted: {
    label: "AI Extracted (Unverified)",
    variant: "ai",
    Icon: Sparkles,
  },
  external_imported: {
    label: "Eleehia Connect Import",
    variant: "warning",
    Icon: Link2,
  },
};

export function ProvenanceBadge({
  provenance,
}: {
  provenance: RecordProvenance;
}) {
  const { label, variant, Icon } = PROVENANCE_META[provenance];
  return (
    <Badge variant={variant}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
