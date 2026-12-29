import { benchmarkCompare, impliedGrowth, maxDrawdown, sizeBand } from "../lib/risk";
import { isFinancial, type StockFundamentals } from "../lib/fundamentals";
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
  const dd = maxDrawdown(data.priceHistory);
  const band = sizeBand(data.marketCapCrore);
  const implied = impliedGrowth(data.peRatio);
  const vsNifty = benchmarkCompare(data.priceHistory, niftyHistory, "12m");
  if (!dd && !band && !implied && !vsNifty) return null;

  return (
    <section className="risk-box" aria-label="Price and risk">
      <h3>Price and risk</h3>
      <dl className="facts risk-facts">
        {dd && (
          <div>
            <dt>Biggest fall in the last 12 months</dt>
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
                ({vsNifty.diffPct >= 0 ? `${vsNifty.diffPct.toFixed(1)} points above` : `${Math.abs(vsNifty.diffPct).toFixed(1)} points below`} the index)
              </span>
            </dd>
          </div>
        )}
        {band && (
          <div>
            <dt>Company size band</dt>
            <dd>
              <strong>{band.label}</strong> <span className="risk-detail">— {band.note}</span>
            </dd>
          </div>
        )}
      </dl>
      {implied && (
        <p className="small risk-implied">
          <strong>What this price is expecting:</strong> At a P/E of {implied.pe.toFixed(1)}, if the P/E settled around{" "}
          {implied.targetPe} over {implied.years} years, yearly profit would need to grow about{" "}
          <strong>{implied.annualPct.toFixed(0)}% a year</strong> ({implied.multiple.toFixed(1)}× total) just to keep today's
          price unchanged — or the share price could fall.
          {isFinancial(ticker) ? " For banks and insurers, P/B is usually watched alongside P/E." : ""}
        </p>
      )}
      <p className="fine-print">
        The size band uses rough rupee cut-offs, not SEBI's official AMFI list. The P/E calculation is plain arithmetic, not a forecast.
      </p>
    </section>
  );
}
