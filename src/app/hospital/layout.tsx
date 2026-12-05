import { requirePortalAccess } from "@/lib/security/portal-guard";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function HospitalWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requirePortalAccess("hospital");

  return (
    <WorkspaceShell workspaceId="hospital" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
