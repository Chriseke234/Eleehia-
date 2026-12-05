import { requirePortalAccess } from "@/lib/security/portal-guard";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function LaboratoryWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requirePortalAccess("laboratory");

  return (
    <WorkspaceShell workspaceId="laboratory" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
