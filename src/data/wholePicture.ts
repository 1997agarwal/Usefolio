// Educational content for the "Big picture" sheet (Phase 4D).
// Facts, structure, and official links only. Never names a fund or share to buy (AGENTS.md §1).

export const MISSING_INDUSTRIES: { name: string; note: string }[] = [
  {
    name: "Power & utilities",
    note: "Electricity generation, transmission and gas grids sit behind every home and factory, yet rarely show a consumer brand.",
  },
  {
    name: "Engineering & capital goods",
    note: "Companies that build transformers, turbines, industrial pumps, metro lines and factory equipment sell mostly to businesses and governments.",
  },
  {
    name: "Metals & mining",
    note: "Steel, aluminium, copper, coal and zinc feed cars, homes, appliances and railways. Their profits often swing sharply with world prices.",
  },
  {
    name: "Specialty chemicals",
    note: "Ingredients inside paints, medicines, plastics, soaps and farm inputs are made by companies most shoppers never hear of.",
  },
  {
    name: "Infrastructure, ports & defence",
    note: "Roads, ports, shipping, railways contractors and defence manufacturers operate on long government and corporate contracts.",
  },
  {
    name: "Exporters & B2B services",
    note: "Auto-parts suppliers, contract drug makers and logistics firms earn from other companies rather than directly from retail shoppers.",
  },
];

export const INDEX_FUND_POINTS: { title: string; body: string }[] = [
  {
    title: "What an index is",
    body: "A market index is simply a list of companies tracked together—for example, 50 large companies or 500 across sizes—to show how a broad part of the market moved.",
  },
  {
    title: "What an index fund does",
    body: "An index fund or ETF copies that list automatically instead of trying to pick winners. With one purchase, you hold a tiny slice of every company in the list.",
  },
  {
    title: "Why people compare both approaches",
    body: "Picking single companies takes research and carries company-specific risk if one business stumbles. An index spreads that risk across many industries, including ones you do not meet in your daily routine.",
  },
  {
    title: "What to check on any index fund",
    body: "Expense ratio (the yearly fee taken from the fund) and tracking difference (how closely the fund actually matched the index after fees and cash). Usefolio never names a fund to buy.",
  },
];

export const BEFORE_FIRST_SHARE: { title: string; body: string }[] = [
  {
    title: "Emergency savings",
    body: "Money for sudden job loss, medical costs or repairs belongs somewhere safe and quick to withdraw—not in shares, which can fall just when you need the cash.",
  },
  {
    title: "High-interest loans",
    body: "Credit card dues and personal loans often charge far more interest each year than shares earn on average. Clearing costly debt usually removes a guaranteed drag first.",
  },
  {
    title: "Basic insurance",
    body: "Health cover (and term life cover if someone depends on your income) protects you from having to sell investments at a bad time after an emergency.",
  },
  {
    title: "Money you will not need for years",
    body: "Share prices can stay down for several years at a stretch. Only money set aside for a long horizon can sit through rough periods without being sold in a rush.",
  },
];

export const COSTS_CHECKED_ON = "30 Dec 2026";

export interface CostItem {
  label: string;
  rate: string;
  when: string;
  note: string;
}

export const DELIVERY_COSTS: CostItem[] = [
  {
    label: "STCG (short-term tax)",
    rate: "20%",
    when: "Sold within 12 months",
    note: "Tax on profits from listed shares held 12 months or less (plus applicable surcharge and 4% cess).",
  },
  {
    label: "LTCG (long-term tax)",
    rate: "12.5%",
    when: "Held over 12 months",
    note: "Applies only to total yearly long-term gains above ₹1.25 lakh across listed equity and equity funds. No indexation.",
  },
  {
    label: "STT (transaction tax)",
    rate: "0.1%",
    when: "Both buy and sell",
    note: "Securities Transaction Tax on equity delivery trades on NSE/BSE, charged on the trade value.",
  },
  {
    label: "Stamp duty",
    rate: "0.015%",
    when: "Buy side only",
    note: "Standard rate for equity delivery (₹1,500 per crore). Check your contract note as state rules can differ slightly.",
  },
  {
    label: "Exchange & IPFT charges",
    rate: "~0.003%",
    when: "Both buy and sell",
    note: "Small fee paid to the exchange (NSE/BSE) and Investor Protection Fund Trust. Exact slabs depend on exchange circulars.",
  },
  {
    label: "SEBI turnover fee",
    rate: "0.0001%",
    when: "Both buy and sell",
    note: "₹10 per crore of trade value, paid to the regulator.",
  },
  {
    label: "GST",
    rate: "18%",
    when: "On fees only",
    note: "Charged on brokerage, exchange fees and SEBI turnover fees—never on the share price itself, STT, or stamp duty.",
  },
  {
    label: "Brokerage & DP charges",
    rate: "Varies by broker",
    when: "Buy/sell & demat debit",
    note: "Many brokers charge ₹0 on delivery buys, while others charge a small fee. Selling from your demat account adds a fixed DP charge (often ₹15–₹20 + GST per company sold).",
  },
];

export const SAFETY_RED_FLAGS: { title: string; body: string }[] = [
  {
    title: "Telegram, WhatsApp or “VIP tip” groups",
    body: "Unregistered tip groups often share screenshots of selective wins or push thinly traded shares so early buyers can sell into the rush.",
  },
  {
    title: "“Guaranteed” or fixed monthly returns",
    body: "Listed shares never guarantee a return. Anyone promising steady profits with little or no risk is either misrepresenting shares or running a scam.",
  },
  {
    title: "Fake apps and look-alike links",
    body: "Scammers clone well-known broker apps and ask you to transfer money to personal bank accounts or unknown UPI IDs. Always check the official app store listing and payee verification.",
  },
  {
    title: "Verify before you pay or trust advice",
    body: "Check whether a broker, adviser or research analyst is registered with SEBI before paying fees or acting on recommendations.",
  },
];

export const SEBI_FO_STUDY = {
  title: "SEBI FY26 study on individual F&O traders",
  published: "20 Aug 2026",
  overallLossPct: "87.7%",
  under30LossPct: "89%",
  aggregateLoss: "₹91,685 crore",
  url: "https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1787233506209.pdf",
  summary:
    "SEBI’s study of individual traders in Futures & Options found that 87.7% lost money after trading costs in FY26 (and 89% of traders under 30), with total net losses of ₹91,685 crore. Active individual F&O traders often lose more to costs and option expiry than beginners expect.",
};

export const SEBI_LINKS = [
  {
    label: "SEBI Intermediaries Directory",
    url: "https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doRecognisedFpi=yes&intmId=13",
  },
  {
    label: "SEBI Check (verify UPI IDs & bank accounts)",
    url: "https://siportal.sebi.gov.in/intermediary/sebi-check/",
  },
];
