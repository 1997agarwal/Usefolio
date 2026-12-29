// Short, factual notes about what else sits inside a share, and known quirks in its data.
// Keyed by NSE ticker, which must already be in brands.ts or competitors.ts (a test checks this).
// Rules (AGENTS.md section 1): describe, never judge. No revenue-share percentages unless they come
// from a cited filing, no "good" or "bad", nothing that suggests buying or selling.
// Quirks that can be read from the data itself (short price history, non-rupee reporting) are
// shown from fundamentals.json, not written here, so they cannot go stale.

export interface CompanyNote {
  whatElse?: string; // other businesses inside the same share, in plain English
  dataNote?: string; // a corporate action or reporting quirk that affects the numbers
}

export const COMPANY_NOTES: Record<string, CompanyNote> = {
  RELIANCE: {
    whatElse:
      "One share covers several large businesses: oil refining and petrochemicals, Reliance Retail (shops and online stores), media and new energy, plus its parent stake in separately listed Jio Platforms (JPL).",
  },
  JPL: {
    whatElse:
      "Jio Platforms covers Jio's mobile, broadband and digital services. Reliance Industries is its parent company.",
    dataNote: "Listed on NSE on 28 October 2026.",
  },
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
    whatElse: "This is the passenger-vehicle part of Tata Motors, including Jaguar Land Rover. Trucks and buses are a separate listed company.",
    dataNote:
      "This listing comes from the 2025 split of Tata Motors. Older yearly numbers may cover the company before the split, so read the profit chart carefully.",
  },
};

export function companyNoteFor(ticker: string): CompanyNote | undefined {
  return COMPANY_NOTES[ticker];
}
