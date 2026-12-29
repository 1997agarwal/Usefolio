// How each company makes money and what its costs depend on, in plain words. One entry per company in brands.ts
// (a test checks this). Facts only: no judging words, and no numbers, because numbers go stale.
export interface Business {
  earns: string;
  costs: string;
}

const bank = (extra: string): Business => ({
  earns: `It takes deposits and lends that money out at a higher rate. The gap is its main income, plus fees from ${extra}.`,
  costs: "Interest paid to savers, staff and branches, and loans that are not paid back. Interest rate changes matter a lot.",
});
const itServices = (extra: string): Business => ({
  earns: `It builds and runs software and technology for large companies, mostly outside India, and bills them for the work. ${extra}`,
  costs: "Mostly salaries. The rupee's value against the dollar also matters, because most customers pay in foreign money.",
});
const fuel: Business = {
  earns: "It buys crude oil, turns it into petrol, diesel and cooking gas in its refineries, and sells them at pumps and to businesses.",
  costs: "Crude oil, by far. Pump prices do not always follow crude, so its profit can swing sharply. The government is the largest owner.",
};
const restaurants = (what: string): Business => ({
  earns: `It sells meals from ${what} and through delivery apps.`,
  costs: "Ingredients such as cheese and chicken, shop rent, staff, delivery, and a fee to the brand's owner on sales.",
});

