/**
 * Shared client-safe Laboratory workflow stage constants.
 */
export const LAB_STAGE_ORDER = [
  "ordered",
  "sample_collected",
  "processing",
  "pending_review",
  "authorised",
  "released",
] as const;

export type LabOrderStage = (typeof LAB_STAGE_ORDER)[number];
