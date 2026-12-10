"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { flushOfflineOutbox } from "@/lib/sync/offline-sync";

/**
 * Silent Background Online + Offline Sync & Supabase Realtime Subscriber.
 * - Subscribes to Supabase Realtime postgres_changes while online.
 * - Automatically flushes the IndexedDB offline outbox on reconnect.
 * - Refreshes the active view whenever live changes arrive.
 * - Renders no header status badges to keep the workspace chrome calm.
 */
export function RealtimeSyncStatus() {
  const router = useRouter();

  const runFlush = React.useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return;
    }

    const result = await flushOfflineOutbox();
    if (result.syncedCount > 0) {
      router.refresh();
    }
  }, [router]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    if (navigator.onLine) {
      void runFlush();
    }

    const handleOnline = () => {
      void runFlush();
    };

    window.addEventListener("online", handleOnline);

    // Subscribe to live Supabase Realtime updates across core care tables
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      ?.channel("eleehia-live-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "health_records" },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "patient_consents" },
        () => router.refresh()
      )
      .subscribe();

    return () => {
      window.removeEventListener("online", handleOnline);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [router, runFlush]);

  return null;
}
