import { BUSINESS } from "../data/business";
import type { CompanyNote } from "../data/companyNotes";
import { SEGMENTS, segmentShares } from "../data/segments";
import { cashCheck, growthOf, nseLink, splitText } from "../lib/business";
import type { StockFundamentals } from "../lib/fundamentals";

// The "understand the business" parts of a company page. Facts and sources only.

const pct = (v: number) => (v > 0 && v < 1 ? "under 1%" : `${v.toFixed(0)}%`);
const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function HowItEarns({ ticker }: { ticker: string }) {
  const b = BUSINESS[ticker];
  if (!b) return null;
  return (
    <section className="earns">
      <h3>How it makes money</h3>
      <p>{b.earns}</p>
      <p><strong>What its costs depend on:</strong> {b.costs}</p>
    </section>
  );
}

export function InsideShare({ ticker, brand, note, data }: { ticker: string; brand: string; note?: CompanyNote; data?: StockFundamentals }) {
  const split = SEGMENTS[ticker];
  if (!split && !note?.whatElse) return null;
  const parts = split ? segmentShares(split) : [];
  const yours = parts.filter((p) => p.yours);
  const newest = Object.keys(data?.netIncomeCrore ?? {}).sort().pop();
  const showProfit = parts.some((p) => p.profitShare != null);
  const yoursSales = yours.reduce((t, p) => t + p.salesShare, 0);
  const yoursProfit = showProfit ? yours.reduce((t, p) => t + (p.profitShare ?? 0), 0) : null;
  return (
    <section className="inside-note" aria-label="What's inside this share">
      <h3>What's inside this share</h3>
      {note?.whatElse && <p>{note.whatElse}</p>}
      {split && (
        <>
          <p className="seg-lead">
            {yours.length === parts.length
              ? `${brand} covers all the main parts of this company.`
              : <>The parts with {brand} make up <strong>{pct(yoursSales)} of sales</strong>{yoursProfit != null && <> and <strong>{pct(yoursProfit)} of profit</strong></>}.</>}
          </p>
          <ul className="segs">
            {parts.map((p) => (
              <li key={p.name} className={p.yours ? "yours" : ""}>
                <span className="seg-name">{p.name}{p.yours && <span className="sr-only"> (includes {brand})</span>}</span>
                <span className="seg-track" aria-hidden="true"><span style={{ width: `${Math.max(1, p.salesShare)}%` }} /></span>
                <span className="seg-num">
                  {pct(p.salesShare)} of sales
                  {p.profitShare != null ? ` · ${pct(p.profitShare)} of profit` : p.profit != null ? (p.profit < 0 ? " · made a loss" : " · made a profit") : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="fine-print">
            Year to {split.yearEnd}. {split.note ? `${split.note} ` : ""}Profit is before interest, tax and head-office costs. Shares are worked out before removing sales between the company's own parts.{" "}
            {newest && newest > split.year && "Newer yearly results are out, so this split may have changed. "}
            <a href={split.url} target="_blank" rel="noreferrer">Source: {split.source}</a>
          </p>
        </>
      )}
    </section>
  );
}

export function GrowthAndCash({ ticker, data, hasOneOff }: { ticker: string; data?: StockFundamentals; hasOneOff: boolean }) {
  const sales = growthOf(data?.revenueCrore);
  const profit = growthOf(data?.netIncomeCrore);
  const cash = cashCheck(ticker, data);
  if (!sales && !profit && !cash) return null;
  return (
    <section>
      <h3>Growth and cash</h3>
      {(sales || profit) && (
        <dl className="facts">
          {sales && <div><dt>Sales, over {sales.years} years</dt><dd>{sales.text}</dd></div>}
          {profit && <div><dt>Profit, over {profit.years} years</dt><dd>{profit.text}</dd></div>}
        </dl>
      )}
      {cash && <p className="small">{cash}</p>}
      <p className="fine-print">
        {hasOneOff && "Profit here includes the one-time item explained above, so the profit growth and cash figures are distorted. "}
        Growth is the average between the first and last year, so it hides ups and downs. Past growth does not tell you what comes next.
      </p>
    </section>
  );
}

export function PayoutsAndDates({ ticker, data }: { ticker: string; data?: StockFundamentals }) {
  if (!data || data.error) return null;
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time
  const next = data.nextResults && data.nextResults.date >= today ? data.nextResults : null;
  const split = data.lastSplit ? splitText(data.lastSplit.ratio) : null;
  const paid = data.dividendLast12m;
  const site = data.website && /^https?:\/\//.test(data.website) ? data.website : null;
  return (
    <details className="fold">
      <summary>Dividends, results dates and official links</summary>
      <dl className="facts">
        {paid != null && (
          <div>
            <dt>Dividends in the last 12 months</dt>
            <dd>{paid > 0 ? `₹${paid} a share${data.price ? `, ${((paid / data.price) * 100).toFixed(1)}% of today's price` : ""}` : "None"}</dd>
          </div>
        )}
        {split && data.lastSplit && <div><dt>Last bonus or split</dt><dd>{day(data.lastSplit.date)}: {split}</dd></div>}
        <div>
          <dt>Next results</dt>
          <dd>{next ? (next.estimate ? `Around ${day(next.date)} (estimate)` : day(next.date)) : "Date not known"}</dd>
        </div>
      </dl>
      <p className="small">
        A dividend is cash paid to owners from the company's money. The share price usually drops by about that much on the day, so it is not free money, and it can stop.
        {" "}In a bonus issue or a split, you get more shares and each is worth less. The total stays the same.{split ? " Our price chart already allows for this." : ""}
      </p>
      <p className="links">
        <a href={nseLink(ticker)} target="_blank" rel="noreferrer">NSE page: owners, filings and announcements</a>
        {site && <a href={site} target="_blank" rel="noreferrer">Company website</a>}
      </p>
      <p className="fine-print">We do not show who owns the company, because our data source gets it wrong. NSE lists it under "Shareholding pattern", including how many of the founders' shares are pledged for loans.</p>
    </details>
  );
}
