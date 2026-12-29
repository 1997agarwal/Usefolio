// Which listed company stands behind each competitor name used in brands.ts.
// The key must match the text in `competitors` exactly. Names that are missing here are shown
// as "no share to look at" (unlisted, listed abroad, or not on NSE). Never guess a match.
// scripts/fetch_fundamentals.py reads the tickers in this file too.

export interface CompetitorListing {
  ticker: string; // NSE symbol
  company: string; // listed company behind the name
}

export const COMPETITOR_LISTINGS: Record<string, CompetitorListing> = {
  // Personal care, home and paint
  "Pepsodent (HUL)": { ticker: "HINDUNILVR", company: "Hindustan Unilever" },
  "Lux (HUL)": { ticker: "HINDUNILVR", company: "Hindustan Unilever" },
  "Dabur Red": { ticker: "DABUR", company: "Dabur India" },
  "Dabur Amla": { ticker: "DABUR", company: "Dabur India" },
  "Patanjali": { ticker: "PATANJALI", company: "Patanjali Foods" },
  "Godrej No.1": { ticker: "GODREJCP", company: "Godrej Consumer Products" },
  "Bajaj Almond Drops": { ticker: "BAJAJCON", company: "Bajaj Consumer Care" },
  "Berger Paints": { ticker: "BERGEPAINT", company: "Berger Paints India" },
  "Kansai Nerolac": { ticker: "KANSAINER", company: "Kansai Nerolac Paints" },

  // Packaged food
  "ITC Sunfeast": { ticker: "ITC", company: "ITC" },
  "ITC Yippee": { ticker: "ITC", company: "ITC" },
  "Aashirvaad Salt (ITC)": { ticker: "ITC", company: "ITC" },
  "Tata Consumer (Tata Tea)": { ticker: "TATACONSUM", company: "Tata Consumer Products" },
  "Tata Consumer": { ticker: "TATACONSUM", company: "Tata Consumer Products" },
  "Britannia": { ticker: "BRITANNIA", company: "Britannia Industries" },

  // Food delivery and restaurants
  "Swiggy": { ticker: "SWIGGY", company: "Swiggy" },
  "Zomato (Eternal)": { ticker: "ETERNAL", company: "Eternal (formerly Zomato)" },
  "Pizza Hut (Sapphire Foods)": { ticker: "SAPPHIRE", company: "Sapphire Foods India" },
  "Domino's (Jubilant FoodWorks)": { ticker: "JUBLFOOD", company: "Jubilant FoodWorks" },
  "Burger King (Restaurant Brands Asia)": { ticker: "RBA", company: "Restaurant Brands Asia" },
  "McDonald's (Westlife Foodworld)": { ticker: "WESTLIFE", company: "Westlife Foodworld" },

  // Shopping and fashion
  "Reliance Smart": { ticker: "RELIANCE", company: "Reliance Industries" },
  "Tira (Reliance)": { ticker: "RELIANCE", company: "Reliance Industries" },
  "Pantaloons (Aditya Birla Fashion)": { ticker: "ABFRL", company: "Aditya Birla Fashion and Retail" },
  "Kalyan Jewellers": { ticker: "KALYANKJIL", company: "Kalyan Jewellers India" },
  "Lux Cozi (Lux Industries)": { ticker: "LUXIND", company: "Lux Industries" },
  "Titan Eye+ (Titan)": { ticker: "TITAN", company: "Titan Company" },
  "Crompton": { ticker: "CROMPTON", company: "Crompton Greaves Consumer Electricals" },
  "Havells": { ticker: "HAVELLS", company: "Havells India" },
  "Rupa & Co": { ticker: "RUPA", company: "Rupa & Company" },

  // Banking, insurance and lending
  "HDFC Bank": { ticker: "HDFCBANK", company: "HDFC Bank" },
  "ICICI Bank": { ticker: "ICICIBANK", company: "ICICI Bank" },
  "ICICI Bank cards": { ticker: "ICICIBANK", company: "ICICI Bank" },
  "Axis Bank": { ticker: "AXISBANK", company: "Axis Bank" },
  "Axis Bank cards": { ticker: "AXISBANK", company: "Axis Bank" },
  "Bank of Baroda": { ticker: "BANKBARODA", company: "Bank of Baroda" },
  "IndusInd Bank": { ticker: "INDUSINDBK", company: "IndusInd Bank" },
  "HDFC Life": { ticker: "HDFCLIFE", company: "HDFC Life Insurance" },
  "SBI Life": { ticker: "SBILIFE", company: "SBI Life Insurance" },
  "ICICI Life (was ICICI Prudential Life)": { ticker: "ICICILIFE", company: "ICICI Life Insurance" },
  "Niva Bupa": { ticker: "NIVABUPA", company: "Niva Bupa Health Insurance" },
  "ICICI Lombard": { ticker: "ICICIGI", company: "ICICI Lombard General Insurance" },
  "Bajaj Finserv": { ticker: "BAJAJFINSV", company: "Bajaj Finserv" },
  "Shriram Finance": { ticker: "SHRIRAMFIN", company: "Shriram Finance" },

  // Health
  "Dr. Reddy's": { ticker: "DRREDDY", company: "Dr. Reddy's Laboratories" },
  "Cipla": { ticker: "CIPLA", company: "Cipla" },
  "Max Healthcare": { ticker: "MAXHEALTH", company: "Max Healthcare Institute" },
  "Fortis Healthcare": { ticker: "FORTIS", company: "Fortis Healthcare" },

  // Telecom, media and IT
  "Airtel": { ticker: "BHARTIARTL", company: "Bharti Airtel" },
  "Jio": { ticker: "JPL", company: "Jio Platforms" },
  "Vi (Vodafone Idea)": { ticker: "IDEA", company: "Vodafone Idea" },
  "Tips Industries": { ticker: "TIPSMUSIC", company: "Tips Music (formerly Tips Industries)" },
  "Sun TV": { ticker: "SUNTV", company: "Sun TV Network" },
  "Zee Entertainment": { ticker: "ZEEL", company: "Zee Entertainment Enterprises" },
  "Saregama": { ticker: "SAREGAMA", company: "Saregama India" },
  "Infosys": { ticker: "INFY", company: "Infosys" },
  "TCS": { ticker: "TCS", company: "Tata Consultancy Services" },
  "Wipro": { ticker: "WIPRO", company: "Wipro" },

  // Travel, mobility and fuel
  "Maruti Suzuki": { ticker: "MARUTI", company: "Maruti Suzuki India" },
  "Hyundai Motor India": { ticker: "HYUNDAI", company: "Hyundai Motor India" },
  "Tata Motors": { ticker: "TMPV", company: "Tata Motors Passenger Vehicles" },
  "Bajaj Auto": { ticker: "BAJAJ-AUTO", company: "Bajaj Auto" },
  "TVS Motor": { ticker: "TVSMOTOR", company: "TVS Motor Company" },
  "Ather": { ticker: "ATHERENERG", company: "Ather Energy" },
  "Ola Electric": { ticker: "OLAELEC", company: "Ola Electric Mobility" },
  "Indian Oil": { ticker: "IOC", company: "Indian Oil Corporation" },
  "Bharat Petroleum": { ticker: "BPCL", company: "Bharat Petroleum Corporation" },
  "Hindustan Petroleum": { ticker: "HINDPETRO", company: "Hindustan Petroleum Corporation" },
  "Paytm Travel": { ticker: "PAYTM", company: "One97 Communications (Paytm)" },
  "Ginger (Indian Hotels)": { ticker: "INDHOTEL", company: "Indian Hotels Company" },
  "Oberoi Hotels": { ticker: "EIHOTEL", company: "EIH (Oberoi Hotels)" },
  "ITC Hotels (ITC)": { ticker: "ITCHOTELS", company: "ITC Hotels" },
};
