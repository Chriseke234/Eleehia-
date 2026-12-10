"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { clearAllOfflineHealthData } from "@/lib/sync/offline-sync";

/**
 * Keeps authenticated dashboard tabs synchronized with Supabase Auth state:
 * - On TOKEN_REFRESHED: refreshes active Server Components seamlessly.
 * - On SIGNED_OUT: clears local offline PHI caches and navigates to /login.
 */
export function AuthSessionSync() {
  const router = useRouter();

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        void clearAllOfflineHealthData().finally(() => {
          window.location.assign("/login");
        });
      } else if (event === "TOKEN_REFRESHED") {
        router.refresh();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  return null;
}
