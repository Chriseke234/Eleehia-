import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasAdminPermission } from "@/lib/security/rbac";
import type { AuthenticatedActor } from "@/types/domain";

/**
 * Revision 1.1 Section 7.6 & Performance CRITICAL #4:
 * Scoped Financial & Subscription Reporting.
 * Uses the indexed SQL aggregation RPC (`get_platform_financial_summary_rpc`,
 * SECURITY INVOKER so RLS remains 100% enforced) in a single DB round-trip,
 * falling back to bounded queries if the RPC is unavailable.
 */

export interface PlatformFinancialSummary {
  currency: string;
  grossTransactionValue: number;
  completedTransactionsCount: number;
  failedPaymentsCount: number;
  refundsTotal: number;
  disputesOpenCount: number;
  commissionRevenue: number;
  hospitalSubscriptionRevenue: number;
  providerEarningsUnsettled: number;
  providerSettlementsCompleted: number;
  outstandingSubscriptionBalances: number;
}

export async function getPlatformFinancialSummary(
  actor: AuthenticatedActor
): Promise<PlatformFinancialSummary | null> {
  if (!hasAdminPermission(actor, "financial_operations")) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  // Fast path: 1 SQL aggregation round-trip via Migration 0015 RPC
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "get_platform_financial_summary_rpc"
  );

  if (!rpcError && rpcData && typeof rpcData === "object") {
    const r = rpcData as Record<string, unknown>;
    return {
      currency: String(r.currency ?? "NGN"),
      grossTransactionValue: Number(r.grossTransactionValue ?? 0),
      completedTransactionsCount: Number(r.completedTransactionsCount ?? 0),
      failedPaymentsCount: Number(r.failedPaymentsCount ?? 0),
      refundsTotal: Number(r.refundsTotal ?? 0),
      disputesOpenCount: Number(r.disputesOpenCount ?? 0),
      commissionRevenue: Number(r.commissionRevenue ?? 0),
      hospitalSubscriptionRevenue: Number(r.hospitalSubscriptionRevenue ?? 0),
      providerEarningsUnsettled: Number(r.providerEarningsUnsettled ?? 0),
      providerSettlementsCompleted: Number(r.providerSettlementsCompleted ?? 0),
      outstandingSubscriptionBalances: Number(
        r.outstandingSubscriptionBalances ?? 0
      ),
    };
  }

  // Fallback path (bounded to 500 recent rows per table)
  const [
    { data: txRows },
    { data: commRows },
    { data: invoiceRows },
    { data: earningRows },
    { data: settlementRows },
    { data: refundRows },
    { data: disputeRows },
  ] = await Promise.all([
    supabase.from("transactions").select("gross_amount, payment_status").limit(500),
    supabase.from("transaction_commissions").select("commission_amount, adjustment_status").limit(500),
    supabase.from("subscription_invoices").select("amount_due, amount_paid, status").limit(500),
    supabase.from("provider_earnings").select("net_earning_amount, availability_status").limit(500),
    supabase.from("provider_settlements").select("total_amount, status").limit(500),
    supabase.from("refunds").select("amount, status").limit(500),
    supabase.from("disputes").select("id, status").limit(500),
  ]);

  const completedTx = (txRows ?? []).filter((t) => t.payment_status === "paid");
  const failedTx = (txRows ?? []).filter((t) => t.payment_status === "failed");

  return {
    currency: "NGN",
    grossTransactionValue: completedTx.reduce((s, t) => s + Number(t.gross_amount ?? 0), 0),
    completedTransactionsCount: completedTx.length,
    failedPaymentsCount: failedTx.length,
    refundsTotal: (refundRows ?? [])
      .filter((r) => r.status === "processed")
      .reduce((s, r) => s + Number(r.amount ?? 0), 0),
    disputesOpenCount: (disputeRows ?? []).filter(
      (d) => d.status === "open" || d.status === "under_investigation"
    ).length,
    commissionRevenue: (commRows ?? [])
      .filter((c) => c.adjustment_status !== "reversed")
      .reduce((s, c) => s + Number(c.commission_amount ?? 0), 0),
    hospitalSubscriptionRevenue: (invoiceRows ?? [])
      .filter((i) => i.status === "paid")
      .reduce((s, i) => s + Number(i.amount_paid ?? 0), 0),
    providerEarningsUnsettled: (earningRows ?? [])
      .filter(
        (e) =>
          e.availability_status === "unsettled" ||
          e.availability_status === "available_for_settlement"
      )
      .reduce((s, e) => s + Number(e.net_earning_amount ?? 0), 0),
    providerSettlementsCompleted: (settlementRows ?? [])
      .filter((s) => s.status === "settled")
      .reduce((sum, s) => sum + Number(s.total_amount ?? 0), 0),
    outstandingSubscriptionBalances: (invoiceRows ?? [])
      .filter((i) => i.status === "open" || i.status === "past_due")
      .reduce(
        (s, i) =>
          s + Math.max(0, Number(i.amount_due ?? 0) - Number(i.amount_paid ?? 0)),
        0
      ),
  };
}
