import crypto from "node:crypto";
import type { CommissionCalculationResult } from "@/modules/commercial/commissions";

/**
 * Revision 1.1 Section 7.5 & 9.7: Immutable Double-Entry Financial Ledger.
 *
 * Every financial posting group MUST balance (`sum(debit) === sum(credit)`).
 * Hospital subscription revenue (`eleehia_subscription_revenue`) is always
 * posted to a separate ledger account from transaction commissions
 * (`eleehia_commission_revenue`).
 * Posted entries are immutable in PostgreSQL (enforced by trigger); corrections
 * are always recorded as reversal or adjustment entries.
 */

export type LedgerAccountCode =
  | "patient_payment_clearing"
  | "subscription_payment_clearing"
  | "eleehia_commission_revenue"
  | "eleehia_subscription_revenue"
  | "provider_payable"
  | "payment_processing_payable"
  | "refund_liability";

export interface LedgerEntryDraft {
  postingGroupId: string;
  transactionId?: string | null;
  subscriptionInvoiceId?: string | null;
  accountCode: LedgerAccountCode;
  entryDirection: "debit" | "credit";
  amount: number;
  currency: string;
  entryType: "posting" | "adjustment" | "reversal";
  reversesEntryId?: string | null;
  description: string;
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Verifies that a set of double-entry ledger rows balances to the exact minor unit.
 */
export function assertBalancedPostingGroup(entries: LedgerEntryDraft[]): {
  balanced: boolean;
  totalDebits: number;
  totalCredits: number;
} {
  const totalDebits = roundCurrency(
    entries
      .filter((e) => e.entryDirection === "debit")
      .reduce((sum, e) => sum + e.amount, 0)
  );
  const totalCredits = roundCurrency(
    entries
      .filter((e) => e.entryDirection === "credit")
      .reduce((sum, e) => sum + e.amount, 0)
  );

  return {
    balanced: entries.length >= 2 && totalDebits > 0 && totalDebits === totalCredits,
    totalDebits,
    totalCredits,
  };
}

/**
 * Builds balanced double-entry postings for a verified completed patient transaction.
 */
export function buildTransactionLedgerEntries(params: {
  transactionId: string;
  calculation: CommissionCalculationResult;
  description?: string;
}): LedgerEntryDraft[] {
  const { transactionId, calculation } = params;
  const postingGroupId = crypto.randomUUID();
  const label = params.description ?? `Completed transaction ${transactionId}`;

  const entries: LedgerEntryDraft[] = [
    {
      postingGroupId,
      transactionId,
      accountCode: "patient_payment_clearing",
      entryDirection: "debit",
      amount: calculation.grossAmount,
      currency: calculation.currency,
      entryType: "posting",
      description: `${label} — gross patient payment received`,
    },
  ];

  if (calculation.eleehiaCommission > 0) {
    entries.push({
      postingGroupId,
      transactionId,
      accountCode: "eleehia_commission_revenue",
      entryDirection: "credit",
      amount: calculation.eleehiaCommission,
      currency: calculation.currency,
      entryType: "posting",
      description: `${label} — Eleehia platform commission (${(
        calculation.appliedRate * 100
      ).toFixed(2)}%)`,
    });
  }

  if (calculation.providerProcessingFeeDeduction > 0) {
    entries.push({
      postingGroupId,
      transactionId,
      accountCode: "payment_processing_payable",
      entryDirection: "credit",
      amount: calculation.providerProcessingFeeDeduction,
      currency: calculation.currency,
      entryType: "posting",
      description: `${label} — payment provider processing fee`,
    });
  }

  if (calculation.providerSettlement > 0) {
    entries.push({
      postingGroupId,
      transactionId,
      accountCode: "provider_payable",
      entryDirection: "credit",
      amount: calculation.providerSettlement,
      currency: calculation.currency,
      entryType: "posting",
      description: `${label} — provider settlement payable (unsettled)`,
    });
  }

  const check = assertBalancedPostingGroup(entries);
  if (!check.balanced) {
    throw new Error(
      `Unbalanced transaction ledger group: debits=${check.totalDebits}, credits=${check.totalCredits}`
    );
  }

  return entries;
}

/**
 * Builds balanced double-entry postings for a paid hospital subscription invoice,
 * strictly separated from transaction commission revenue.
 */
export function buildSubscriptionLedgerEntries(params: {
  subscriptionInvoiceId: string;
  amount: number;
  currency?: string;
  hospitalName?: string;
}): LedgerEntryDraft[] {
  const postingGroupId = crypto.randomUUID();
  const amount = roundCurrency(params.amount);
  const currency = params.currency ?? "NGN";
  const label = params.hospitalName
    ? `Hospital subscription — ${params.hospitalName}`
    : `Hospital subscription invoice ${params.subscriptionInvoiceId}`;

  return [
    {
      postingGroupId,
      subscriptionInvoiceId: params.subscriptionInvoiceId,
      accountCode: "subscription_payment_clearing",
      entryDirection: "debit",
      amount,
      currency,
      entryType: "posting",
      description: `${label} — subscription payment received`,
    },
    {
      postingGroupId,
      subscriptionInvoiceId: params.subscriptionInvoiceId,
      accountCode: "eleehia_subscription_revenue",
      entryDirection: "credit",
      amount,
      currency,
      entryType: "posting",
      description: `${label} — Eleehia recurring subscription revenue`,
    },
  ];
}
