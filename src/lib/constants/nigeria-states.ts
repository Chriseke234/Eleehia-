/**
 * Canonical list of all 36 Nigerian states plus the Federal Capital Territory (FCT Abuja).
 * Shared across the Verified Care Directory (/discover), Patient Health Profile,
 * and AI location matching so state names always align cleanly.
 */
export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT Abuja",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export type NigerianState = (typeof NIGERIAN_STATES)[number];

/**
 * Matches a stored state string against a lowercase filter value (or "all"),
 * handling common variants like "Abuja" / "FCT" / "FCT Abuja" and "Lagos State".
 */
export function matchesNigerianState(
  storedState: string | null | undefined,
  selectedFilter: string
): boolean {
  if (!selectedFilter || selectedFilter === "all") return true;
  const normalizedStored = (storedState ?? "").trim().toLowerCase();
  const normalizedFilter = selectedFilter.trim().toLowerCase();
  if (!normalizedStored) return false;
  if (normalizedStored === normalizedFilter) return true;
  if (
    normalizedFilter === "fct abuja" &&
    (normalizedStored === "abuja" ||
      normalizedStored === "fct" ||
      normalizedStored.includes("abuja"))
  ) {
    return true;
  }
  return normalizedStored.replace(/\s+state$/, "") === normalizedFilter;
}
