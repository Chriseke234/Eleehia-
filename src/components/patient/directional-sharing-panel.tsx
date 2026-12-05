"use client";

import * as React from "react";
import { CheckCircle2, Lock, ShieldAlert, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

/**
 * Revision 1.1 Section 6: Separate Family Connection Request Form.
 * Connecting with an adult family member establishes the family relationship
 * ONLY — zero medical records are shared until you explicitly approve specific
 * categories in one direction.
 */
export function DirectionalSharingPanel() {
  const [recipientEmail, setRecipientEmail] = React.useState("");
  const [relationshipLabel, setRelationshipLabel] = React.useState("Spouse");
  const [loading, setLoading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setLoading(true);

    try {
      const res = await fetch("/api/family/sharing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connect_family",
          recipientEmail,
          relationshipLabel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to send family connection request.");
      } else {
        setFeedback(
          `Connection request sent to ${recipientEmail}. No medical records will be shared unless you later approve specific categories.`
        );
        setRecipientEmail("");
      }
    } catch {
      setError("Network error while sending request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
          <Lock className="h-4 w-4" aria-hidden="true" />
          Private by Default
        </div>
        <CardTitle className="text-lg">
          Connect an adult family member
        </CardTitle>
        <CardDescription>
          Connecting with a family member never exposes your medical records
          automatically. Record sharing is always separate, directional, and
          revocable in one tap.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleConnect} className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-2">
            <label
              htmlFor="family-email"
              className="text-xs font-semibold text-slate-700"
            >
              Family member&apos;s Eleehia email
            </label>
            <Input
              id="family-email"
              type="email"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="relative@example.com"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="family-relation"
              className="text-xs font-semibold text-slate-700"
            >
              Relationship
            </label>
            <Input
              id="family-relation"
              required
              value={relationshipLabel}
              onChange={(e) => setRelationshipLabel(e.target.value)}
              placeholder="Spouse, Parent, Sibling"
            />
          </div>
          <div className="sm:col-span-3">
            {error && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {feedback && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE] px-3 py-2 text-xs text-[#1D4E38]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}
            <Button type="submit" size="sm" disabled={loading}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {loading ? "Sending..." : "Send family connection request"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
