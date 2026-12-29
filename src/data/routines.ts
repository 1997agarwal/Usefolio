// The onboarding routine. Each option lists the brand IDs (from brands.ts) it stands for.
// Every step is optional. If a user skips all of them, DEFAULT_SELECTIONS stands in
// for a typical day, and the user can edit it on the review screen.

export interface RoutineOption {
  id: string;
  label: string; // what the user sees
  brandIds: string[]; // brands behind this choice
}

export interface RoutineStep {
  id: "morning" | "noon" | "evening" | "daily" | "misc";
  title: string;
  question: string;
  hint: string;
  mandatory: boolean; // false = the user may skip it
  options: RoutineOption[];
}

export const ROUTINE_STEPS: RoutineStep[] = [
  {
    id: "morning",
    title: "Your morning routine",
    question: "What do you use between waking up and leaving the house?",
    hint: "Think about your bathroom, your kitchen and your first cup of something.",
    mandatory: false,
    options: [
      { id: "m-toothpaste", label: "Toothpaste", brandIds: ["colgate"] },
      { id: "m-soap-shampoo", label: "Soap, shampoo or detergent", brandIds: ["lux-dove", "godrej-no1"] },
      { id: "m-hair-oil", label: "Coconut or hair oil", brandIds: ["parachute"] },
      { id: "m-glasses", label: "Glasses or contact lenses", brandIds: ["lenskart", "titan"] },
      { id: "m-honey", label: "Honey, chyawanprash or Ayurvedic products", brandIds: ["dabur"] },
      { id: "m-tea", label: "Tea, salt or packaged water", brandIds: ["tata-consumer"] },
      { id: "m-coffee", label: "Coffee or instant noodles", brandIds: ["nestle"] },
      { id: "m-biscuits", label: "Biscuits or bread", brandIds: ["britannia"] },
      { id: "m-atta", label: "Atta, biscuits or snacks from ITC brands", brandIds: ["itc"] },
    ],
  },
  {
    id: "noon",
    title: "Your noon routine",
    question: "How do you eat and buy things around lunchtime?",
    hint: "Lunch at work, a quick snack, or a cold drink in the afternoon.",
    mandatory: false,
    options: [
      { id: "n-food-app", label: "Order lunch on a food app", brandIds: ["zomato", "swiggy"] },
      { id: "n-quick-grocery", label: "Quick grocery delivery in minutes", brandIds: ["zomato", "swiggy"] },
      { id: "n-pizza", label: "Pizza", brandIds: ["dominos", "pizza-hut"] },
      { id: "n-fried-chicken", label: "Fried chicken or a coffee outlet", brandIds: ["kfc"] },
      { id: "n-snacks", label: "Packaged snacks or noodles", brandIds: ["nestle", "itc", "britannia"] },
      { id: "n-cold-drink", label: "Cold drinks", brandIds: ["varun"] },
    ],
  },
  {
    id: "evening",
    title: "Your evening routine",
    question: "How do you get around, shop and stay connected after work?",
    hint: "Your commute, your phone, and where you buy clothes or groceries.",
    mandatory: false,
    options: [
      { id: "e-bike", label: "Two-wheeler and petrol", brandIds: ["hero", "ioc", "bpcl"] },
      { id: "e-ev", label: "Electric scooter", brandIds: ["ather", "ola-electric"] },
      { id: "e-car", label: "Car and petrol", brandIds: ["maruti", "hyundai", "ioc"] },
      { id: "e-mobile", label: "Mobile and broadband", brandIds: ["airtel", "jio", "vi"] },
      { id: "e-groceries", label: "Supermarket for groceries", brandIds: ["dmart"] },
      { id: "e-fashion", label: "Clothes and fashion stores", brandIds: ["westside", "jockey"] },
      { id: "e-online", label: "Low-priced online shopping", brandIds: ["meesho"] },
      { id: "e-beauty", label: "Beauty and cosmetics", brandIds: ["nykaa"] },
      { id: "e-watch-jewel", label: "Watches or jewellery", brandIds: ["titan"] },
      { id: "e-paint", label: "Paint for your home", brandIds: ["asian-paints"] },
      { id: "e-appliances", label: "Fans and kitchen appliances", brandIds: ["atomberg"] },
    ],
  },
  {
    id: "daily",
    title: "Your daily routine",
    question: "What money, work and entertainment tools do you use every day?",
    hint: "Your bank, how you pay, insurance, loans, and what you watch or listen to.",
    mandatory: false,
    options: [
      { id: "d-bank", label: "Bank account", brandIds: ["hdfc-bank", "icici-bank", "sbi", "kotak"] },
      { id: "d-upi", label: "UPI payments and bill payments", brandIds: ["paytm"] },
      { id: "d-credit-card", label: "Credit card", brandIds: ["sbi-card", "hdfc-bank", "icici-bank"] },
      { id: "d-insurance", label: "Life or health insurance", brandIds: ["lic", "hdfc-life", "star-health"] },
      { id: "d-loan", label: "EMI or personal loan", brandIds: ["bajaj-finance"] },
      { id: "d-it-work", label: "Software or IT services at work", brandIds: ["infosys", "tcs", "wipro"] },
      { id: "d-music", label: "Music, music players or playlists", brandIds: ["saregama"] },
      { id: "d-tv", label: "TV channels or serials", brandIds: ["zee", "sun-tv"] },
    ],
  },
  {
    id: "misc",
    title: "Your miscellaneous routine",
    question: "Anything else you use now and then?",
    hint: "Optional. Skip this if nothing fits.",
    mandatory: false,
    options: [
      { id: "x-flights", label: "Flights", brandIds: ["indigo"] },
      { id: "x-trains", label: "Train travel", brandIds: ["irctc"] },
      { id: "x-hotels", label: "Hotel stays", brandIds: ["indian-hotels", "oyo"] },
      { id: "x-medicines", label: "Medicines from the chemist", brandIds: ["sun-pharma", "apollo"] },
      { id: "x-hospital", label: "Hospital or clinic visits", brandIds: ["apollo"] },
    ],
  },
];

// Used when a user skips every step. Pre-selected on the review screen so they
// can see what we assumed and edit it.
export const DEFAULT_SELECTIONS: string[] = [
  "m-toothpaste",
  "m-soap-shampoo",
  "m-tea",
  "m-biscuits",
  "n-food-app",
  "n-cold-drink",
  "e-mobile",
  "e-groceries",
  "d-bank",
  "d-upi",
  "d-music",
];
