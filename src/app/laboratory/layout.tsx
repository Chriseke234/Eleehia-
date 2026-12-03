import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function LaboratoryWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  return (
    <WorkspaceShell workspaceId="laboratory" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
