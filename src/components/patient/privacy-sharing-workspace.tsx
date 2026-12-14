"use client";

import * as React from "react";
import type { PatientConsentItem } from "@/types/domain";
import type {
  DirectoryGranteeOption,
  PatientAccessHistoryItem,
} from "@/modules/privacy/constants";
import { ConsentManager } from "@/components/patient/consent-manager";
import { AccessHistoryCard } from "@/components/patient/access-history-card";

interface PrivacySharingWorkspaceProps {
  initialConsents: PatientConsentItem[];
  initialAccessHistory: PatientAccessHistoryItem[];
  directoryOptions: DirectoryGranteeOption[];
}

/**
 * Coordinates ConsentManager and AccessHistoryCard so any consent grant,
 * revoke, restore, or removal immediately refreshes the live audit log below.
 */
export function PrivacySharingWorkspace({
  initialConsents,
  initialAccessHistory,
  directoryOptions,
}: PrivacySharingWorkspaceProps) {
  const [accessHistory, setAccessHistory] =
    React.useState<PatientAccessHistoryItem[]>(initialAccessHistory);
  const [refreshing, setRefreshing] = React.useState(false);

  const refreshHistory = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/patient/consents", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.accessHistory)) {
        setAccessHistory(data.accessHistory as PatientAccessHistoryItem[]);
      }
    } catch {
      // Non-blocking refresh
    } finally {
      setRefreshing(false);
    }
  }, []);

  return (
    <div className="space-y-6">
      <ConsentManager
        initialConsents={initialConsents}
        directoryOptions={directoryOptions}
        onMutated={() => void refreshHistory()}
      />

      <AccessHistoryCard
        events={accessHistory}
        refreshing={refreshing}
        onRefresh={() => void refreshHistory()}
      />
    </div>
  );
}
