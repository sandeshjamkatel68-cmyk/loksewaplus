/**
 * Nepal's standard Himal / Pahad / Tarai physiographic classification —
 * the elevation-band division taught throughout Nepali school and Loksewa
 * geography material, distinct from the province-based political division.
 * Each district is assigned its dominant belt (several districts span more
 * than one; this reflects the commonly-published classification, not a
 * precise elevation survey).
 */
export type PhysiographicRegion = "himal" | "pahad" | "tarai";

export const PHYSIOGRAPHIC_REGION_COLORS: Record<PhysiographicRegion, string> = {
  himal: "#e8edf2",
  pahad: "#c7dcb8",
  tarai: "#a9d18e",
};

const HIMAL_DISTRICTS = new Set([
  "taplejung", "sankhuwasabha", "solukhumbu", "dolakha", "sindhupalchok",
  "rasuwa", "gorkha", "manang", "mustang", "myagdi", "dolpa", "mugu",
  "humla", "bajura", "bajhang", "darchula",
]);

const TARAI_DISTRICTS = new Set([
  "jhapa", "morang", "sunsari", "saptari", "siraha", "dhanusha", "mahottari",
  "sarlahi", "rautahat", "bara", "parsa", "chitawan", "nawalparasi-east",
  "nawalparasi-west", "rupandehi", "kapilbastu", "banke", "bardiya",
  "kailali", "kanchanpur",
]);

export function physiographicRegionOf(slug: string): PhysiographicRegion {
  if (HIMAL_DISTRICTS.has(slug)) return "himal";
  if (TARAI_DISTRICTS.has(slug)) return "tarai";
  return "pahad";
}
