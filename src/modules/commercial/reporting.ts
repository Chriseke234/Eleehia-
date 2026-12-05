import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasAdminPermission } from "@/lib/security/rbac";
import type { AuthenticatedActor } from "@/types/domain";

/**
 * Revision 1.1 Section 7.6: Scoped Financial & Subscription Reporting.
 * - Platform financial admins see platform-wide metrics (with subscription
 *   revenue strictly separated from transaction commission revenue).
 * - Hospitals see ONLY their own subscription & transaction metrics.
 * - Doctors see ONLY their own consultation earnings & settlement history.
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

  const [
    { data: txRows },
    { data: commRows },
    { data: invoiceRows },
    { data: earningRows },
    { data: settlementRows },
    { data: refundRows },
    { data: disputeRows },
  ] = await Promise.all([
    supabase.from("transactions").select("gross_amount, payment_status"),
    supabase.from("transaction_commissions").select("commission_amount, adjustment_status"),
    supabase.from("subscription_invoices").select("amount_due, amount_paid, status"),
    supabase.from("provider_earnings").select("net_earning_amount, availability_status"),
    supabase.from("provider_settlements").select("total_amount, status"),
    supabase.from("refunds").select("amount, status"),
    supabase.from("disputes").select("id, status"),
  ]);

  const completedTx = (txRows ?? []).filter((t) => t.payment_status === "paid");
  const failedTx = (txRows ?? []).filter((t) => t.payment_status === "failed");

  const grossTransactionValue = completedTx.reduce(
    (s, t) => s + Number(t.gross_amount ?? 0),
    0
  );
  const commissionRevenue = (commRows ?? [])
    .filter((c) => c.adjustment_status !== "reversed")
    .reduce((s, c) => s + Number(c.commission_amount ?? 0), 0);

  const hospitalSubscriptionRevenue = (invoiceRows ?? [])
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + Number(i.amount_paid ?? 0), 0);

  const outstandingSubscriptionBalances = (invoiceRows ?? [])
    .filter((i) => i.status === "open" || i.status === "past_due")
    .reduce(
      (s, i) => s + Math.max(0, Number(i.amount_due ?? 0) - Number(i.amount_paid ?? 0)),
      0
    );

  const providerEarningsUnsettled = (earningRows ?? [])
    .filter(
      (e) =>
        e.availability_status === "unsettled" ||
        e.availability_status === "available_for_settlement"
    )
    .reduce((s, e) => s + Number(e.net_earning_amount ?? 0), 0);

  const providerSettlementsCompleted = (settlementRows ?? [])
    .filter((s) => s.status === "settled")
    .reduce((sum, s) => sum + Number(s.total_amount ?? 0), 0);

  const refundsTotal = (refundRows ?? [])
    .filter((r) => r.status === "processed")
    .reduce((s, r) => s + Number(r.amount ?? 0), 0);

  const disputesOpenCount = (disputeRows ?? []).filter(
    (d) => d.status === "open" || d.status === "under_investigation"
  ).length;

  return {
    currency: "NGN",
    grossTransactionValue,
    completedTransactionsCount: completedTx.length,
    failedPaymentsCount: failedTx.length,
    refundsTotal,
    disputesOpenCount,
    commissionRevenue,
    hospitalSubscriptionRevenue,
    providerEarningsUnsettled,
    providerSettlementsCompleted,
    outstandingSubscriptionBalances,
  };
}
