// Plain-language notes for the everyday prices on the home page.
// Describe what moves a price and who deals in it. Never say what a move means for a share.

export type CommodityId = "petrol" | "diesel" | "gold" | "silver" | "crude";

export interface Commodity {
  id: CommodityId;
  name: string;
  emoji: string;
  unit: string;
  hook: string;
  moves: string[]; // what moves this price
  companies: { ticker: string; name: string; role: string }[]; // listed companies that deal in it
}

const FUEL_SELLERS = [
  { ticker: "IOC", name: "Indian Oil", role: "Refines crude oil and sells fuel at its pumps" },
  { ticker: "BPCL", name: "Bharat Petroleum", role: "Refines crude oil and sells fuel at its pumps" },
  { ticker: "HINDPETRO", name: "Hindustan Petroleum", role: "Refines crude oil and sells fuel at its pumps" },
];

const FUEL_MOVES = [
  "Crude oil: it is the raw material, and India imports most of it.",
  "The rupee: oil is paid for in US dollars, so a weaker rupee makes it cost more.",
  "Taxes: central and state taxes are a big part of the pump price. State tax is why cities differ.",
];

const JEWELLERS = [
  { ticker: "TITAN", name: "Titan (Tanishq)", role: "Makes and sells jewellery" },
  { ticker: "KALYANKJIL", name: "Kalyan Jewellers", role: "Makes and sells jewellery" },
];

export const COMMODITIES: Commodity[] = [
  { id: "petrol", name: "Petrol", emoji: "⛽", unit: "per litre", hook: "What you pay at the pump", moves: FUEL_MOVES, companies: FUEL_SELLERS },
  { id: "diesel", name: "Diesel", emoji: "🚚", unit: "per litre", hook: "It moves trucks, so it touches the price of most things", moves: FUEL_MOVES, companies: FUEL_SELLERS },
  {
    id: "gold", name: "Gold", emoji: "🥇", unit: "per 10 g, 24K", hook: "The one your family already tracks",
    moves: [
      "The world price: gold trades around the globe in US dollars.",
      "The rupee: a weaker rupee makes the same gold cost more here.",
      "Import duty: India imports most of its gold. The duty went from 6% to 15% on 13 May 2026, which is part of the change on this chart.",
    ],
    companies: JEWELLERS,
  },
  {
    id: "silver", name: "Silver", emoji: "🥈", unit: "per kg", hook: "Jewellery, but also solar panels and electronics",
    moves: [
      "The world price: silver trades in US dollars and usually swings more than gold.",
      "Factories: a lot of silver goes into electronics and solar panels.",
      "The rupee and import duty: the same 15% duty as gold applies since 13 May 2026.",
    ],
    companies: JEWELLERS,
  },
  {
    id: "crude", name: "Crude oil", emoji: "🛢️", unit: "per barrel (159 litres)", hook: "Where your petrol and diesel start",
    moves: [
      "World supply: oil-producing countries decide how much to pump.",
      "World demand: more travel and factory work uses more oil.",
      "The rupee: oil is priced in US dollars. Pump prices in India do not follow crude day by day.",
    ],
    companies: FUEL_SELLERS,
  },
];
