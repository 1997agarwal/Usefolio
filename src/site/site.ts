// Small helpers for the website pages. They work without this script too, apart from the label on the home page.
import { BRANDS } from "../data/brands";
import { loadProfile, moveOldAccount } from "../lib/account";
import { accountsOpen, signedInEmail } from "../lib/cloud";
import { switchTheme } from "../lib/theme";
import { formatCrore, loadFundamentals, yearEndLabel, type FundamentalsFile } from "../lib/fundamentals";

moveOldAccount();
document.querySelector(".theme-btn")?.addEventListener("click", switchTheme);

// "Sign up free" is wrong for someone who already has an account here, or a saved list when there is no login.
if (accountsOpen ? signedInEmail() : loadProfile()?.completedAt) {
  for (const link of document.querySelectorAll<HTMLElement>("[data-start]")) link.textContent = "Open the app";
  for (const link of document.querySelectorAll<HTMLElement>("[data-new]")) link.hidden = true;
}
for (const el of document.querySelectorAll("[data-brands]")) el.textContent = String(BRANDS.length);

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

const updated = document.getElementById("updated");
const picks = document.getElementById("flip-picks");
if (updated || picks) {
  void loadFundamentals().then((file) => {
    if (updated && file) {
      updated.textContent = `Company numbers were last updated on ${fmtDate(file.generatedAt)}.`;
      updated.hidden = false;
    }
    if (picks) startLabel(picks, file);
  });
}

// Tickers from brands.ts. The names people say, not the company names.
const EXAMPLES = [
  { name: "Maggi", ticker: "NESTLEIND" },
  { name: "Tanishq", ticker: "TITAN" },
  { name: "Jockey", ticker: "PAGEIND" },
  { name: "Zudio", ticker: "TRENT" },
  { name: "Zomato", ticker: "ETERNAL" },
  { name: "Colgate", ticker: "COLPAL" },
];

// The newest full year that has both sales and profit.
function keptPer100(file: FundamentalsFile | null, ticker: string) {
  const d = file?.stocks[ticker];
  const year = Object.keys(d?.revenueCrore ?? {}).filter((y) => d?.netIncomeCrore?.[y] != null).sort().pop();
  if (!d || !year) return null;
  const sales = d.revenueCrore![year];
  return { sales, kept: (d.netIncomeCrore![year] / sales) * 100, period: yearEndLabel(d, year) ?? year };
}

function startLabel(box: HTMLElement, file: FundamentalsFile | null) {
  const label = document.getElementById("label")!;
  const source = document.getElementById("flip-source")!;
  const show = (ex: (typeof EXAMPLES)[number]) => {
    const brand = BRANDS.find((b) => b.ticker === ex.ticker);
    if (!brand) return;
    for (const b of box.children) b.setAttribute("aria-pressed", String(b.textContent === ex.name));
    const n = keptPer100(file, ex.ticker);
    const say = (selector: string, text: string) => (label.querySelector(selector)!.textContent = text);
    say(".label-front strong", ex.name);
    say(".label-back strong", brand.company);
    const kept = n && (Math.abs(n.kept) < 10 ? n.kept.toFixed(1) : n.kept.toFixed(0));
    say(
      ".label-back p",
      `Listed on NSE as ${ex.ticker}.` +
        (n ? ` It sold ${formatCrore(n.sales)} in the year to ${n.period}, and ${n.kept >= 0 ? `kept ₹${kept} of every ₹100 as profit` : "made a loss"}.` : ""),
    );
    source.textContent = `For learning only, not advice.${file ? ` Numbers from Yahoo Finance, updated ${fmtDate(file.generatedAt)}.` : ""}`;
    label.classList.remove("turn");
    void label.offsetWidth; // restart the animation
    label.classList.add("turn");
  };
  box.replaceChildren(
    ...EXAMPLES.map((ex) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "option";
      b.textContent = ex.name;
      b.addEventListener("click", () => show(ex));
      return b;
    }),
  );
  show(EXAMPLES[0]);
}
