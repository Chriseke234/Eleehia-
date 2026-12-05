import { redirect } from "next/navigation";

/**
 * Revision 1.1: The canonical Doctor portal entry point is `/doctor`.
 * Preserve backwards compatibility by redirecting `/professional` to `/doctor`.
 */
export default function LegacyProfessionalRedirectPage() {
  redirect("/doctor");
}
