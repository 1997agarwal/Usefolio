// How healthy a bank, lender or insurer's core business is, read by a person from the company's OWN published results.
// Rules: never from news, a broker or NSE's website. Always with the period and the link. Leave out what the company
// does not state clearly. Update after each quarter's results, and change the `period` with the number.
export interface Source {
  period: string; // the date or quarter the numbers are for
  source: string;
  url: string;
}

export interface LenderHealth extends Source {
  kind: "lender";
  badLoans: number; // gross bad loans, % of all loans
  badLoansBefore?: { value: number; when: string };
  badLoansNet: number; // after money already set aside, %
  margin?: number; // net interest margin, % a year
  marginPeriod?: string;
}

export interface InsurerHealth extends Source {
  kind: "insurer";
  solvency: number; // 1.5 is the legal minimum in India
  kept13: number; // % of premium still being paid after 13 months
  kept61: number; // % after 61 months
}

export const HEALTH: Record<string, LenderHealth | InsurerHealth> = {
  HDFCBANK: {
    kind: "lender", period: "30 Sep 2026", source: "HDFC Bank's press release",
    url: "https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/pdf/press-release/2026/q4-oct-dec/october/press-release-september-2026.pdf",
    badLoans: 1.11, badLoansBefore: { value: 1.24, when: "a year earlier" }, badLoansNet: 0.37, margin: 3.32, marginPeriod: "Jul to Sep 2026",
  },
  ICICIBANK: {
    kind: "lender", period: "30 Sep 2026", source: "ICICI Bank's results release",
    url: "https://www.icici.bank.in/about-us/news-room/2026/performance-review-quarter-ended-september-30-2026",
    badLoans: 1.2, badLoansBefore: { value: 1.58, when: "a year earlier" }, badLoansNet: 0.3, margin: 4.18, marginPeriod: "Jul to Sep 2026",
  },
  SBIN: {
    kind: "lender", period: "30 Sep 2026", source: "SBI's press release",
    url: "https://sbi.bank.in/documents/17836/0/SBI+Press+Release+Q2FY27_03112026.pdf/576f87c8-635a-4099-6ece-db72ac2bed23",
    badLoans: 1.39, badLoansBefore: { value: 1.73, when: "a year earlier" }, badLoansNet: 0.36, margin: 2.94, marginPeriod: "Jul to Sep 2026",
  },
  KOTAKBANK: {
    kind: "lender", period: "30 Sep 2026", source: "Kotak Mahindra Bank's results presentation",
    url: "https://www.kotak.bank.in/content/dam/Kotak/investor-relation/Financial-Result/QuarterlyReport/FY-2027/q2/investor-presentation/Q2FY27-Investor-Presentation.pdf",
    badLoans: 1.04, badLoansBefore: { value: 1.39, when: "a year earlier" }, badLoansNet: 0.24, margin: 4.31, marginPeriod: "Jul to Sep 2026",
  },
  BAJFINANCE: {
    kind: "lender", period: "31 Mar 2026", source: "Bajaj Finance's annual report",
    url: "https://www.bajajfinserv.in/finance-digital-annual-report-fy26/bajaj-finance-ltd-ar-2025-26-assets/pdf/management-discussion-and-analysis.pdf",
    badLoans: 1.01, badLoansBefore: { value: 0.96, when: "a year earlier" }, badLoansNet: 0.41,
  },
  SBICARD: {
    kind: "lender", period: "30 Jun 2026", source: "SBI Card's results",
    url: "https://www.sbicard.com/sbi-card-en/assets/docs/pdf/who-we-are/notices/SEFilingOutcomeofBoardMeeting24July2026.pdf",
    badLoans: 2.04, badLoansBefore: { value: 2.41, when: "three months earlier" }, badLoansNet: 0.83,
  },
  LICI: {
    kind: "insurer", period: "30 Jun 2026", source: "LIC's results",
    url: "https://licindia.in/documents/d/guest/final_dis_out_bm_060826-1",
    solvency: 2.42, kept13: 75.33, kept61: 61.12,
  },
  HDFCLIFE: {
    kind: "insurer", period: "30 Jun 2026", source: "HDFC Life's press release",
    url: "https://www.hdfclife.com/content/dam/hdfclifeinsurancecompany/about-us/pdf/investor-relations/Bulletin-board/Intimation-of-Reg30-of-LODR/Press-Release-and-Investor-Presentation-Financial-Results-Q1-FY-27.pdf",
    solvency: 1.85, kept13: 84, kept61: 65,
  },
};
