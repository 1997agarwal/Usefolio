// Curated brand -> listed company map.
// IMPORTANT: every `ticker` must be verified against NSE before publishing.
// Companies rename and demerge (e.g. Zomato is now Eternal), so check these.
// `scripts/check_tickers.py` compares them with NSE's list, and runs with every refresh.
// Brands whose parent is not listed on NSE/BSE are not included on purpose.

export type CategoryId =
  | "personal-care"
  | "packaged-food"
  | "food-delivery"
  | "shopping"
  | "banking"
  | "health-lending"
  | "telecom-media-it"
  | "travel-mobility";

export interface Category {
  id: CategoryId;
  name: string;
  blurb: string;
}

export interface Brand {
  id: string;
  brand: string; // product brand people actually see
  company: string; // listed parent company
  ticker: string; // NSE symbol (verify before publishing)
  category: CategoryId;
  whatYouUse: string; // plain-language: what the everyday product is
  competitors: string[]; // other brands in the same space
}

export const CATEGORIES: Category[] = [
  {
    id: "personal-care",
    name: "Personal care & home",
    blurb: "Things in your bathroom and kitchen cabinet.",
  },
  {
    id: "packaged-food",
    name: "Packaged food & drinks",
    blurb: "Snacks, biscuits, salt, tea and cold drinks.",
  },
  {
    id: "food-delivery",
    name: "Food delivery & restaurants",
    blurb: "Ordering in, groceries in minutes, and chain restaurants.",
  },
  {
    id: "shopping",
    name: "Shopping, home & fashion",
    blurb: "Supermarkets, clothes, jewellery, beauty and paint for your home.",
  },
  {
    id: "banking",
    name: "Banking & payments",
    blurb: "The bank account and the app you pay with.",
  },
  {
    id: "health-lending",
    name: "Health, insurance & lending",
    blurb: "Medicines, hospitals, insurance, loans and credit cards.",
  },
  {
    id: "telecom-media-it",
    name: "Telecom, media & IT",
    blurb: "Your mobile network, TV, music and IT services.",
  },
  {
    id: "travel-mobility",
    name: "Travel, mobility & fuel",
    blurb: "Your bike or car, petrol pump, trains, flights and hotels.",
  },
];

