import type { WorkspaceId } from "@/types/domain";

export interface WorkspaceNavItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "file-heart"
    | "sparkles"
    | "file-text"
    | "calendar"
    | "pill"
    | "users"
    | "baby"
    | "building-2"
    | "shield-check"
    | "stethoscope"
    | "clipboard-list"
    | "flask-conical"
    | "microscope"
    | "package"
    | "activity"
    | "network"
    | "settings"
    | "bell"
    | "book-open";
  badge?: string;
}

export interface WorkspaceConfig {
  id: WorkspaceId;
  name: string;
  shortName: string;
  tagline: string;
  basePath: string;
  accentLabel: string;
  navItems: WorkspaceNavItem[];
}

/**
 * Single source of truth for all six role-based Eleehia workspaces.
 * Drives the unified WorkspaceShell so layouts are never duplicated.
 */
export const WORKSPACE_CONFIGS: Record<WorkspaceId, WorkspaceConfig> = {
  patient: {
    id: "patient",
    name: "Patient Workspace",
    shortName: "Patient",
    tagline: "Personal health records, care & Eleehia AI",
    basePath: "/patient",
    accentLabel: "Personal Care",
    navItems: [
      { label: "Dashboard", href: "/patient", icon: "layout-dashboard" },
      { label: "Health Records", href: "/patient/records", icon: "file-heart" },
      {
        label: "Eleehia AI",
        href: "/patient/ai-companion",
        icon: "sparkles",
        badge: "AI",
      },
      { label: "Document Reader", href: "/patient/documents", icon: "file-text" },
      { label: "Appointments", href: "/patient/appointments", icon: "calendar" },
      { label: "Medications", href: "/patient/medications", icon: "pill" },
      { label: "Family Care", href: "/patient/family", icon: "users" },
      { label: "Maternal Health", href: "/patient/maternal", icon: "baby" },
      { label: "Health Education", href: "/patient/education", icon: "book-open" },
      { label: "Notifications", href: "/patient/notifications", icon: "bell" },
      { label: "Find Care", href: "/discover", icon: "building-2" },
      { label: "Privacy & Consent", href: "/patient/privacy", icon: "shield-check" },
    ],
  },
  professional: {
    id: "professional",
    name: "Healthcare Professional",
    shortName: "Clinician",
    tagline: "Authorised patient care, consultations & e-prescriptions",
    basePath: "/professional",
    accentLabel: "Clinical Practice",
    navItems: [
      { label: "Overview", href: "/professional", icon: "layout-dashboard" },
      { label: "Authorised Patients", href: "/professional#patients", icon: "users" },
      { label: "Consultations", href: "/professional#consultations", icon: "stethoscope" },
      { label: "Prescriptions", href: "/professional#prescriptions", icon: "pill" },
      { label: "Credentials", href: "/professional#credentials", icon: "shield-check" },
    ],
  },
  hospital: {
    id: "hospital",
    name: "Hospital & Clinic Operations",
    shortName: "Hospital",
    tagline: "Native hospital management & Eleehia Connect",
    basePath: "/hospital",
    accentLabel: "Institution",
    navItems: [
      { label: "Operations", href: "/hospital", icon: "layout-dashboard" },
      { label: "Departments", href: "/hospital#departments", icon: "building-2" },
      { label: "Staff & Permissions", href: "/hospital#staff", icon: "users" },
      { label: "Appointments Queue", href: "/hospital#appointments", icon: "calendar" },
      { label: "Eleehia Connect", href: "/hospital#connect", icon: "network" },
    ],
  },
  laboratory: {
    id: "laboratory",
    name: "Laboratory Workspace",
    shortName: "Laboratory",
    tagline: "Sample tracking, test processing & authorised results",
    basePath: "/laboratory",
    accentLabel: "Diagnostics",
    navItems: [
      { label: "Lab Dashboard", href: "/laboratory", icon: "layout-dashboard" },
      { label: "Test Orders", href: "/laboratory#orders", icon: "flask-conical" },
      { label: "Sample Tracking", href: "/laboratory#samples", icon: "microscope" },
      { label: "Result Release", href: "/laboratory#results", icon: "clipboard-list" },
    ],
  },
  pharmacy: {
    id: "pharmacy",
    name: "Pharmacy Workspace",
    shortName: "Pharmacy",
    tagline: "Prescription verification & dispensing records",
    basePath: "/pharmacy",
    accentLabel: "Dispensing",
    navItems: [
      { label: "Pharmacy Desk", href: "/pharmacy", icon: "layout-dashboard" },
      { label: "Rx Verification", href: "/pharmacy#prescriptions", icon: "pill" },
      { label: "Dispensing Log", href: "/pharmacy#dispensing", icon: "clipboard-list" },
      { label: "Medication Catalogue", href: "/pharmacy#inventory", icon: "package" },
    ],
  },
  admin: {
    id: "admin",
    name: "Eleehia Administration",
    shortName: "Admin",
    tagline: "Verification governance, AI safety & audit oversight",
    basePath: "/admin",
    accentLabel: "Platform Ops",
    navItems: [
      { label: "Platform Overview", href: "/admin", icon: "layout-dashboard" },
      { label: "Verification Queue", href: "/admin#verifications", icon: "shield-check" },
      { label: "AI Safety Monitor", href: "/admin#ai-safety", icon: "activity" },
      { label: "Integration Health", href: "/admin#integrations", icon: "network" },
      { label: "Audit Logs", href: "/admin#audit", icon: "settings" },
    ],
  },
};

export const WORKSPACE_LIST: WorkspaceConfig[] = Object.values(WORKSPACE_CONFIGS);