export const BUSINESS: Record<string, Business> = {
  COLPAL: { earns: "It sells toothpaste, toothbrushes and some personal care products through shops across India.", costs: "Raw materials, packaging and a lot of advertising, plus a royalty to its global parent." },
  HINDUNILVR: { earns: "It sells soap, detergent, shampoo, skin care, tea and other packaged goods through millions of shops.", costs: "Palm oil, crude-based chemicals, tea, packaging and advertising, plus a royalty to its parent, Unilever." },
  DABUR: { earns: "It sells Ayurvedic health products, hair oil, toothpaste, honey and juices, in India and abroad.", costs: "Herbs, honey, edible oils, sugar, packaging and advertising." },
  GODREJCP: { earns: "It sells soap, mosquito repellents, hair colour and air fresheners in India, Indonesia, Africa and other markets.", costs: "Palm oil for soap, chemicals, packaging and advertising. Currency changes abroad matter too." },
  MARICO: { earns: "It sells coconut oil, cooking oil, hair care and foods, in India and countries such as Bangladesh and Vietnam.", costs: "Dried coconut (copra) and vegetable oils. When these prices jump, costs rise quickly." },
  BRITANNIA: { earns: "It sells biscuits, bread, cakes and dairy products through shops across India.", costs: "Wheat flour, sugar, palm oil, milk and packaging." },
  NESTLEIND: { earns: "It sells noodles, coffee, chocolate, baby food and milk products.", costs: "Milk, coffee, cocoa, wheat, edible oil and packaging, plus a royalty to its Swiss parent." },
  TATACONSUM: { earns: "It sells tea, coffee, salt, pulses, spices and packaged water, in India and abroad.", costs: "Tea and coffee prices, which depend on the weather, plus salt, packaging and advertising." },
  ITC: { earns: "It sells cigarettes, packaged food, personal care, farm products and paperboard.", costs: "Leaf tobacco, wheat, edible oil and wood pulp. Cigarette taxes, set by the government, have a big effect." },
  VBL: { earns: "It makes PepsiCo's drinks under licence and sells them to shops. Hot summers sell more drinks.", costs: "Drink concentrate bought from PepsiCo, sugar, plastic bottles, fridges and transport." },
  ETERNAL: { earns: "It earns commission and fees on food orders, sells groceries through Blinkit, and sells ads, tickets and restaurant supplies.", costs: "Buying the goods it sells, delivery riders, small warehouses, discounts and advertising." },
  SWIGGY: { earns: "It earns commission and fees on food and grocery orders, sells ads, and supplies goods to shops and distributors.", costs: "Delivery riders, small warehouses, goods it supplies, discounts and advertising." },
  JUBLFOOD: restaurants("Domino's shops, mainly in India, plus chains abroad,"),
  DEVYANI: restaurants("KFC, Pizza Hut and Costa Coffee outlets"),
  SAPPHIRE: restaurants("KFC and Pizza Hut outlets"),
  DMART: { earns: "It sells groceries, home goods and clothes at low prices. It earns a little on each item and sells a lot of them.", costs: "Buying the goods, staff, and building new stores. It owns many of its stores instead of renting." },
  TRENT: { earns: "It sells its own brands of clothes and accessories in Westside and Zudio stores.", costs: "Making the clothes, shop rent, staff and opening new stores." },
  NYKAA: { earns: "It sells beauty products and fashion online and in stores, and charges brands for ads on its site.", costs: "Buying products, delivery, discounts, advertising and stores." },
  TITAN: { earns: "It sells jewellery, watches and glasses. Most sales come from jewellery, where it earns on making charges and design.", costs: "Gold, by far. When gold rises, sales in rupees rise too, even if people buy less of it." },
  PAGEIND: { earns: "It makes and sells Jockey innerwear and loungewear in India under a licence.", costs: "Cotton yarn and fabric, factory staff, and a royalty to Jockey's owner on sales." },
  ASIANPAINT: { earns: "It sells paint and home decor through a large network of paint shops, mainly in India.", costs: "Materials made from crude oil, and a white pigment called titanium dioxide." },
  LENSKART: { earns: "It makes and sells glasses, sunglasses and contact lenses through its own shops, partner shops and app, in India and abroad.", costs: "Lenses and frames, shop rent, staff, factories and opening new shops." },
  MEESHO: { earns: "It runs an online market for small sellers. It earns from delivering their orders and from ads sellers pay for, not from owning the goods.", costs: "Delivery, by far, then advertising, staff and technology. Orders are small, so each delivery has to cost very little." },
  ATOMBERG: { earns: "It sells energy-saving fans, mixers, smart locks and other home appliances, online and through shops.", costs: "Copper, electronics, magnets and plastic, plus advertising and repairs under warranty. Fan sales depend on a hot summer." },
  HDFCBANK: bank("cards, payments and selling insurance"),
  ICICIBANK: bank("cards, payments and selling insurance"),
  SBIN: { earns: "It takes deposits and lends that money out at a higher rate. The gap is its main income, plus fees. The government is its largest owner.", costs: "Interest paid to savers, a very large staff and branch network, pensions, and loans that are not paid back." },
  KOTAKBANK: bank("cards, share trading and managing investments"),
  PAYTM: { earns: "It earns fees from shops on payments, rent on payment machines, and commission for connecting people to lenders.", costs: "Payment processing, staff, technology and cashback. Rules set by the RBI have a big effect. Most UPI payments earn it very little." },
  SUNPHARMA: { earns: "It makes and sells medicines in India, the US and many other countries, including special ones for skin and eye problems.", costs: "Drug ingredients, research, sales teams, and meeting the rules of regulators such as the US FDA." },
  APOLLOHOSP: { earns: "It charges for treatment in its hospitals, and sells medicines and tests through shops, clinics and an app.", costs: "Doctors and nurses, medicines, equipment and new hospitals, which take years to fill." },
  LICI: { earns: "It collects insurance premiums, invests them for many years, and keeps part of what is left after claims.", costs: "Claims and maturity payments, agents' commission, and how well its investments do." },
  HDFCLIFE: { earns: "It collects life insurance premiums, invests them for many years, and keeps part of what is left after claims.", costs: "Claims, commission to agents and banks that sell its policies, and how well its investments do." },
  STARHEALTH: { earns: "It collects health insurance premiums each year and pays hospital bills for its customers.", costs: "Hospital claims, by far. If treatment costs rise faster than premiums, less is left." },
  BAJFINANCE: { earns: "It lends for phones, appliances, homes and small businesses at a higher rate than it borrows.", costs: "Interest on the money it borrows, staff, and loans that are not paid back." },
  SBICARD: { earns: "It earns interest from people who do not pay their full card bill, plus card fees and a cut of each purchase.", costs: "Interest on the money it borrows, rewards, and bills that are never paid." },
  BHARTIARTL: { earns: "It charges monthly for mobile, broadband and TV, in India and 14 African countries, and serves businesses.", costs: "Spectrum (the right to use airwaves), towers, fibre, power, and interest on borrowing." },
  JPL: { earns: "It charges for mobile and home broadband, and offers digital services.", costs: "Spectrum (the right to use airwaves), towers, fibre and power." },
  IDEA: { earns: "It charges for mobile plans across India.", costs: "Large dues to the government for airwaves and old licence fees, towers, power and network upgrades." },
  SAREGAMA: { earns: "It owns a large library of old and new songs, and earns when apps, films, TV and ads use them.", costs: "Buying rights to new music, making films and shows, and artists' royalties." },
  ZEEL: { earns: "It sells ads on its TV channels, and collects fees from cable, DTH and Zee5 subscribers.", costs: "Making shows and buying film rights. Ad spending falls when companies cut budgets." },
  SUNTV: { earns: "It sells ads on its southern-language channels, collects subscription fees, and owns cricket teams.", costs: "Making shows, film rights, and cricket team fees and players." },
  INFY: itServices("Banks and financial firms are its largest customers."),
  TCS: itServices("Banks and financial firms are its largest customers. Tata Sons owns most of it."),
  WIPRO: itServices("It also does consulting work."),
  MARUTI: { earns: "It makes and sells cars in India and exports them. It also sells spare parts and services.", costs: "Steel, other metals and parts, the Japanese yen, and a royalty to its parent, Suzuki." },
  HYUNDAI: { earns: "It makes and sells cars and SUVs in India and exports them.", costs: "Steel, other metals and parts, currency changes, and a royalty to its Korean parent." },
  HEROMOTOCO: { earns: "It sells motorcycles and scooters, mostly in small towns and villages, plus spare parts.", costs: "Steel, aluminium, rubber and parts. Demand depends on farm incomes and the monsoon." },
  ATHERENERG: { earns: "It designs, makes and sells electric scooters, and also earns from charging, software and service.", costs: "Batteries, by far, then other parts, research and new showrooms. Government support for electric vehicles also matters." },
  OLAELEC: { earns: "It makes and sells electric scooters and motorcycles, and makes some of its own battery cells.", costs: "Batteries and parts, a large factory, repairs under warranty, and interest on loans. Government support for electric vehicles also matters." },
  IOC: fuel,
  BPCL: fuel,
  IRCTC: { earns: "It charges a fee on online train tickets, and runs train catering, bottled water and tours. It is the railways' only official online ticket seller.", costs: "Catering, staff and technology. The government, its largest owner, decides many of its fees." },
  INDIGO: { earns: "It sells flight tickets, plus extras such as seats, bags and cargo.", costs: "Jet fuel, plane rent and repairs. Fuel and rent are mostly priced in dollars, so a weaker rupee costs it more." },
  PRISMOYO: { earns: "It takes a share of what guests pay at hotels and homes that use its brands. Most of these are owned by other people.", costs: "Payments to hotel owners, technology, staff, advertising, and interest on large loans." },
  INDHOTEL: { earns: "It charges for rooms, food and events at its hotels, and earns fees for managing hotels owned by others.", costs: "Staff, power, food, repairs and rent. Most of these stay the same even when rooms are empty." },
};
