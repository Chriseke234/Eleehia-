import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";

export default async function PatientWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  return (
    <WorkspaceShell workspaceId="patient" actor={actor}>
      {children}
    </WorkspaceShell>
  );
}
