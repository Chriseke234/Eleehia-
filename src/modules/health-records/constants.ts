/**
 * Client- and server-safe clinical profile option constants.
 */

export const BLOOD_GROUP_VALUES = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "unknown",
] as const;

export const GENOTYPE_VALUES = [
  "AA",
  "AS",
  "SS",
  "AC",
  "SC",
  "CC",
  "unknown",
] as const;
