import { BUSINESS } from "../data/business";
import type { CompanyNote } from "../data/companyNotes";
import { HEALTH } from "../data/lenders";
import { everyoneElse, OWNERS } from "../data/owners";
import { SEGMENTS, segmentShares } from "../data/segments";
import { cashCheck, growthOf, nseLink, splitText } from "../lib/business";
import type { StockFundamentals } from "../lib/fundamentals";
import MetricHint from "./MetricHint";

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
      <p><strong>Who its customers are:</strong> {b.customers}</p>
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
            Year to {split.yearEnd}. {split.note ? `${split.note} ` : ""}{split.parts.some((p) => p.profit != null) && "Profit is before interest, tax and head-office costs. "}Shares are worked out before removing sales between the company's own parts.{" "}
            {newest && newest > split.year && "Newer yearly results are out, so this split may have changed. "}
            <a href={split.url} target="_blank" rel="noreferrer">Source: {split.source}</a>
          </p>
        </>
      )}
    </section>
  );
}

const two = (v: number) => v.toFixed(2);

// For banks, lenders and insurers, whose usual ratios say little. Facts with an explanation, never a verdict.
export function LendingOrClaims({ ticker }: { ticker: string }) {
  const h = HEALTH[ticker];
  if (!h) return null;
  return (
    <section className="health">
      <h3>{h.kind === "lender" ? "Are its loans being paid back?" : "Can it pay claims, and do customers stay?"}</h3>
      {h.kind === "lender" ? (
        <>
          <dl className="facts">
            <div><dt>Bad loans <MetricHint label="bad loans" text="Loans where repayments are overdue (usually 90+ days). Shown as a share of total loans given." /></dt><dd>{two(h.badLoans)}%{h.badLoansBefore && <small> ({two(h.badLoansBefore.value)}% {h.badLoansBefore.when})</small>}</dd></div>
            <div><dt>Bad loans not yet covered <MetricHint label="bad loans not yet covered" text="Bad loans minus the money the lender has already set aside as a buffer for expected losses." /></dt><dd>{two(h.badLoansNet)}%</dd></div>
            <div><dt>Lending margin{h.marginPeriod && `, ${h.marginPeriod}`} <MetricHint label="lending margin" text="Net interest margin (NIM): interest earned on loans minus interest paid on deposits/borrowing, as a % of earning assets." /></dt><dd>{h.margin != null ? `${two(h.margin)}% a year` : "n/a"}</dd></div>
          </dl>
          <p className="small">
            Of every ₹100 lent, about ₹{two(h.badLoans)} is a bad loan, usually one not paid for 90 days or more. The company has already set money aside for part of that, which leaves ₹{two(h.badLoansNet)}.
            {h.margin != null && ` The margin (called NIM) is what it earns on lending after paying for the money it lends.`} Card and personal loans usually have more bad loans than home loans, so compare similar lenders.
          </p>
        </>
      ) : (
        <>
          <dl className="facts">
            <div><dt>Solvency ratio <MetricHint label="solvency ratio" text="Shows whether the insurer holds enough cushion above the minimum required by law (1.50) to pay future claims." /></dt><dd>{two(h.solvency)} <small>(the law asks for 1.50)</small></dd></div>
            <div><dt>Still paying after 13 months <MetricHint label="13-month persistency" text="Share of policies (by premium) where customers kept paying into the second year." /></dt><dd>{h.kept13.toFixed(0)}%</dd></div>
            <div><dt>Still paying after 61 months <MetricHint label="61-month persistency" text="Share of policies (by premium) still active after five years—shows long-term customer stickiness." /></dt><dd>{h.kept61.toFixed(0)}%</dd></div>
          </dl>
          <p className="small">
            Solvency compares the money an insurer has with the money the rules say it must keep for claims. "Still paying" (called persistency) is the share of premium that customers keep paying. When people stop early, both they and the insurer usually lose out.
          </p>
        </>
      )}
      <p className="fine-print">
        At {h.period}. We copy these by hand from the company's own results, so newer ones may be out. Companies can work them out in slightly different ways.{" "}
        <a href={h.url} target="_blank" rel="noreferrer">Source: {h.source}</a>
      </p>
    </section>
  );
}

const PLEDGE = {
  none: "None of the promoters' shares are pledged.",
  tiny: "Promoters have pledged a very small number of shares, under 1% of the company.",
  some: "Some of the promoters' shares are pledged. The company's table has the details.",
};

export function WhoOwnsIt({ ticker }: { ticker: string }) {
  const o = OWNERS[ticker];
  return (
    <details className="fold">
      <summary>Who owns this company</summary>
      {o ? (
        <>
          <ul className="segs owners">
            {([
              ["Promoters (the founders or parent company)", o.promoters],
              ["Indian funds, banks and insurers", o.indian],
              ["Foreign funds and companies", o.foreign],
              ["Everyone else, including small investors", everyoneElse(o)],
            ] as [string, number][]).map(([name, v]) => (
              <li key={name}>
                <span className="seg-name">{name}</span>
                <span className="seg-track" aria-hidden="true"><span style={{ width: `${v}%` }} /></span>
                <span className="seg-num">{v === 0 ? "None" : `${v.toFixed(1)}%`}</span>
              </li>
            ))}
          </ul>
          <p className="small">
            {o.promoters === 0 ? "The company names no promoter, meaning no founder or parent in control." : o.promoter ? `The promoter is ${o.promoter}.` : ""}
            {o.pledge && ` ${PLEDGE[o.pledge]}`}{o.pledge && o.pledge !== "none" && " Pledged shares are promised to a lender, who can sell them if a loan is not repaid."}
            {o.note && ` ${o.note}`}
          </p>
          <p className="fine-print">
            At {o.asOf}. We copy this by hand from the company's own website, so a newer table may be out.{" "}
            <a href={o.url} target="_blank" rel="noreferrer">Source: the company's shareholding table</a>
          </p>
        </>
      ) : (
        <p className="small">
          We have not added this one yet. The company publishes it every three months as its "shareholding pattern". It shows how much belongs to promoters (the founders or parent company), funds and small investors, and how many promoter shares are pledged for loans.{" "}
          <a href={nseLink(ticker)} target="_blank" rel="noreferrer">See it on NSE</a>
        </p>
      )}
    </details>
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
            <dt>Dividends in the last 12 months <MetricHint label="dividends" text="Cash paid out to shareholders per share over the last 12 months. The percentage compares that payout with today's share price (dividend yield)." /></dt>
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
    </details>
  );
}
