// How much of a company each business is, copied from its audited results. Amounts in crore rupees.
// Rules: only from the company's own filing, always with the link and the year. Never from news or a broker.
// `yours` marks the parts that hold the products listed in brands.ts.
export interface Segment {
  name: string;
  sales: number;
  profit?: number; // before interest and tax, as the company reports it
  yours?: boolean;
}

export interface SegmentSplit {
  year: string; // year the financial year ends in
  yearEnd: string;
  url: string;
  source: string;
  parts: Segment[];
  note?: string;
}

const NSE = "https://nsearchives.nseindia.com/corporate";
const base = { year: "2026", yearEnd: "Mar 2026" };

export const SEGMENTS: Record<string, SegmentSplit> = {
  ITC: {
    ...base, source: "ITC's audited results", url: `${NSE}/ITC_21052026154027_Results.pdf`,
    parts: [
      { name: "Cigarettes", sales: 40601, profit: 22245.62 },
      { name: "Packaged food, personal care and stationery", sales: 24321.55, profit: 1811.82, yours: true },
      { name: "Farm products", sales: 20787.33, profit: 1584.24 },
      { name: "Paperboard and packaging", sales: 8768.58, profit: 754.06 },
      { name: "Everything else", sales: 5036.23, profit: 670.4 },
    ],
    note: "Cigarette sales here include some of the tax collected on them.",
  },
  HINDUNILVR: {
    ...base, source: "Hindustan Unilever's audited results", url: `${NSE}/ixbrl/INTEGRATED_FILING_INDAS_155083_30042026210623_iXBRL_WEB.html`,
    parts: [
      { name: "Home care (Surf Excel, Vim)", sales: 23672, profit: 4521, yours: true },
      { name: "Beauty and wellbeing (shampoo, skin care)", sales: 14990, profit: 4161, yours: true },
      { name: "Foods and tea", sales: 14061, profit: 2824 },
      { name: "Personal care (soap, toothpaste)", sales: 9564, profit: 1805, yours: true },
      { name: "Everything else, including exports", sales: 2181, profit: 410 },
    ],
    note: "The ice cream business, which was split off, is left out.",
  },
  GODREJCP: {
    ...base, source: "Godrej Consumer's audited results", url: "https://www.godrejcp.com/uploads/GCPL_Result_Mar_26_Signed_Result_Copy_1_compressed_406c8a2b2f.pdf",
    parts: [
      { name: "India", sales: 9474.11, profit: 2226.53, yours: true },
      { name: "Africa and the US", sales: 3154.46, profit: 376.74 },
      { name: "Indonesia", sales: 1822.59, profit: 480.61 },
      { name: "Everywhere else", sales: 976.68, profit: 115.41 },
    ],
    note: "The company splits its results by place, not by product.",
  },
  VBL: {
    year: "2025", yearEnd: "Dec 2025", source: "Varun Beverages' annual report", url: "https://www.varunbeverages.com/Annual-Report-FY-2025.pdf",
    parts: [
      { name: "India", sales: 14449.25, yours: true },
      { name: "Other countries", sales: 7776.34 },
    ],
    note: "The company splits its sales by place, not by drink, and does not give the profit of each.",
  },
  TITAN: {
    ...base, source: "Titan's audited results", url: "https://www.titancompany.in/sites/default/files/2026-05/Q4FY26%20-%20Financial%20results%20Uploaded.pdf",
    parts: [
      { name: "Jewellery", sales: 79660, profit: 7209, yours: true },
      { name: "Watches", sales: 5267, profit: 824, yours: true },
      { name: "Everything else", sales: 2006, profit: 173 },
      { name: "Glasses", sales: 916, profit: 77, yours: true },
    ],
    note: "Jewellery sales include gold bars and coins, which earn very little.",
  },
  ETERNAL: {
    ...base, source: "Eternal's audited results", url: `${NSE}/ZOMATO_28042026152608_Outcomesigned.pdf`,
    parts: [
      { name: "Blinkit (quick groceries)", sales: 37779, profit: 430, yours: true },
      { name: "Zomato (food delivery)", sales: 10159, profit: 2079, yours: true },
      { name: "Hyperpure (restaurant supplies)", sales: 5366, profit: 16 },
      { name: "District (going out)", sales: 973, profit: -292 },
      { name: "Everything else", sales: 87, profit: -206 },
    ],
    note: "Blinkit now counts the full price of goods it sells. Zomato counts only its fees, so the two sales figures are not alike.",
  },
  SWIGGY: {
    ...base, source: "Swiggy's audited results", url: "https://www.swiggy.com/corporate/wp-content/uploads/2026/05/Q4-FY2026-Shareholder-letter.pdf",
    parts: [
      { name: "Supplying goods to shops and distributors", sales: 10935, profit: -77 },
      { name: "Food delivery", sales: 7832, profit: 1041, yours: true },
      { name: "Instamart (quick groceries)", sales: 3859, profit: -3063, yours: true },
      { name: "Eating out and events", sales: 375, profit: 29 },
      { name: "New services", sales: 52, profit: -195 },
    ],
    note: "The supply business counts the full price of goods. Food delivery counts only fees, so the sales figures are not alike.",
  },
  TATACONSUM: {
    ...base, source: "Tata Consumer's audited results", url: `${NSE}/ixbrl/INTEGRATED_FILING_INDAS_156448_08052026213320_iXBRL_WEB.html`,
    parts: [
      { name: "Brands sold in India", sales: 12778.88, profit: 1503.74, yours: true },
      { name: "Brands sold abroad", sales: 5250.67, profit: 626.13, yours: true },
      { name: "Unbranded tea and coffee", sales: 2387, profit: 280.47 },
      { name: "Everything else", sales: 40.6, profit: 121.7 },
    ],
  },
  APOLLOHOSP: {
    ...base, source: "Apollo Hospitals' audited results", url: `${NSE}/ixbrl/INTEGRATED_FILING_INDAS_159485_20052026221739_iXBRL_WEB.html`,
    parts: [
      { name: "Hospitals", sales: 12750.1, profit: 2430.3, yours: true },
      { name: "Medicines and the Apollo 24|7 app", sales: 10808.1, profit: 398.7, yours: true },
      { name: "Clinics and tests", sales: 1865.3, profit: 72.3, yours: true },
    ],
  },
  NYKAA: {
    ...base, source: "Nykaa's audited results", url: `${NSE}/ixbrl/INTEGRATED_FILING_INDAS_159905_21052026204421_iXBRL_WEB.html`,
    parts: [
      { name: "Beauty", sales: 9139.49, profit: 504.13, yours: true },
      { name: "Fashion", sales: 832.16, profit: -67.54 },
      { name: "Everything else", sales: 50.7, profit: -43.84 },
    ],
  },
  BHARTIARTL: {
    ...base, source: "Bharti Airtel's audited results", url: `${NSE}/ixbrl/INTEGRATED_FILING_INDAS_157367_13052026214746_iXBRL_WEB.html`,
    parts: [
      { name: "Mobile in India", sales: 112995.4, profit: 35766.1, yours: true },
      { name: "Mobile in Africa", sales: 56806.4, profit: 18793.6 },
      { name: "Towers", sales: 32694.4, profit: 11227.3 },
      { name: "Services for businesses", sales: 21176.6, profit: 6359.8 },
      { name: "Home broadband", sales: 7774.7, profit: 1222.7, yours: true },
      { name: "TV (DTH)", sales: 3017.9, profit: -205.6, yours: true },
      { name: "Everything else", sales: 388.3, profit: 330.8 },
    ],
  },
};

export interface SegmentShare extends Segment {
  salesShare: number; // 0 to 100
  profitShare: number | null; // null when any part makes a loss, because shares of profit then stop making sense
}

export function segmentShares(split: SegmentSplit): SegmentShare[] {
  const sales = split.parts.reduce((t, p) => t + p.sales, 0);
  const usable = split.parts.every((p) => p.profit != null && p.profit >= 0);
  const profit = split.parts.reduce((t, p) => t + (p.profit ?? 0), 0);
  return split.parts.map((p) => ({
    ...p,
    salesShare: (p.sales / sales) * 100,
    profitShare: usable && profit > 0 ? ((p.profit ?? 0) / profit) * 100 : null,
  }));
}
