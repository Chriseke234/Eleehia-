import { requirePortalAccess } from "@/lib/security/portal-guard";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function AdminWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requirePortalAccess("admin");

  return (
    <WorkspaceShell workspaceId="admin" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
