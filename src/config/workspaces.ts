import type { WorkspaceId } from "@/types/domain";

export interface WorkspaceNavItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "file-heart"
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
 * Navigation configuration for all six Eleehia care spaces.
 * Uses plain, human healthcare language free of technical jargon.
 */
export const WORKSPACE_CONFIGS: Record<WorkspaceId, WorkspaceConfig> = {
  patient: {
    id: "patient",
    name: "My Health",
    shortName: "Patient",
    tagline: "Your health records, visits, and daily care",
    basePath: "/patient",
    accentLabel: "Personal Care",
    navItems: [
      { label: "Home", href: "/patient", icon: "layout-dashboard" },
      { label: "Health Records", href: "/patient/records", icon: "file-heart" },
      { label: "Health Guide", href: "/patient/ai-companion", icon: "stethoscope" },
      { label: "Documents", href: "/patient/documents", icon: "file-text" },
      { label: "Appointments", href: "/patient/appointments", icon: "calendar" },
      { label: "Medications", href: "/patient/medications", icon: "pill" },
      { label: "Family Care", href: "/patient/family", icon: "users" },
      { label: "Maternal Care", href: "/patient/maternal", icon: "baby" },
      { label: "Health Library", href: "/patient/education", icon: "book-open" },
      { label: "Reminders", href: "/patient/notifications", icon: "bell" },
      { label: "Find Care", href: "/discover", icon: "building-2" },
      { label: "My Health Profile", href: "/patient/profile", icon: "users" },
      { label: "Privacy & Sharing", href: "/patient/privacy", icon: "shield-check" },
    ],
  },
  professional: {
    id: "professional",
    name: "Doctor Desk",
    shortName: "Doctor",
    tagline: "Independent practice, hospital affiliations, and consultations",
    basePath: "/doctor",
    accentLabel: "Clinical Care",
    navItems: [
      { label: "Overview", href: "/doctor", icon: "layout-dashboard" },
      { label: "My Patients", href: "/doctor#patients", icon: "users" },
      { label: "Affiliations", href: "/doctor#affiliations", icon: "building-2" },
      { label: "Visit Notes", href: "/doctor#consultations", icon: "stethoscope" },
      { label: "Prescriptions", href: "/doctor#prescriptions", icon: "pill" },
      { label: "Earnings", href: "/doctor#earnings", icon: "activity" },
    ],
  },
  hospital: {
    id: "hospital",
    name: "Hospital & Clinic",
    shortName: "Hospital",
    tagline: "Departments, care teams, subscriptions, and settlements",
    basePath: "/hospital",
    accentLabel: "Clinic",
    navItems: [
      { label: "Overview", href: "/hospital", icon: "layout-dashboard" },
      { label: "Departments", href: "/hospital#departments", icon: "building-2" },
      { label: "Care Team", href: "/hospital#staff", icon: "users" },
      { label: "Doctor Affiliations", href: "/hospital#affiliations", icon: "stethoscope" },
      { label: "Subscription & Billing", href: "/hospital#commercial", icon: "activity" },
      { label: "Connected Clinics", href: "/hospital#connect", icon: "network" },
    ],
  },
  laboratory: {
    id: "laboratory",
    name: "Laboratory",
    shortName: "Lab",
    tagline: "Test orders, samples, and confirmed results",
    basePath: "/laboratory",
    accentLabel: "Diagnostics",
    navItems: [
      { label: "Overview", href: "/laboratory", icon: "layout-dashboard" },
      { label: "Test Orders", href: "/laboratory#orders", icon: "flask-conical" },
      { label: "Test Menu", href: "/laboratory#results", icon: "clipboard-list" },
    ],
  },
  pharmacy: {
    id: "pharmacy",
    name: "Pharmacy",
    shortName: "Pharmacy",
    tagline: "Prescription checks and medication dispensing",
    basePath: "/pharmacy",
    accentLabel: "Dispensing",
    navItems: [
      { label: "Overview", href: "/pharmacy", icon: "layout-dashboard" },
      { label: "Prescriptions", href: "/pharmacy#prescriptions", icon: "pill" },
      { label: "Dispensed History", href: "/pharmacy#dispensing", icon: "clipboard-list" },
      { label: "Medicine Stock", href: "/pharmacy#inventory", icon: "package" },
    ],
  },
  admin: {
    id: "admin",
    name: "Admin Console",
    shortName: "Admin",
    tagline: "Verifications, provider directory, governance & audit",
    basePath: "/admin",
    accentLabel: "Platform Governance",
    navItems: [
      { label: "Overview", href: "/admin", icon: "layout-dashboard" },
      { label: "Verifications", href: "/admin/verifications", icon: "shield-check" },
      { label: "Providers", href: "/admin/providers", icon: "building-2" },
      { label: "Team & Finance", href: "/admin/team", icon: "users" },
      { label: "Safety & Audit", href: "/admin/audit", icon: "activity" },
    ],
  },
};

export const WORKSPACE_LIST: WorkspaceConfig[] = Object.values(WORKSPACE_CONFIGS);
