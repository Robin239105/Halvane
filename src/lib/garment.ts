/** Contract between a product record and the 3D form. Pure data: safe on server and client. */
export const GARMENT_TYPES = ["tee", "shirt", "knit", "jacket", "coat", "dress", "skirt", "trousers", "shorts", "shoes"] as const;
export type GarmentType = (typeof GARMENT_TYPES)[number];
export type ShoeStyle = "sneaker" | "boot" | "heel" | "loafer" | "sandal";

export type GarmentSpec = {
  type: GarmentType;
  /** Extra room over the body at the chest/hip, in cm, for a correct size. */
  easeCm: number;
  /** 0 = cropped, 0.5 = regular, 1 = longest for that garment type. */
  length: number;
  sleeve?: "none" | "short" | "long";
  neckline?: "crew" | "v" | "collar" | "turtle" | "strap";
  /** 0 = straight column, 1 = full circle hem. Skirts, dresses, wide trousers. */
  flare?: number;
  pattern?: "solid" | "stripe" | "check" | "denim" | "knit" | "floral";
  shoe?: ShoeStyle;
};

export type Slot = "top" | "bottom" | "outer" | "shoes";
export function slotOf(type: GarmentType): Slot {
  if (type === "jacket" || type === "coat") return "outer";
  if (type === "skirt" || type === "trousers" || type === "shorts") return "bottom";
  if (type === "shoes") return "shoes";
  return "top"; // a dress occupies top and also clears bottom
}

export type BodyShape = "women" | "men";
export type Measurements = { heightCm: number; chestCm: number; waistCm: number; hipCm: number };

export const DEFAULT_BODY: Record<BodyShape, Measurements> = {
  women: { heightCm: 170, chestCm: 88, waistCm: 70, hipCm: 96 },
  men: { heightCm: 182, chestCm: 98, waistCm: 82, hipCm: 98 },
};

export const LETTER_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

/** Letters in order, then numeric (shoe) sizes. */
export function compareSizes(a: string, b: string) {
  const rank = (s: string) => { const i = (LETTER_SIZES as readonly string[]).indexOf(s); return i >= 0 ? i : 100 + (Number(s) || 0); };
  return rank(a) - rank(b) || a.localeCompare(b);
}

/** Body measurements (cm) each letter size is cut for. Also printed on the size guide. */
export const SIZE_CHART: Record<BodyShape, Record<string, Omit<Measurements, "heightCm">>> = {
  women: {
    XS: { chestCm: 80, waistCm: 62, hipCm: 88 }, S: { chestCm: 85, waistCm: 67, hipCm: 93 }, M: { chestCm: 90, waistCm: 72, hipCm: 98 },
    L: { chestCm: 96, waistCm: 78, hipCm: 104 }, XL: { chestCm: 103, waistCm: 85, hipCm: 111 }, XXL: { chestCm: 111, waistCm: 93, hipCm: 119 },
  },
  men: {
    XS: { chestCm: 86, waistCm: 71, hipCm: 87 }, S: { chestCm: 92, waistCm: 77, hipCm: 92 }, M: { chestCm: 98, waistCm: 83, hipCm: 98 },
    L: { chestCm: 105, waistCm: 90, hipCm: 104 }, XL: { chestCm: 112, waistCm: 98, hipCm: 111 }, XXL: { chestCm: 120, waistCm: 107, hipCm: 119 },
  },
};

export type FitVerdict = "tight" | "close" | "right" | "roomy" | "loose";
export type FitReport = { overall: FitVerdict; areas: { area: "chest" | "waist" | "hip"; verdict: FitVerdict; diffCm: number }[] };

const verdict = (d: number): FitVerdict => (d < -5 ? "tight" : d < -2 ? "close" : d <= 4 ? "right" : d <= 9 ? "roomy" : "loose");

function areasFor(type: GarmentType) {
  switch (slotOf(type)) {
    case "bottom": return ["waist", "hip"] as const;
    case "shoes": return [] as const;
    default: return type === "dress" ? (["chest", "waist", "hip"] as const) : (["chest", "waist"] as const);
  }
}

/** Compares a body to the body a size is cut for. Null for shoes or unknown sizes. */
export function fitReport(body: Measurements, shape: BodyShape, type: GarmentType, size: string): FitReport | null {
  const target = SIZE_CHART[shape][size];
  if (!target) return null;
  const areas = areasFor(type).map((area) => {
    const key = `${area}Cm` as const;
    const diffCm = Math.round(target[key] - body[key]);
    return { area, diffCm, verdict: verdict(diffCm) };
  });
  if (!areas.length) return null;
  // The tightest area decides: a garment that will not close does not fit.
  const tightest = areas.reduce((a, b) => (b.diffCm < a.diffCm ? b : a));
  const loosest = areas.reduce((a, b) => (b.diffCm > a.diffCm ? b : a));
  return { overall: tightest.diffCm < -2 ? tightest.verdict : loosest.verdict, areas };
}

/** Smallest size with no tight or close area, falling back to the largest offered. */
export function recommendSize(body: Measurements, shape: BodyShape, type: GarmentType, sizes: string[]): string | null {
  const known = LETTER_SIZES.filter((s) => sizes.includes(s));
  if (!known.length || slotOf(type) === "shoes") return null;
  return known.find((s) => fitReport(body, shape, type, s)!.areas.every((a) => a.diffCm >= -2)) ?? known[known.length - 1];
}

/** One garment on the form. */
export type WornItem = { productId: number; name: string; spec: GarmentSpec; colorHex: string; size: string };
