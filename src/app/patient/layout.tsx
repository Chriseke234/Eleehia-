import { requirePortalAccess } from "@/lib/security/portal-guard";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function PatientWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requirePortalAccess("patient");

  return (
    <WorkspaceShell workspaceId="patient" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
