// Short, factual notes about what else sits inside a share, and known quirks in its data.
// Keyed by NSE ticker, which must already be in brands.ts or competitors.ts (a test checks this).
// Rules (AGENTS.md section 1): describe, never judge. No revenue-share percentages unless they come
// from a cited filing, no "good" or "bad", nothing that suggests buying or selling.
// Quirks that can be read from the data itself (short price history, non-rupee reporting) are
// shown from fundamentals.json, not written here, so they cannot go stale.

export interface CompanyNote {
  whatElse?: string; // other businesses inside the same share, in plain English
  listedOn?: string; // YYYY-MM-DD, for shares listed in the last two years. Shows a "little history" warning until then
  dataNote?: string; // a corporate action or reporting quirk that affects the numbers
  // Something that will not repeat and changed one year's profit. Shown only while `year` is the newest year.
  oneOff?: { year: string; text: string; source: string; url: string };
}

export const COMPANY_NOTES: Record<string, CompanyNote> = {
  HDFCBANK: {
    dataNote: "HDFC Bank merged with the home lender HDFC Ltd in July 2023, so part of the growth since then comes from the merger.",
  },
  HINDUNILVR: {
    oneOff: {
      year: "2026",
      text: "The 2026 profit includes a one-time paper gain of about ₹4,600 crore, booked when the ice cream business (Kwality Wall's) was split off into its own company. It will not repeat.",
      source: "Outlook Business",
      url: "https://www.outlookbusiness.com/corporate/hul-net-profit-soars-136-in-q3-boosted-by-4611-cr-kwality-walls-demerger-gain",
    },
  },
  IDEA: {
    oneOff: {
      year: "2026",
      text: "The 2026 profit is a one-time accounting gain. The government cut the old dues (called AGR) that Vi has to pay. Without that, Vi made a loss.",
      source: "Business Standard",
      url: "https://www.business-standard.com/companies/quarterly-results/vodafone-idea-posts-51-970-crore-q4-profit-on-agr-dues-relief-boost-126051601057_1.html",
    },
  },
  RELIANCE: {
    whatElse:
      "One share covers several large businesses: oil refining and petrochemicals, Reliance Retail (shops and online stores), media and new energy, plus its parent stake in separately listed Jio Platforms (JPL).",
  },
  JPL: {
    whatElse:
      "Jio Platforms covers Jio's mobile, broadband and digital services. Reliance Industries is its parent company.",
    listedOn: "2026-10-28",
  },
  PRISMOYO: {
    listedOn: "2026-12-18",
    whatElse:
      "OYO is one brand of a company that now calls itself PRISM. It also owns the Motel 6 and Studio 6 motel brands in the US, and rents out holiday homes in Europe.",
    dataNote: "The debt figure is from before the company raised money by listing. It said most of that money would go towards repaying loans.",
    oneOff: {
      year: "2026",
      text: "The 2026 profit includes a tax credit of about ₹678 crore, which is an accounting entry and not money earned from guests. That is about two thirds of the profit.",
      source: "Entrackr",
      url: "https://entrackr.com/fintrackr/prisms-fy26-profit-jumps-4x-to-rs-994-cr-revenue-jumps-50-12444278",
    },
  },
  LENSKART: {
    listedOn: "2025-11-10",
    whatElse: "Lenskart also sells outside India, in Southeast Asia, Japan and the Middle East. That includes Owndays, a chain from Japan that it bought in 2022.",
  },
  MEESHO: { listedOn: "2025-12-10" },
  ATOMBERG: { listedOn: "2026-12-18" },
  ATHERENERG: { listedOn: "2025-05-06" },
  OLAELEC: { whatElse: "This is the scooter company only. The Ola taxi app belongs to a separate company that is not listed." },
  ITC: {
    whatElse:
      "Besides packaged food and personal care, ITC sells cigarettes and makes paperboard and packaging, and has an agriculture business. Its hotels were split off in 2025 into a separate listed company, ITC Hotels.",
  },
  TITAN: {
    whatElse:
      "Titan is more than watches: it also owns Tanishq, Mia and Zoya jewellery, Titan Eye+ eyewear and other lifestyle brands.",
  },
  BAJAJFINSV: {
    whatElse:
      "Bajaj Finserv is mainly a holding company. Its numbers include its stake in the lender Bajaj Finance and its life and general insurance businesses.",
  },
  ETERNAL: {
    whatElse:
      "The share covers Zomato (food delivery), Blinkit (quick groceries), District (going-out and events) and Hyperpure (supplies for restaurants).",
    dataNote: "The company was called Zomato Ltd until 2025, when it was renamed Eternal.",
  },
  NYKAA: {
    whatElse:
      "Nykaa's parent company runs beauty (Nykaa), fashion (Nykaa Fashion) and a business that supplies beauty products to other shops.",
  },
  VBL: {
    whatElse:
      "Varun Beverages makes and sells PepsiCo drinks under licence, in India and several other countries. It is not PepsiCo, which owns the brands.",
  },
  JUBLFOOD: {
    whatElse:
      "Jubilant FoodWorks runs Domino's restaurants in India under a franchise, along with other chains. It does not own the Domino's brand.",
  },
  DEVYANI: {
    whatElse:
      "Devyani International runs KFC, Pizza Hut and Costa Coffee outlets under franchise, in India and a few other countries. It does not own those brands.",
  },
  SAPPHIRE: {
    whatElse:
      "Sapphire Foods runs KFC and Pizza Hut restaurants under franchise in parts of India and in Sri Lanka. It does not own those brands.",
  },
  APOLLOHOSP: {
    whatElse:
      "Apollo's numbers combine its hospitals with Apollo Pharmacy shops, clinics and diagnostics, and the Apollo 24|7 app.",
  },
  INDHOTEL: {
    whatElse:
      "Indian Hotels runs several hotel brands, including Taj, Vivanta, SeleQtions and Ginger. Some of its hotels are owned by others and only managed by the company.",
  },
  TMPV: {
    oneOff: {
      year: "2026",
      text: "Most of the 2026 profit is a one-time paper gain of about ₹82,600 crore, booked when the truck and bus business was split off. It is not money earned from selling cars.",
      source: "Free Press Journal",
      url: "https://www.freepressjournal.in/business/tata-motors-pv-reports-jump-in-net-profit-to-76170-crore-driven-by-82616-crore-one-time-gain-from-the-commercial-vehicles-business-demerger",
    },
    whatElse: "This is the passenger-vehicle part of Tata Motors, including Jaguar Land Rover. Trucks and buses are a separate listed company.",
    dataNote:
      "This listing comes from the 2025 split of Tata Motors. Older yearly numbers may cover the company before the split, so read the profit chart carefully.",
  },
};

// The one-off note as a warning, only while the year it explains is still the newest one on the page.
export function oneOffFor(ticker: string, data?: { netIncomeCrore?: Record<string, number> }): string[] {
  const note = COMPANY_NOTES[ticker]?.oneOff;
  const latest = Object.keys(data?.netIncomeCrore ?? {}).sort().pop();
  return note && note.year === latest ? [note.text] : [];
}

export function companyNoteFor(ticker: string): CompanyNote | undefined {
  return COMPANY_NOTES[ticker];
}

// New shares have no record in bad markets, and big early investors may still be waiting to sell.
export function newListingNote(ticker: string, today = new Date()): string[] {
  const listed = COMPANY_NOTES[ticker]?.listedOn;
  if (!listed) return [];
  const until = new Date(`${listed}T00:00:00`);
  until.setFullYear(until.getFullYear() + 2);
  if (today >= until) return [];
  const day = new Date(`${listed}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return [`This share has been on the stock market only since ${day}, so there is little history to learn from. New shares can swing sharply, for example when early investors are first allowed to sell.`];
}
