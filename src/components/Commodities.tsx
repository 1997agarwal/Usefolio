import { placeFor, type City } from "../data/cities";
import { COMMODITIES, type Commodity, type CommodityId } from "../data/commodities";
import { fmtDay, priceOf, type CommoditiesFile, type EstimateItem, type FundItem } from "../lib/commodities";
import type { FundamentalsFile } from "../lib/fundamentals";
import CityPicker from "./CityPicker";
import PriceChart from "./PriceChart";
import { Avatar, fmtPct, fmtPrice, pctChange, Spark } from "./StockBits";

// Petrol, diesel, gold, silver and crude: a strip on the home page and one story each.
// Changes are shown in a neutral colour: a rise is not "good" or "bad" here.

const isFuel = (id: CommodityId) => id === "petrol" || id === "diesel";
// Whole rupees for estimates: decimals would suggest a precision they do not have.
const showPrice = (value: number, estimate: boolean) => (estimate ? `~${fmtPrice(Math.round(value))}` : fmtPrice(value));

export function CommodityStrip({ file, city, active, onOpen, onCity }: {
  file: CommoditiesFile;
  city?: City;
  active: CommodityId | null;
  onOpen: (id: CommodityId) => void;
  onCity: (city: City) => void;
}) {
  const place = placeFor(city);
  return (
    <section className="cx" aria-label="Everyday prices">
      <div className="cx-head">
        <h2>Prices around you</h2>
        <label>
          Fuel prices for{" "}
          <CityPicker value={city} onPick={onCity} label="Your city, for fuel prices" />
        </label>
      </div>
      {city === "other" && (
        <p className="cx-note">We don't have fuel prices for your city yet, so these are for Delhi. Yours will differ, because state taxes differ.</p>
      )}
      <div className="cx-strip">
        {COMMODITIES.map((c) => {
          const data = priceOf(file, c.id, place);
          return (
            <button key={c.id} type="button" className={`cx-tile ${active === c.id ? "active" : ""}`} aria-pressed={active === c.id} onClick={() => onOpen(c.id)}>
              <span className="cx-name"><span aria-hidden="true">{c.emoji}</span> {c.name}</span>
              <strong>{data ? showPrice(data.price, !!(data.estimate || data.fromTax)) : "n/a"}</strong>
              <small>{c.unit}</small>
              <small>{isFuel(c.id) ? `${place.label}${place.kind === "state" ? ", estimate" : ""}` : "Estimate, not MCX"}</small>
              {data?.priceHistory && <Spark points={data.priceHistory} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function CommodityStory({ commodity: c, file, city, fundamentals, canOpen, onOpenCompany }: {
  commodity: Commodity;
  file: CommoditiesFile;
  city?: City;
  fundamentals: FundamentalsFile | null;
  canOpen: (ticker: string) => boolean; // only companies on the user's own list have a story to open
  onOpenCompany: (ticker: string) => void;
}) {
  const place = placeFor(city);
  const data = priceOf(file, c.id, place);
  const where = isFuel(c.id) ? ` in ${place.label}` : "";
  // No history for an estimated city, so show the official Delhi prices for the trend.
  const delhi = data?.fromTax ? priceOf(file, c.id, placeFor("delhi")) : null;

  return (
    <article className="story cx-story" aria-label={c.name}>
      <header className="story-hero cx-hero">
        <span className="gz-chip on-hero">{c.hook}</span>
        <h2><span aria-hidden="true">{c.emoji}</span> {c.name}{where}</h2>
        <div className="story-price">
          <strong>{data ? showPrice(data.price, !!(data.estimate || data.fromTax)) : "n/a"}</strong>
          <span className="story-sub">{c.unit}</span>
          {!data?.fromTax && <span className="gz-change">{fmtPct(pctChange(data ?? undefined))} in 12 months</span>}
        </div>
      </header>

      {data?.estimate && (
        <p className="gz-caution">
          <strong>This is our estimate, not the MCX price.</strong> MCX is India's commodity exchange, and we don't have its prices.{" "}
          {c.id === "crude" ? "" : "Your jeweller's price will also be higher, and can differ by city. "}
          Check <a href="https://www.mcxindia.com/" target="_blank" rel="noreferrer">MCX</a> for the exchange price
          {c.id === "crude" ? "." : <>, or <a href="https://ibjarates.com/" target="_blank" rel="noreferrer">IBJA</a> for the daily rate from India's bullion trade body.</>}
        </p>
      )}

      {data?.fromTax && place.kind === "state" && (
        <p className="gz-caution">
          <strong>This is our estimate for {place.state}.</strong> The government publishes daily prices for only four metros.
          We start from Delhi's official price and swap in {place.state}'s fuel tax. Delivery costs aren't included, so your
          pump is usually up to ₹3 higher.
        </p>
      )}

      <PriceChart
        points={delhi ? delhi.priceHistory : data?.priceHistory}
        title={delhi ? `The trend in Delhi (official prices), ₹ ${c.unit}` : `${c.name}${where}, ₹ ${c.unit}`}
        neutral
      />

      {data?.estimate?.fund && <OnNse name={c.name} e={data.estimate} fund={data.estimate.fund} />}

      <section>
        <h3>What moves it</h3>
        <ul className="cx-moves">
          {c.moves.map((m) => {
            const [lead, ...rest] = m.split(": ");
            return <li key={m}><strong>{lead}:</strong> {rest.join(": ")}</li>;
          })}
        </ul>
      </section>

      {data?.estimate && <HowWeGotIt id={c.id} e={data.estimate} />}

      <section>
        <h3>Listed companies that deal in it</h3>
        <div className="rivals">
          {c.companies.map((co) => {
            const stock = fundamentals?.stocks[co.ticker];
            const body = (
              <>
                <Avatar ticker={co.ticker} label={co.name} />
                <span className="rival-name"><strong>{co.name}</strong><small>{co.role}</small></span>
                <span className="cx-company-price"><strong>{fmtPrice(stock?.price)}</strong><small>{canOpen(co.ticker) ? "See the story →" : `NSE: ${co.ticker}`}</small></span>
              </>
            );
            return canOpen(co.ticker)
              ? <button key={co.ticker} type="button" className="rival cx-company" onClick={() => onOpenCompany(co.ticker)}>{body}</button>
              : <div key={co.ticker} className="rival cx-company">{body}</div>;
          })}
        </div>
        <p className="muted small">
          A change in this price does not tell you which way a share will go. Costs, taxes, demand and competition all matter too.
        </p>
      </section>

      <p className="fine-print">
        {data ? `Price from ${fmtDay(data.asOf)}. ` : ""}
        {isFuel(c.id)
          ? <>Source: <a href="https://ppac.gov.in/" target="_blank" rel="noreferrer">{file.sources.fuel}</a> {data?.fromTax ? "The estimate also uses PPAC's table of state taxes. " : "Other pumps can differ slightly. "}</>
          : `Source: ${file.sources.estimates} `}
        Not investment advice.
      </p>
    </article>
  );
}

// A price people really paid in rupees, so readers can judge our estimate. Not a suggestion to buy the fund.
function OnNse({ name, e, fund }: { name: string; e: EstimateItem; fund: FundItem }) {
  const metal = name.toLowerCase();
  return (
    <section>
      <h3>A real {metal} price from NSE</h3>
      <p>
        Some funds hold real {metal} and trade on NSE like a share. Their price should move roughly in step with {metal}, so you can use one to check our estimate.
      </p>
      <table className="versus">
        <thead>
          <tr><th scope="col"><span className="sr-only">Price</span></th><th scope="col">Latest</th><th scope="col">12 months</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">{fund.name}, one unit</th><td>{fmtPrice(fund.price)}</td><td>{fmtPct(pctChange(fund))}</td></tr>
          <tr><th scope="row">Our estimate</th><td>~{fmtPrice(Math.round(e.price))}</td><td>{fmtPct(pctChange(e))}</td></tr>
        </tbody>
      </table>
      <p className="muted small">
        NSE: {fund.ticker}, last traded {fmtDay(fund.asOf)}. One unit is a tiny slice of {metal}, so compare the change, not the price.
        They won't match exactly: the fund charges fees and trades at different hours. It's here as a reference, not a suggestion to buy it.
      </p>
    </section>
  );
}

function HowWeGotIt({ id, e }: { id: CommodityId; e: EstimateItem }) {
  const metal = id !== "crude";
  return (
    <details className="fold">
      <summary>How we worked this out</summary>
      <table className="versus">
        <tbody>
          <tr><th scope="row">World price ({metal ? "per ounce, 31.1 g" : "Brent, per barrel"})</th><td>US${e.usdPrice.toLocaleString("en-US")}</td></tr>
          <tr><th scope="row">US$1 in rupees</th><td>₹{e.usdInr.toFixed(2)}</td></tr>
          {metal && <tr><th scope="row">Import duty added</th><td>{e.dutyPercent}%</td></tr>}
          {metal && <tr><th scope="row">3% GST and making charges</th><td>Not included</td></tr>}
          {id === "gold" && <tr><th scope="row">22K gold (most jewellery), per 10 g</th><td>~{fmtPrice(Math.round((e.price * 22) / 24))}</td></tr>}
        </tbody>
      </table>
    </details>
  );
}
