import { cityLabel, CITY_OPTIONS, fuelCityFor, type City } from "../data/cities";
import { COMMODITIES, type Commodity, type CommodityId } from "../data/commodities";
import { fmtDay, priceOf, type CommoditiesFile, type EstimateItem } from "../lib/commodities";
import type { FundamentalsFile } from "../lib/fundamentals";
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
  const fuelCity = fuelCityFor(city);
  return (
    <section className="cx" aria-label="Everyday prices">
      <div className="cx-head">
        <h2>Prices around you</h2>
        <label>
          Fuel prices for{" "}
          <select value={city ?? ""} onChange={(e) => onCity(e.target.value as City)}>
            {!city && <option value="" disabled>Pick your city</option>}
            {CITY_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
      </div>
      {city === "other" && (
        <p className="cx-note">We don't have fuel prices for your city yet, so these are for {cityLabel(fuelCity)}. Yours will differ, because state taxes differ.</p>
      )}
      <div className="cx-strip">
        {COMMODITIES.map((c) => {
          const data = priceOf(file, c.id, fuelCity);
          return (
            <button key={c.id} type="button" className={`cx-tile ${active === c.id ? "active" : ""}`} aria-pressed={active === c.id} onClick={() => onOpen(c.id)}>
              <span className="cx-name"><span aria-hidden="true">{c.emoji}</span> {c.name}</span>
              <strong>{data ? showPrice(data.price, !!data.estimate) : "n/a"}</strong>
              <small>{c.unit}</small>
              <small>{isFuel(c.id) ? cityLabel(fuelCity) : "Estimate, not MCX"}</small>
              <Spark points={data?.priceHistory} />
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
  const fuelCity = fuelCityFor(city);
  const data = priceOf(file, c.id, fuelCity);
  const place = isFuel(c.id) ? ` in ${cityLabel(fuelCity)}` : "";

  return (
    <article className="story cx-story" aria-label={c.name}>
      <header className="story-hero cx-hero">
        <span className="gz-chip on-hero">{c.hook}</span>
        <h2><span aria-hidden="true">{c.emoji}</span> {c.name}{place}</h2>
        <div className="story-price">
          <strong>{data ? showPrice(data.price, !!data.estimate) : "n/a"}</strong>
          <span className="story-sub">{c.unit}</span>
          <span className="gz-change">{fmtPct(pctChange(data ?? undefined))} in 12 months</span>
        </div>
      </header>

      {data?.estimate && (
        <p className="gz-caution">
          <strong>This is our estimate, not the MCX price.</strong> MCX is India's commodity exchange, and we don't have its prices.{" "}
          {c.id === "crude" ? "" : "Your jeweller's price will also be higher, and can differ by city. "}
          Check <a href="https://www.mcxindia.com/" target="_blank" rel="noreferrer">MCX</a> for the exchange price.
        </p>
      )}

      <PriceChart points={data?.priceHistory} title={`${c.name}${place}, ₹ ${c.unit}`} neutral />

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
          ? <>Source: <a href="https://ppac.gov.in/" target="_blank" rel="noreferrer">{file.sources.fuel}</a> Other pumps can differ slightly. </>
          : `Source: ${file.sources.estimates} `}
        Not investment advice.
      </p>
    </article>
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
