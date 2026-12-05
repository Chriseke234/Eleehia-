import { requirePortalAccess } from "@/lib/security/portal-guard";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function PharmacyWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requirePortalAccess("pharmacy");

  return (
    <WorkspaceShell workspaceId="pharmacy" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
