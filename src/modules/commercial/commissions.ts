/**
 * Revision 1.1 Section 7.2 & 7.3: Configurable Transaction Commission Engine.
 *
 * Formulas:
 * - Gross amount = amount paid by patient.
 * - Commissionable amount = amount defined in relevant provider agreement (<= gross).
 * - Eleehia commission = commissionable amount × agreed commission rate (0 if non-commissionable).
 * - Provider settlement = gross amount minus agreed deductions (Eleehia commission,
 *   provider-borne payment processing fees, refunds, chargebacks, adjustments).
 *
 * Preserves the exact applied rate and rule ID for historical financial accuracy.
 */

export type ServiceCategory =
  | "doctor_consultation"
  | "hospital_appointment"
  | "laboratory_service"
  | "pharmacy_order"
  | "other_eligible_service"
  | "non_commissionable_service";

export type ProcessingFeeBearer = "provider" | "platform" | "patient";

export interface CommissionRuleConfig {
  id: string;
  code: string;
  serviceCategory: ServiceCategory;
  isCommissionable: boolean;
  commissionRate: number; // e.g., 0.10 for 10%
  processingFeeBearer: ProcessingFeeBearer;
}

export interface CommissionCalculationInput {
  grossAmount: number;
  commissionableAmount?: number;
  processingFeeAmount?: number;
  refundAmount?: number;
  otherAdjustments?: number;
  currency?: string;
  rule: CommissionRuleConfig;
}

export interface CommissionCalculationResult {
  grossAmount: number;
  commissionableAmount: number;
  isCommissionable: boolean;
  appliedRate: number;
  ruleId: string;
  eleehiaCommission: number;
  providerProcessingFeeDeduction: number;
  platformProcessingFeeCost: number;
  refundDeduction: number;
  otherAdjustments: number;
  providerSettlement: number;
  currency: string;
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateTransactionCommission(
  input: CommissionCalculationInput
): CommissionCalculationResult {
  const gross = roundCurrency(Math.max(0, input.grossAmount));
  const rawCommissionable =
    input.commissionableAmount !== undefined
      ? Math.min(gross, Math.max(0, input.commissionableAmount))
      : gross;
  const commissionableAmount = input.rule.isCommissionable
    ? roundCurrency(rawCommissionable)
    : 0;

  const appliedRate = input.rule.isCommissionable
    ? Math.min(1, Math.max(0, input.rule.commissionRate))
    : 0;

  const eleehiaCommission = roundCurrency(commissionableAmount * appliedRate);

  const processingFee = roundCurrency(Math.max(0, input.processingFeeAmount ?? 0));
  const providerProcessingFeeDeduction =
    input.rule.processingFeeBearer === "provider" ? processingFee : 0;
  const platformProcessingFeeCost =
    input.rule.processingFeeBearer === "platform" ? processingFee : 0;

  const refundDeduction = roundCurrency(Math.max(0, input.refundAmount ?? 0));
  const otherAdjustments = roundCurrency(Math.max(0, input.otherAdjustments ?? 0));

  const providerSettlement = roundCurrency(
    Math.max(
      0,
      gross -
        eleehiaCommission -
        providerProcessingFeeDeduction -
        refundDeduction -
        otherAdjustments
    )
  );

  return {
    grossAmount: gross,
    commissionableAmount,
    isCommissionable: input.rule.isCommissionable,
    appliedRate,
    ruleId: input.rule.id,
    eleehiaCommission,
    providerProcessingFeeDeduction,
    platformProcessingFeeCost,
    refundDeduction,
    otherAdjustments,
    providerSettlement,
    currency: input.currency ?? "NGN",
  };
}