export const BRANDS: Brand[] = [
  // Personal care & home
  { id: "colgate", brand: "Colgate", company: "Colgate-Palmolive (India)", ticker: "COLPAL", category: "personal-care", whatYouUse: "Toothpaste", competitors: ["Pepsodent (HUL)", "Dabur Red"] },
  { id: "lux-dove", brand: "Lux, Dove, Surf Excel", company: "Hindustan Unilever", ticker: "HINDUNILVR", category: "personal-care", whatYouUse: "Soap, shampoo and detergent", competitors: ["Godrej No.1", "Santoor (unlisted)"] },
  { id: "dabur", brand: "Dabur Honey, Chyawanprash", company: "Dabur India", ticker: "DABUR", category: "personal-care", whatYouUse: "Honey, juices and Ayurvedic products", competitors: ["Patanjali", "Baidyanath (unlisted)"] },
  { id: "godrej-no1", brand: "Godrej No.1, Cinthol", company: "Godrej Consumer Products", ticker: "GODREJCP", category: "personal-care", whatYouUse: "Soap and household insecticides", competitors: ["Lux (HUL)", "Santoor (unlisted)"] },
  { id: "parachute", brand: "Parachute, Saffola", company: "Marico", ticker: "MARICO", category: "personal-care", whatYouUse: "Coconut oil and cooking oil", competitors: ["Dabur Amla", "Bajaj Almond Drops"] },

  // Packaged food & drinks
  { id: "britannia", brand: "Good Day, Marie Gold", company: "Britannia Industries", ticker: "BRITANNIA", category: "packaged-food", whatYouUse: "Biscuits and bread", competitors: ["Parle (unlisted)", "ITC Sunfeast"] },
  { id: "nestle", brand: "Maggi, KitKat, Nescafé", company: "Nestle India", ticker: "NESTLEIND", category: "packaged-food", whatYouUse: "Noodles, chocolate and coffee", competitors: ["ITC Yippee", "Tata Consumer (Tata Tea)"] },
  { id: "tata-consumer", brand: "Tata Salt, Tata Tea, Tetley", company: "Tata Consumer Products", ticker: "TATACONSUM", category: "packaged-food", whatYouUse: "Salt, tea and packaged water", competitors: ["Aashirvaad Salt (ITC)", "Nirma (unlisted)"] },
  { id: "itc", brand: "Aashirvaad, Sunfeast, Bingo", company: "ITC", ticker: "ITC", category: "packaged-food", whatYouUse: "Atta, biscuits and snacks (ITC also sells cigarettes, farm products and paper)", competitors: ["Britannia", "Tata Consumer"] },
  { id: "varun", brand: "Pepsi, 7UP, Sting", company: "Varun Beverages", ticker: "VBL", category: "packaged-food", whatYouUse: "Cold drinks (PepsiCo bottler in India)", competitors: ["Coca-Cola (unlisted bottler)", "Bisleri (unlisted)"] },

  // Food delivery & restaurants
  { id: "zomato", brand: "Zomato, Blinkit", company: "Eternal (formerly Zomato)", ticker: "ETERNAL", category: "food-delivery", whatYouUse: "Food delivery and quick groceries", competitors: ["Swiggy", "Magicpin (unlisted)"] },
  { id: "swiggy", brand: "Swiggy, Instamart", company: "Swiggy", ticker: "SWIGGY", category: "food-delivery", whatYouUse: "Food delivery and quick groceries", competitors: ["Zomato (Eternal)", "Zepto (unlisted)"] },
  { id: "dominos", brand: "Domino's Pizza", company: "Jubilant FoodWorks", ticker: "JUBLFOOD", category: "food-delivery", whatYouUse: "Pizza delivery", competitors: ["Pizza Hut (Sapphire Foods)", "Burger King (Restaurant Brands Asia)"] },
  { id: "kfc", brand: "KFC, Costa Coffee", company: "Devyani International", ticker: "DEVYANI", category: "food-delivery", whatYouUse: "Fried chicken and coffee outlets", competitors: ["McDonald's (Westlife Foodworld)", "Burger King (Restaurant Brands Asia)"] },
  { id: "pizza-hut", brand: "Pizza Hut", company: "Sapphire Foods India", ticker: "SAPPHIRE", category: "food-delivery", whatYouUse: "Pizza dine-in and delivery", competitors: ["Domino's (Jubilant FoodWorks)", "Burger King (Restaurant Brands Asia)"] },

  // Shopping, home & fashion
  { id: "dmart", brand: "DMart", company: "Avenue Supermarts", ticker: "DMART", category: "shopping", whatYouUse: "Supermarket for groceries and home items", competitors: ["Reliance Smart", "BigBasket (Tata, unlisted)"] },
  { id: "westside", brand: "Westside, Zudio", company: "Trent", ticker: "TRENT", category: "shopping", whatYouUse: "Clothes and fashion stores", competitors: ["Pantaloons (Aditya Birla Fashion)", "Max Fashion (unlisted)"] },
  { id: "nykaa", brand: "Nykaa", company: "FSN E-Commerce Ventures (Nykaa)", ticker: "NYKAA", category: "shopping", whatYouUse: "Beauty and cosmetics online and in stores", competitors: ["Tira (Reliance)", "Purplle (unlisted)"] },
  { id: "titan", brand: "Tanishq, Fastrack, Titan watches", company: "Titan Company", ticker: "TITAN", category: "shopping", whatYouUse: "Watches, jewellery and eyewear", competitors: ["Kalyan Jewellers", "Malabar Gold (unlisted)"] },
  { id: "jockey", brand: "Jockey", company: "Page Industries", ticker: "PAGEIND", category: "shopping", whatYouUse: "Innerwear and loungewear", competitors: ["Lux Cozi (Lux Industries)", "Rupa & Co"] },
  { id: "asian-paints", brand: "Asian Paints, Royale", company: "Asian Paints", ticker: "ASIANPAINT", category: "shopping", whatYouUse: "Paint for your home", competitors: ["Berger Paints", "Kansai Nerolac"] },

  { id: "lenskart", brand: "Lenskart, Vincent Chase, John Jacobs", company: "Lenskart Solutions", ticker: "LENSKART", category: "shopping", whatYouUse: "Glasses, sunglasses and contact lenses", competitors: ["Titan Eye+ (Titan)", "Specsmakers (unlisted)"] },
  { id: "meesho", brand: "Meesho", company: "Meesho", ticker: "MEESHO", category: "shopping", whatYouUse: "Low-priced online shopping", competitors: ["Flipkart (unlisted)", "Amazon (listed in the US)"] },
  { id: "atomberg", brand: "Atomberg", company: "Atomberg Technologies", ticker: "ATOMBERG", category: "shopping", whatYouUse: "Fans and kitchen appliances", competitors: ["Crompton", "Havells"] },

  // Banking & payments
  { id: "hdfc-bank", brand: "HDFC Bank", company: "HDFC Bank", ticker: "HDFCBANK", category: "banking", whatYouUse: "Savings account, cards and loans", competitors: ["ICICI Bank", "Axis Bank"] },
  { id: "icici-bank", brand: "ICICI Bank", company: "ICICI Bank", ticker: "ICICIBANK", category: "banking", whatYouUse: "Savings account, cards and loans", competitors: ["HDFC Bank", "Axis Bank"] },
  { id: "sbi", brand: "State Bank of India, YONO", company: "State Bank of India", ticker: "SBIN", category: "banking", whatYouUse: "Public sector bank account and app", competitors: ["Bank of Baroda", "HDFC Bank"] },
  { id: "kotak", brand: "Kotak Mahindra Bank", company: "Kotak Mahindra Bank", ticker: "KOTAKBANK", category: "banking", whatYouUse: "Savings account and fixed deposits", competitors: ["Axis Bank", "IndusInd Bank"] },
  { id: "paytm", brand: "Paytm", company: "One97 Communications (Paytm)", ticker: "PAYTM", category: "banking", whatYouUse: "UPI payments, recharges and bill payments", competitors: ["PhonePe (unlisted)", "Google Pay (unlisted in India)"] },

  // Health, insurance & lending
  { id: "sun-pharma", brand: "Sun Pharma medicines", company: "Sun Pharmaceutical Industries", ticker: "SUNPHARMA", category: "health-lending", whatYouUse: "Medicines from the chemist", competitors: ["Dr. Reddy's", "Cipla"] },
  { id: "apollo", brand: "Apollo Hospitals, Apollo Pharmacy", company: "Apollo Hospitals Enterprise", ticker: "APOLLOHOSP", category: "health-lending", whatYouUse: "Hospitals, clinics and pharmacies", competitors: ["Max Healthcare", "Fortis Healthcare"] },
  { id: "lic", brand: "LIC", company: "Life Insurance Corporation of India", ticker: "LICI", category: "health-lending", whatYouUse: "Life insurance and policies", competitors: ["HDFC Life", "SBI Life"] },
  { id: "hdfc-life", brand: "HDFC Life", company: "HDFC Life Insurance", ticker: "HDFCLIFE", category: "health-lending", whatYouUse: "Life insurance and savings plans", competitors: ["SBI Life", "ICICI Life (was ICICI Prudential Life)"] },
  { id: "star-health", brand: "Star Health", company: "Star Health and Allied Insurance", ticker: "STARHEALTH", category: "health-lending", whatYouUse: "Health insurance", competitors: ["Niva Bupa", "ICICI Lombard"] },
  { id: "bajaj-finance", brand: "Bajaj Finance", company: "Bajaj Finance", ticker: "BAJFINANCE", category: "health-lending", whatYouUse: "Personal loans, EMI and consumer finance", competitors: ["Bajaj Finserv", "Shriram Finance"] },
  { id: "sbi-card", brand: "SBI Card", company: "SBI Cards and Payment Services", ticker: "SBICARD", category: "health-lending", whatYouUse: "Credit cards", competitors: ["Axis Bank cards", "ICICI Bank cards"] },

  // Telecom, media & IT
  { id: "airtel", brand: "Airtel", company: "Bharti Airtel", ticker: "BHARTIARTL", category: "telecom-media-it", whatYouUse: "Mobile, broadband and DTH", competitors: ["Jio", "Vi (Vodafone Idea)"] },
  { id: "jio", brand: "Jio", company: "Jio Platforms", ticker: "JPL", category: "telecom-media-it", whatYouUse: "Mobile and broadband", competitors: ["Airtel", "Vi (Vodafone Idea)"] },
  { id: "vi", brand: "Vi (Vodafone Idea)", company: "Vodafone Idea", ticker: "IDEA", category: "telecom-media-it", whatYouUse: "Mobile network", competitors: ["Airtel", "Jio"] },
  { id: "saregama", brand: "Saregama, Carvaan", company: "Saregama India", ticker: "SAREGAMA", category: "telecom-media-it", whatYouUse: "Music labels, music players and streaming", competitors: ["Tips Industries", "Spotify (not listed in India)"] },
  { id: "zee", brand: "Zee5, Zee TV", company: "Zee Entertainment Enterprises", ticker: "ZEEL", category: "telecom-media-it", whatYouUse: "TV channels and streaming", competitors: ["Sun TV", "JioStar (unlisted)"] },
  { id: "sun-tv", brand: "Sun TV, Sun Network", company: "Sun TV Network", ticker: "SUNTV", category: "telecom-media-it", whatYouUse: "TV channels and regional entertainment", competitors: ["Zee Entertainment", "Saregama"] },
  { id: "infosys", brand: "Infosys", company: "Infosys", ticker: "INFY", category: "telecom-media-it", whatYouUse: "IT services for banks and companies", competitors: ["TCS", "Wipro"] },
  { id: "tcs", brand: "TCS", company: "Tata Consultancy Services", ticker: "TCS", category: "telecom-media-it", whatYouUse: "IT services for banks and companies", competitors: ["Infosys", "Wipro"] },
  { id: "wipro", brand: "Wipro", company: "Wipro", ticker: "WIPRO", category: "telecom-media-it", whatYouUse: "IT services for banks and companies", competitors: ["Infosys", "TCS"] },

  // Travel, mobility & fuel
  { id: "maruti", brand: "Maruti Suzuki", company: "Maruti Suzuki India", ticker: "MARUTI", category: "travel-mobility", whatYouUse: "Cars", competitors: ["Hyundai Motor India", "Tata Motors"] },
  { id: "hyundai", brand: "Hyundai Creta, Venue", company: "Hyundai Motor India", ticker: "HYUNDAI", category: "travel-mobility", whatYouUse: "Cars and SUVs", competitors: ["Maruti Suzuki", "Tata Motors"] },
  { id: "hero", brand: "Hero Splendor", company: "Hero MotoCorp", ticker: "HEROMOTOCO", category: "travel-mobility", whatYouUse: "Motorcycles and scooters", competitors: ["Bajaj Auto", "TVS Motor"] },
  { id: "ather", brand: "Ather", company: "Ather Energy", ticker: "ATHERENERG", category: "travel-mobility", whatYouUse: "Electric scooters", competitors: ["Ola Electric", "TVS Motor", "Bajaj Auto"] },
  { id: "ola-electric", brand: "Ola Electric", company: "Ola Electric Mobility", ticker: "OLAELEC", category: "travel-mobility", whatYouUse: "Electric scooters", competitors: ["Ather", "TVS Motor", "Bajaj Auto"] },
  { id: "ioc", brand: "Indian Oil", company: "Indian Oil Corporation", ticker: "IOC", category: "travel-mobility", whatYouUse: "Petrol and diesel at pumps", competitors: ["Bharat Petroleum", "Hindustan Petroleum"] },
  { id: "bpcl", brand: "Bharat Petroleum", company: "Bharat Petroleum Corporation", ticker: "BPCL", category: "travel-mobility", whatYouUse: "Petrol and diesel at pumps", competitors: ["Indian Oil", "Hindustan Petroleum"] },
  { id: "irctc", brand: "IRCTC", company: "Indian Railway Catering and Tourism Corporation", ticker: "IRCTC", category: "travel-mobility", whatYouUse: "Train tickets and railway catering", competitors: ["MakeMyTrip (listed in the US)", "Paytm Travel"] },
  { id: "indigo", brand: "IndiGo", company: "InterGlobe Aviation", ticker: "INDIGO", category: "travel-mobility", whatYouUse: "Domestic and international flights", competitors: ["Air India (unlisted)", "SpiceJet (listed on BSE, not NSE)"] },
  { id: "indian-hotels", brand: "Taj, Vivanta, Ginger", company: "Indian Hotels Company", ticker: "INDHOTEL", category: "travel-mobility", whatYouUse: "Hotel stays", competitors: ["Oberoi Hotels", "ITC Hotels (ITC)"] },
  { id: "oyo", brand: "OYO", company: "Oravel Stays (PRISM)", ticker: "PRISMOYO", category: "travel-mobility", whatYouUse: "Budget hotel stays", competitors: ["Ginger (Indian Hotels)", "MakeMyTrip (listed in the US)"] },
];
