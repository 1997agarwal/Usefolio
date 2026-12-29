import { newListingNote, oneOffFor } from "../data/companyNotes";
import { benchmarkCompare, impliedGrowth, maxDrawdown, sizeBand } from "../lib/risk";
import { isFinancial, type StockFundamentals } from "../lib/fundamentals";
import { slicePriceRange } from "../lib/priceRange";
import { fmtPct, fmtPrice, type PricePoint } from "./StockBits";

const shortDay = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// Neutral price-and-risk context worked out from existing price and market-cap data.
// Describes what happened and simple arithmetic. Never forecasts or judges a share (AGENTS.md §1).
export function PriceAndRisk({
  ticker,
  data,
  niftyHistory,
}: {
  ticker: string;
  data?: StockFundamentals;
  niftyHistory?: PricePoint[] | null;
}) {
  if (!data || data.error) return null;
  const slice12m = slicePriceRange(data.priceHistory, "12m");
  const dd = maxDrawdown(slice12m.points);
  const band = sizeBand(data.marketCapCrore);
  // Skip implied-growth math when profit has a sourced one-off or the listing is too new for steady P/E.
  const distort = oneOffFor(ticker, data).length > 0 || newListingNote(ticker).length > 0;
  const implied = distort ? null : impliedGrowth(data.peRatio);
  const vsNifty = benchmarkCompare(data.priceHistory, niftyHistory, "12m");
  if (!dd && !band && !implied && !vsNifty) return null;

  const ddLabel = slice12m.partial
    ? `Biggest fall in the ${slice12m.points.length} weeks we have (weekly closes)`
    : "Biggest fall in the last 12 months (weekly closes)";

  return (
    <section className="risk-box" aria-label="Price and risk">
      <h3>Price and risk</h3>
      <dl className="facts risk-facts">
        {dd && (
          <div>
            <dt>{ddLabel}</dt>
            <dd>
              {dd.dropPct < -0.5 ? (
                <>
                  <strong>{dd.dropPct.toFixed(1)}%</strong>{" "}
                  <span className="risk-detail">
                    from {fmtPrice(dd.peakClose)} ({shortDay(dd.peakDate)}) to {fmtPrice(dd.troughClose)} ({shortDay(dd.troughDate)})
                  </span>
                </>
              ) : (
                "No meaningful drop in this period"
              )}
            </dd>
          </div>
        )}
        {vsNifty && (
          <div>
            <dt>Compared with Nifty 50 (12 months)</dt>
            <dd>
              <strong>{fmtPct(vsNifty.stockPct)}</strong> vs. Nifty 50 <strong>{fmtPct(vsNifty.benchmarkPct)}</strong>{" "}
              <span className="risk-detail">
                ({vsNifty.diffPct >= 0
                  ? `${vsNifty.diffPct.toFixed(1)} percentage points above`
                  : `${Math.abs(vsNifty.diffPct).toFixed(1)} percentage points below`} the index)
              </span>
            </dd>
          </div>
        )}
        {band && (
          <div>
            <dt>Company size band</dt>
            <dd>
              <strong>{band.label}.</strong> <span className="risk-detail">{band.note}</span>
            </dd>
          </div>
        )}
      </dl>
      {implied && (
        <p className="small risk-implied">
          <strong>What this price is expecting:</strong> At today's P/E of {implied.pe.toFixed(1)} (last 12 months),
          profit would need to grow about <strong>{implied.annualPct.toFixed(0)}% a year</strong> for {implied.years} years
          for the P/E to reach {implied.targetPe} at today's price. {implied.targetPe} is just a reference point, not a fair
          value. This is arithmetic, not a forecast.
          {isFinancial(ticker) ? " For banks and insurers, P/B is usually watched alongside P/E." : ""}
        </p>
      )}
      <p className="fine-print">
        The size band uses today's value and AMFI's June 2026 cut-offs, so it can differ from the official list. Weekly closes can miss sharper daily drops.
        {vsNifty ? " Both 12-month changes are price-only (excluding dividends)." : ""}
      </p>
    </section>
  );
}
