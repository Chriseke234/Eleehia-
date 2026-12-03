import { z } from "zod";

/**
 * Hospital Management Domain Module (Native Operations + Institutional Config)
 * Architecture Spec Section 10:
 * - Supports both small clinics and large multi-department hospitals via
 *   configurable enabled modules and department structures.
 */

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(80),
  headName: z.string().trim().min(2, "Department lead is required").max(100),
  activeClinicians: z.coerce.number().int().min(1).max(200),
});

export interface HospitalDepartment {
  id: string;
  name: string;
  headName: string;
  activeClinicians: number;
  dailyCapacity: number;
  status: "active" | "paused";
}

export interface HospitalStaffMember {
  id: string;
  fullName: string;
  role: string;
  department: string;
  credential: string;
  status: "active" | "pending_verification";
}

export interface HospitalModuleToggle {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

export function getHospitalSnapshot() {
  const departments: HospitalDepartment[] = [
    {
      id: "dept-1",
      name: "Internal Medicine & Cardiology",
      headName: "Dr. Chidi Nwosu",
      activeClinicians: 8,
      dailyCapacity: 40,
      status: "active",
    },
    {
      id: "dept-2",
      name: "Obstetrics & Maternal Care",
      headName: "Dr. Aisha Bello-Garba",
      activeClinicians: 6,
      dailyCapacity: 30,
      status: "active",
    },
    {
      id: "dept-3",
      name: "Paediatrics & Immunisation",
      headName: "Dr. Tunde Adeyemi",
      activeClinicians: 5,
      dailyCapacity: 35,
      status: "active",
    },
  ];

  const staff: HospitalStaffMember[] = [
    {
      id: "stf-1",
      fullName: "Dr. Chidi Nwosu",
      role: "Consultant Cardiologist",
      department: "Internal Medicine & Cardiology",
      credential: "MDCN/R/48219",
      status: "active",
    },
    {
      id: "stf-2",
      fullName: "Dr. Tunde Adeyemi",
      role: "Family & Paediatric Physician",
      department: "Paediatrics & Immunisation",
      credential: "MDCN/R/61092",
      status: "active",
    },
    {
      id: "stf-3",
      fullName: "RN. Grace Eze",
      role: "Senior Clinical Nurse",
      department: "Obstetrics & Maternal Care",
      credential: "NMCN/RN/88412",
      status: "active",
    },
  ];

  const modules: HospitalModuleToggle[] = [
    {
      key: "appointments",
      label: "Appointments & Queueing",
      description: "Online booking, check-in queue, and automated WAT reminders.",
      enabled: true,
    },
    {
      key: "clinical",
      label: "Native Clinical Documentation",
      description: "Consultations, structured diagnoses, and audited e-prescriptions.",
      enabled: true,
    },
    {
      key: "laboratory",
      label: "In-House Laboratory Workflow",
      description: "Internal test orders and digital lab result delivery.",
      enabled: true,
    },
    {
      key: "eleehia_connect",
      label: "Eleehia Connect (Optional HIS Sync)",
      description: "HL7 FHIR R4 & REST bridge to existing hospital software.",
      enabled: true,
    },
  ];

  return {
    hospitalProfile: {
      id: "11111111-1111-4111-8111-111111111101",
      name: "Lagoon Crest Specialist Hospital",
      registrationNumber: "HEFAMAA-LG-20419",
      city: "Lekki Phase 1, Lagos",
      tier: "Multi-Specialty Hospital",
      verificationStatus: "verified" as const,
    },
    departments,
    staff,
    modules,
  };
}
