// Reads the file written by scripts/fetch_commodities.py.
import type { FuelCity } from "../data/cities";
import type { CommodityId } from "../data/commodities";

export interface PricePointData { date: string; close: number }

interface FuelItem {
  asOf: string;
  byCity: Record<FuelCity, { price: number; priceHistory: PricePointData[] }>;
}

export interface EstimateItem {
  asOf: string;
  price: number; // rupees, in the unit shown
  usdPrice: number; // international price: per ounce for metals, per barrel for crude
  usdInr: number;
  dutyPercent: number;
  priceHistory: PricePointData[];
}

export interface CommoditiesFile {
  generatedAt: string;
  sources: { fuel: string; estimates: string };
  items: Partial<Record<"petrol" | "diesel", FuelItem> & Record<"gold" | "silver" | "crude", EstimateItem>>;
}

export interface CommodityPrice {
  price: number;
  asOf: string;
  priceHistory: PricePointData[];
  estimate?: EstimateItem; // set when the price is our conversion, not a published Indian price
}

export async function loadCommodities(): Promise<CommoditiesFile | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/commodities.json`);
    if (!res.ok) return null;
    return (await res.json()) as CommoditiesFile;
  } catch {
    return null;
  }
}

export function priceOf(file: CommoditiesFile | null, id: CommodityId, city: FuelCity): CommodityPrice | null {
  if (id === "petrol" || id === "diesel") {
    const item = file?.items[id];
    const here = item?.byCity[city];
    return item && here ? { ...here, asOf: item.asOf } : null;
  }
  const item = file?.items[id];
  return item ? { price: item.price, asOf: item.asOf, priceHistory: item.priceHistory, estimate: item } : null;
}

export function fmtDay(iso: string): string {
  // A bare "YYYY-MM-DD" is read as UTC midnight, which shows the day before west of UTC. Read it as local midnight.
  const local = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso;
  return new Date(local).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
