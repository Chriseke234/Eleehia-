"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Cloud, CloudOff, RefreshCw } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  flushOfflineOutbox,
  getPendingMutations,
} from "@/lib/sync/offline-sync";

type SyncState = "live" | "syncing" | "offline";

/**
 * Live Online + Offline Sync Indicator & Supabase Realtime Subscriber.
 * - Subscribes to Supabase Realtime postgres_changes while online.
 * - Automatically flushes the IndexedDB offline outbox on reconnect.
 * - Refreshes the active view whenever live changes arrive.
 */
export function RealtimeSyncStatus() {
  const router = useRouter();
  const [status, setStatus] = React.useState<SyncState>("live");
  const [pendingCount, setPendingCount] = React.useState(0);

  const runFlush = React.useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      const pending = await getPendingMutations();
      setPendingCount(pending.length);
      return;
    }

    setStatus("syncing");
    const result = await flushOfflineOutbox();
    setPendingCount(result.remainingCount);
    setStatus("live");
    if (result.syncedCount > 0) {
      router.refresh();
    }
  }, [router]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    if (!navigator.onLine) {
      setStatus("offline");
    } else {
      void runFlush();
    }

    const handleOnline = () => {
      void runFlush();
    };
    const handleOffline = () => {
      setStatus("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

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
      window.removeEventListener("offline", handleOffline);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [router, runFlush]);

  if (status === "offline") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900"
        title="Changes are saved safely on this device and will sync automatically when you reconnect."
      >
        <CloudOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Offline{pendingCount > 0 ? ` · ${pendingCount} queued` : ""}
        </span>
      </span>
    );
  }

  if (status === "syncing") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-900">
        <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
        <span>Syncing</span>
      </span>
    );
  }

  return (
    <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-medium text-[#1D4E38]">
      <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Live Sync</span>
    </span>
  );
}
