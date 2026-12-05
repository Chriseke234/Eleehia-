import { requirePortalAccess } from "@/lib/security/portal-guard";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function ProfessionalWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requirePortalAccess("professional");

  return (
    <WorkspaceShell workspaceId="professional" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
