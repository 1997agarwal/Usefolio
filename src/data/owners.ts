// Who owns each company, read by a person from the shareholding table on the company's OWN website.
// NSE's terms do not allow copying it from there, and Yahoo's "insider" figure is not promoter holding, so use neither.
// A company that is missing here shows a link instead. Tables come out every quarter: update the numbers, date and link together.
export interface Owners {
  asOf: string;
  url: string;
  promoters: number; // % of shares
  indian: number; // Indian funds, banks, insurers and other institutions, %
  foreign: number; // foreign funds and institutions, %
  promoter?: string; // who the promoter is, only when it is one well-known owner
  pledge?: "none" | "tiny" | "some"; // promoters' shares promised to a lender. tiny = under 1% of the company
  note?: string;
}

const SEP = "30 Sep 2026";
const JUN = "30 Jun 2026";

export const OWNERS: Record<string, Owners> = {
  ITC: {
    asOf: SEP, url: "https://itcportal.com/investors/general-information.html", promoters: 0, indian: 49.82, foreign: 33.22,
    note: "The largest foreign owner is the British American Tobacco group, with about 23%.",
  },
  HDFCBANK: {
    asOf: SEP, url: "https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/about-us/stakeholders-information/shareholding-ownership/shareholding-pattern-sep-2026-website.pdf",
    promoters: 0, indian: 43.63, foreign: 39.4, note: "Shares that trade in the US are left out of these percentages, as in the bank's own table.",
  },
  SBIN: {
    asOf: JUN, url: "https://sbi.bank.in/documents/17836/22946/18072026_SHP_30062026.pdf/2d4633d0-011e-267d-6bdd-08b0e1333c09",
    promoters: 55.47, indian: 26.64, foreign: 10.81, promoter: "the Government of India", pledge: "none",
  },
  PAYTM: { asOf: SEP, url: "https://paytm.com/document/ir/financial-results/SHP_Q2_FY_27.pdf", promoters: 0, indian: 29.51, foreign: 43.52 },
  SUNPHARMA: { asOf: SEP, url: "https://sunpharma.com/wp-content/uploads/2026/10/Share-Holding-Pattern_30-Sep-2026.pdf", promoters: 52.68, indian: 22.27, foreign: 14.36, pledge: "tiny" },
  TATACONSUM: {
    asOf: JUN, url: "https://www.tataconsumer.com/sites/g/files/gfwrlq316/files/2026-07/SHAREHOLDING%20PATTERN%20Q1-2026-27.pdf",
    promoters: 33.83, indian: 25.01, foreign: 20.08, promoter: "the Tata group", pledge: "none",
  },
  VBL: { asOf: SEP, url: "https://www.varunbeverages.com/wp-content/uploads/2026/10/SHP-30092026.pdf", promoters: 59.43, indian: 16.34, foreign: 17.53, pledge: "tiny" },
  DEVYANI: { asOf: SEP, url: "https://dil-rjcorp.com/wp-content/uploads/2026/10/shareholding-pattern-september-30-2026.pdf", promoters: 61.36, indian: 20.88, foreign: 6.12, pledge: "tiny" },
  WIPRO: { asOf: SEP, url: "https://www.wipro.com/content/dam/nexus/en/investor/shareholding-pattern/2026/september-30-2026.pdf", promoters: 72.58, indian: 5.13, foreign: 12.09, pledge: "none" },
  SUNTV: {
    asOf: SEP, url: "https://www.suntv.in/pdf/share/2025/Shareholding_Pattern_of_Sun_TV_Network_Limited_for_the_quarter_ended_September_30_2026.pdf",
    promoters: 75, indian: 10.81, foreign: 5.53, pledge: "none",
  },
  HYUNDAI: {
    asOf: SEP, url: "https://www.hyundai.com/content/dam/hyundai/in/en/data/investor-relations/disclosure/shareholding-pattern-sept-26.pdf",
    promoters: 82.5, indian: 11.9, foreign: 3.19, promoter: "Hyundai Motor Company of South Korea", pledge: "none",
  },
  BPCL: {
    asOf: SEP, url: "https://www.bharatpetroleum.in/pdf/OurFinancial/shareholding-pattern-september-2026-4890b3.pdf",
    promoters: 52.98, indian: 21.58, foreign: 16.66, promoter: "the Government of India",
  },
  OLAELEC: { asOf: SEP, url: "https://cdn.olaelectric.com/sites/evdp/pages/investor/financials/fy27/q2/shareholding_pattern_q2fy27.pdf", promoters: 32.97, indian: 11.75, foreign: 4.73, pledge: "some" },
};

// Everyone who is not in the three groups: small investors, other companies, staff trusts and so on.
export const everyoneElse = (o: Owners) => Math.max(0, 100 - o.promoters - o.indian - o.foreign);
