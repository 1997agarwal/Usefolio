import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { MyTag } from "../lib/account";
import { buildWatchlist, type WatchItem } from "../lib/watchlist";
import { cautionsFor, formatCrore, formatPercent, isFinancial, type FundamentalsFile, type StockFundamentals } from "../lib/fundamentals";
import { ROUTINE_STEPS, type RoutineStep } from "../data/routines";
import { LESSONS, LEVELS, lessonFor, type Lesson, type LessonId } from "../data/lessons";
import { packFor, packName, type Persona } from "../data/personas";
import { COMMODITIES, type CommodityId } from "../data/commodities";
import type { City } from "../data/cities";
import type { CommoditiesFile } from "../lib/commodities";
import { BRANDS, type Brand, type CategoryId } from "../data/brands";
import type { ChecklistId } from "../data/checklist";
import { CommodityStory, CommodityStrip } from "./Commodities";
import BrandMark from "./BrandMark";
import CatalogSheet from "./CatalogSheet";
import CompareSheet from "./CompareSheet";
import CompanyStory from "./CompanyStory";
import { LockIcon } from "./SignUp";
import { Avatar, brandShort, fmtPct, fmtPrice, headline, pctChange, Spark, toneOf } from "./StockBits";

// The home screen. Wide screens: companies on the left, one company's story on the right.
// Small screens: a feed of cards, and the same story opens full-screen.
// It teaches what the numbers mean. It never says buy, sell or hold.

interface Props {
  name: string; // may be empty: a guest does not have to give one
  selections: string[];
  assumedDefaults: boolean;
  fundamentals: FundamentalsFile | null;
  fundamentalsStatus: "loading" | "ready" | "error";
  commodities: CommoditiesFile | null;
  persona?: Persona;
  city?: City;
  onCity: (city: City) => void;
  tags: Record<string, MyTag>;
  learned: Record<string, string[]>; // ticker -> lesson ids marked "Got it"
  notes: Record<string, string>; // ticker -> user's short note
  checks: Record<string, string[]>; // ticker -> checklist ids ticked
  showIntro: boolean;
  onIntroSeen: () => void;
  onTag: (ticker: string, tag: MyTag | null) => void;
  onLearned: (ticker: string, lesson: LessonId) => void;
  onNote: (ticker: string, text: string) => void;
  onToggleCheck: (ticker: string, id: ChecklistId) => void;
  onSignUp?: (why: string) => void; // set for a guest looking around: the main features are locked
  onEdit: () => void;
  onAccount: () => void;
  companyToOpen: string | null;
  onCompanyOpened: () => void;
}

const WIDE = "(min-width: 900px)";

function useIsWide(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(WIDE).matches,
  );
}

function partName(step: RoutineStep): string {
  const name = step.title.replace("Your ", "").replace(" routine", "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function GenZFeed(props: Props) {
  const { name, selections, assumedDefaults, fundamentals, fundamentalsStatus, commodities, persona, city, onCity, tags, learned, notes, checks, showIntro, onIntroSeen, onTag, onLearned, onNote, onToggleCheck, onSignUp, onEdit, onAccount, companyToOpen, onCompanyOpened } = props;
  const wide = useIsWide();
  const locked = onSignUp != null;
  const edit = onSignUp ? () => onSignUp("Pick the products you really use, and see the companies behind your own day.") : onEdit;
  const [part, setPart] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [commodityId, setCommodityId] = useState<CommodityId | null>(null); // open instead of a company
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [compareState, setCompareState] = useState<{ category?: CategoryId; ticker?: string } | null>(null);
  const browseBtnRef = useRef<HTMLButtonElement>(null);
  const compareBtnRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [previewBrand, setPreviewBrand] = useState<Brand | null>(null);
  const [lesson, setLesson] = useState<{ id: LessonId; ticker: string } | null>(null);

  const watchlist = useMemo(() => buildWatchlist(selections), [selections]);
  const routineTickers = useMemo(() => new Set(watchlist.map((w) => w.ticker)), [watchlist]);
  // One section per part of the day that has picks. Each company shows the choice made in that part.
  const sections = useMemo(
    () =>
      ROUTINE_STEPS.map((step) => ({
        step,
        items: buildWatchlist(selections.filter((id) => step.options.some((o) => o.id === id))),
      })).filter((s) => s.items.length > 0),
    [selections],
  );
  const visible = part === "all" ? sections : sections.filter((s) => s.step.id === part);

  // Wide screens always show a story, so fall back to the first company in view.
  const inPart = (ticker: string | null) => visible.some((s) => s.items.some((i) => i.ticker === ticker));
  const inView = inPart(selected);
  const storyTicker = wide ? (inView ? selected : visible[0]?.items[0].ticker ?? null) : selected;
  const commodity = commodities && COMMODITIES.find((c) => c.id === commodityId) || null;
  const previewItem: WatchItem | null = previewBrand
    ? { ticker: previewBrand.ticker, company: previewBrand.company, brands: [previewBrand], reasons: [], stepIds: [] }
    : null;
  const story = commodity ? null : previewItem ?? watchlist.find((w) => w.ticker === storyTicker) ?? null;
  const storyInRoutine = story != null && routineTickers.has(story.ticker);
  const lessonItem = lesson && (watchlist.find((w) => w.ticker === lesson.ticker) ?? (previewItem?.ticker === lesson.ticker ? previewItem : null));
  const fullScreen = !wide && (story != null || commodity != null);

  function openCompany(ticker: string, fromPart?: string) {
    setCommodityId(null);
    setPreviewBrand(null);
    if (!inPart(ticker)) setPart("all");
    setSelected(ticker);
    setSelectedPart(fromPart ?? null);
  }
  function openCatalog() {
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : browseBtnRef.current;
    setCatalogOpen(true);
  }
  function closeCatalog() {
    setCatalogOpen(false);
    // Return focus to whatever opened Browse so keyboard users keep their place.
    const target = restoreFocusRef.current?.isConnected ? restoreFocusRef.current : browseBtnRef.current;
    requestAnimationFrame(() => target?.focus());
  }
  function openCompare(next: { category?: CategoryId; ticker?: string }) {
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : compareBtnRef.current;
    setCompareState(next);
  }
  function closeCompare() {
    setCompareState(null);
    const target = restoreFocusRef.current?.isConnected ? restoreFocusRef.current : compareBtnRef.current;
    requestAnimationFrame(() => target?.focus());
  }
  function openFromCatalog(brand: Brand) {
    setCatalogOpen(false);
    if (routineTickers.has(brand.ticker)) {
      openCompany(brand.ticker);
      return;
    }
    setCommodityId(null);
    setSelected(null);
    setSelectedPart(null);
    setPreviewBrand(brand);
  }
  function closeStory() {
    setCommodityId(null);
    setPreviewBrand(null);
    setSelected(null);
    setSelectedPart(null);
  }

  useEffect(() => {
    if (!companyToOpen) return;
    const brand = BRANDS.find((b) => b.ticker === companyToOpen);
    if (brand) openFromCatalog(brand);
    onCompanyOpened(); // or it would open again after the routine is edited
  }, [companyToOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (lesson) setLesson(null);
      else if (compareState) closeCompare();
      else if (catalogOpen) closeCatalog();
      else if (fullScreen) closeStory();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lesson, compareState, catalogOpen, fullScreen]);

  // Stop the feed scrolling behind the full-screen story or sheets.
  useEffect(() => {
    document.body.style.overflow = fullScreen || catalogOpen || compareState ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [fullScreen, catalogOpen, compareState]);

  const onUntouchedPack = persona != null && [...packFor(persona)].sort().join() === [...selections].sort().join();
  const termCount = new Set(Object.values(learned).flat().filter((id) => LESSONS.some((l) => l.id === id))).size;
  const level = [...LEVELS].reverse().find((l) => termCount >= l.at) ?? LEVELS[0];

  const storyView = commodity && commodities ? (
    <CommodityStory
      key={commodity.id}
      commodity={commodity}
      file={commodities}
      city={city}
      fundamentals={fundamentals}
      canOpen={(ticker) => watchlist.some((w) => w.ticker === ticker)}
      onOpenCompany={openCompany}
    />
  ) : story && (
    <CompanyStory
      key={story.ticker}
      onSignUp={onSignUp}
      item={story}
      fundamentals={fundamentals}
      inRoutine={storyInRoutine}
      learnedHere={learned[story.ticker] ?? []}
      tag={tags[story.ticker]}
      note={notes[story.ticker]}
      checked={checks[story.ticker]}
      onTag={(t) => onTag(story.ticker, t)}
      onNote={(text) => onNote(story.ticker, text)}
      onToggleCheck={(id) => onToggleCheck(story.ticker, id)}
      onCompare={(category, ticker) => openCompare({ category, ticker })}
      onDecode={(id) => setLesson({ id, ticker: story.ticker })}
    />
  );

  // Keep only one row highlighted when the same company appears in multiple parts of the day.
  const activePart = selectedPart && visible.some((s) => s.step.id === selectedPart && s.items.some((i) => i.ticker === storyTicker))
    ? selectedPart
    : visible.find((s) => s.items.some((i) => i.ticker === storyTicker))?.step.id ?? null;

  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <div className="gz">
      <header className="gz-top-bar">
        <button
          type="button"
          className="gz-home-btn"
          aria-label="Usefolio home"
          onClick={() => { setPart("all"); setCommodityId(null); setPreviewBrand(null); setSelected(null); setSelectedPart(null); window.scrollTo(0, 0); }}
        >
          <BrandMark size="sm" />
        </button>

        <nav className="gz-nav" aria-label="Primary">
          <button ref={browseBtnRef} type="button" className="gz-nav-btn" data-tip={locked ? "Sign up to browse" : undefined} onClick={onSignUp ? () => onSignUp("Browse every company in Usefolio, not only the ones in this typical day.") : openCatalog}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span>Browse</span>{locked && <LockIcon />}
          </button>
          <button ref={compareBtnRef} type="button" className="gz-nav-btn" data-tip={locked ? "Sign up to compare" : undefined} onClick={onSignUp ? () => onSignUp("Put up to three companies side by side.") : () => openCompare({})}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="10" width="4" height="10" rx="1" />
              <rect x="10" y="4" width="4" height="16" rx="1" />
              <rect x="16" y="13" width="4" height="7" rx="1" />
            </svg>
            <span>Compare</span>{locked && <LockIcon />}
          </button>
          <button type="button" className="gz-nav-btn" data-tip={locked ? "Sign up to pick your own" : undefined} onClick={edit}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="20" y2="18" />
              <circle cx="9" cy="6" r="2" fill="#fff" />
              <circle cx="15" cy="12" r="2" fill="#fff" />
              <circle cx="8" cy="18" r="2" fill="#fff" />
            </svg>
            <span>Edit<span className="gz-nav-extra"> routine</span></span>{locked && <LockIcon />}
          </button>
        </nav>

        {onSignUp ? (
          <button type="button" className="gz-signup-btn" onClick={() => onSignUp("Save your own day and unlock every feature.")}>Sign up</button>
        ) : (
        <button type="button" className="gz-you-btn" aria-label="You and your data" onClick={onAccount}>
          <span className="gz-you-avatar" aria-hidden="true">
            {initial || (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
              </svg>
            )}
          </span>
          <span className="gz-you-label">You</span>
        </button>
        )}
      </header>

      {fundamentalsStatus === "loading" && <p className="gz-notice">Loading company numbers…</p>}
      {fundamentalsStatus === "error" && <p className="gz-notice">Company numbers could not be loaded.</p>}

      <div className="gz-hello">
        <div className="gz-hello-main">
          <h1>hey {name.split(" ")[0].toLowerCase() || "there"} 👋</h1>
          <p className="gz-hello-sub">
            {locked && assumedDefaults ? "A typical day, and who's behind it." : "You already use these. Here's who's behind them."}
            <span className="gz-meta-dot" aria-hidden="true"> · </span>
            <span className="gz-meta">updated weekdays</span>
          </p>
          {(assumedDefaults || (onUntouchedPack && persona)) && (
            <div className="gz-context-strip">
              <span>
                {assumedDefaults || !persona
                  ? "Showing a typical day, not yours."
                  : <>Using the <strong>{packName(persona)}</strong> starter pack.</>}
              </span>
              <button type="button" className="gz-context-btn" onClick={edit}>Make it yours →</button>
            </div>
          )}
        </div>
        {onSignUp ? (
          <div className="gz-learned">
            <strong>You're looking around as a guest</strong>
            <p>Sign up to pick your own products, compare companies and learn what the numbers mean.</p>
          </div>
        ) : (
        <div className="gz-learned">
          <div className="gz-learned-head">
            <span className="gz-level-pill">{level.name}</span>
            <span className="gz-term-count">{termCount}/{LESSONS.length} terms</span>
          </div>
          <div className="gz-progress"><div className="gz-progress-bar" style={{ width: `${(termCount / LESSONS.length) * 100}%` }} /></div>
          <p>{level.note}</p>
        </div>
        )}
      </div>

      {showIntro && (
        <section className="intro-card" aria-label="Before you start">
          <div>
            <h2>A good product is not always a good share</h2>
            <p>You can love a biscuit and still pay too much for the company that makes it. The product tells you what the company sells. The share price tells you what people already expect from it. Usefolio helps you look at both.</p>
          </div>
          <button type="button" className="gz-link" onClick={onIntroSeen}>Makes sense</button>
        </section>
      )}

      {commodities && (
        <CommodityStrip file={commodities} city={city} active={commodityId} onOpen={(id) => { setPreviewBrand(null); setCommodityId(id); }} onCity={onCity} />
      )}

      {sections.length === 0 ? (
        <p className="gz-notice">Nothing picked yet. Tap Edit to add your routine.</p>
      ) : (
        <>
          <div className="gz-filters" role="group" aria-label="Parts of your day">
            {[{ id: "all", name: "All", count: watchlist.length }, ...sections.map((s) => ({ id: s.step.id as string, name: partName(s.step), count: s.items.length }))].map((f) => (
              <button key={f.id} type="button" aria-pressed={part === f.id} className={`gz-filter ${part === f.id ? "on" : ""}`} onClick={() => { setPart(f.id); setCommodityId(null); setPreviewBrand(null); }}>
                {f.name} <span>{f.count}</span>
              </button>
            ))}
          </div>

          <div className="gz-split">
            <div className="gz-list">
              {visible.map((s) => (
                <section key={s.step.id} aria-label={s.step.title}>
                  <h2 className="gz-part">{partName(s.step)}</h2>
                  {s.items.map((item) => {
                    const Item = wide ? ListRow : FeedCard;
                    return (
                      <Item
                        key={item.ticker}
                        guest={locked}
                        item={item}
                        data={fundamentals?.stocks[item.ticker]}
                        tag={tags[item.ticker]}
                        active={wide && !commodity && !previewBrand && item.ticker === storyTicker && s.step.id === activePart}
                        onOpen={() => openCompany(item.ticker, s.step.id)}
                      />
                    );
                  })}
                </section>
              ))}
            </div>
            {wide && <div className="gz-pane" key={commodity?.id ?? previewBrand?.id ?? storyTicker}>{storyView}</div>}
          </div>
        </>
      )}

      <p className="gz-foot">
        For learning only. Not advice, and nothing here tells you to buy or sell. Company numbers come from a free, unofficial
        source and can be late or wrong. Petrol and diesel prices are from PPAC, Government of India. Gold, silver and crude are our estimates. Check NSE or the company's filings, and talk to a SEBI-registered adviser before you invest.
      </p>

      {fullScreen && (
        <div className="gz-full" key={commodity?.id ?? previewBrand?.id ?? storyTicker} role="dialog" aria-modal="true" aria-label={commodity?.name ?? story?.company}>
          <button type="button" className="gz-back" onClick={closeStory} autoFocus>← Back</button>
          {storyView}
        </div>
      )}

      {catalogOpen && (
        <CatalogSheet
          routineTickers={routineTickers}
          onPick={openFromCatalog}
          onClose={closeCatalog}
        />
      )}

      {compareState && (
        <CompareSheet
          initialCategory={compareState.category}
          initialTicker={compareState.ticker}
          fundamentals={fundamentals}
          onClose={closeCompare}
        />
      )}

      {lesson && lessonItem && (
        <LessonSheet
          lesson={lessonFor(lesson.id)}
          item={lessonItem}
          data={fundamentals?.stocks[lesson.ticker]}
          onClose={() => setLesson(null)}
          onGotIt={() => {
            onLearned(lesson.ticker, lesson.id);
            setLesson(null);
          }}
        />
      )}
    </div>
  );
}

interface ItemProps {
  item: WatchItem;
  data?: StockFundamentals;
  tag?: MyTag;
  active: boolean;
  guest: boolean; // a typical day, so it cannot say "you use"
  onOpen: () => void;
}

function ListRow({ item, data, tag, active, onOpen }: ItemProps) {
  const name = brandShort(item.brands[0]);
  const pct = pctChange(data);
  return (
    <button type="button" className={`gz-row ${active ? "active" : ""}`} aria-pressed={active} onClick={onOpen}>
      <Avatar ticker={item.ticker} label={name} />
      <span className="gz-row-main">
        <strong>{name}{tag && <span className="my-tag">{tag}</span>}</strong>
        <small>{item.company}</small>
      </span>
      <span className="gz-row-spark"><Spark points={data?.priceHistory} /></span>
      <span className="gz-row-price">
        <strong>{fmtPrice(data?.price)}</strong>
        <small className={`gz-change ${toneOf(pct)}`}>{fmtPct(pct)}</small>
      </span>
    </button>
  );
}

function FeedCard({ item, data, tag, guest, onOpen }: ItemProps) {
  const brand = item.brands[0];
  const pct = pctChange(data);
  // Keep the feed-card heads-up for unusual numbers only, not the general bank/insurer/lender note.
  const cautions = cautionsFor(data).length;
  return (
    <button type="button" className="gz-card" onClick={onOpen}>
      <span className="gz-card-top">
        <span className="gz-chip">{guest ? item.reasons[0] : `You use ${item.reasons[0].toLowerCase()}`}</span>
        {tag && <span className="my-tag">{tag}</span>}
        <Avatar ticker={item.ticker} label={brandShort(brand)} />
      </span>
      <strong className="gz-card-title">{headline(brand)}</strong>
      <span className="gz-price-row">
        <strong>{fmtPrice(data?.price)}</strong>
        <span className={`gz-change ${toneOf(pct)}`}>{fmtPct(pct)} · 12 mo</span>
      </span>
      <Spark points={data?.priceHistory} />
      <span className="gz-stats">
        <span><b>P/E</b> {data?.peRatio?.toFixed(1) ?? "n/a"}</span>
        <span><b>Size</b> {formatCrore(data?.marketCapCrore)}</span>
        {cautions > 0 && <span className="gz-heads-up">Heads-up: read before trusting these</span>}
      </span>
      <span className="gz-more">{guest ? "See the story →" : "See the story + rivals →"}</span>
    </button>
  );
}

function exampleFor(id: LessonId, name: string, data?: StockFundamentals): string {
  if (id === "pe") {
    return data?.peRatio != null
      ? `${name}: P/E ${data.peRatio.toFixed(1)}. That's about ₹${data.peRatio.toFixed(0)} paid for every ₹1 of yearly profit.`
      : `${name} has no P/E right now, usually because it made a loss.`;
  }
  if (id === "pb") {
    return data?.priceToBook != null
      ? `${name}: ${data.priceToBook.toFixed(1)}. That's about ₹${data.priceToBook.toFixed(1)} paid for every ₹1 of book value.`
      : `We don't have this number for ${name}.`;
  }
  if (id === "ps") {
    return data?.priceToSales != null
      ? `${name}: ${data.priceToSales.toFixed(1)}. That's about ₹${data.priceToSales.toFixed(1)} paid for every ₹1 of yearly sales.`
      : `We don't have this number for ${name}.`;
  }
  if (id === "debt") {
    const de = data?.debtToEquity;
    if (de == null) return `We don't have this number for ${name}.`;
    return de < 0
      ? `${name} owes more than it owns, so this ratio doesn't tell you much here.`
      : `${name}: ${de.toFixed(2)}. It owes about ₹${de.toFixed(2)} for every ₹1 its owners put in.`;
  }
  if (id === "revenue") {
    const years = Object.entries(data?.revenueCrore ?? {}).sort(([a], [b]) => a.localeCompare(b));
    const bankNote = data && isFinancial(data.ticker) ? " For a bank, insurer or lender, revenue is mostly interest, fees or insurance premiums, not product sales." : "";
    return years.length ? `${name}: ${years.map(([y, v]) => `${y}: ${formatCrore(v)}`).join(", ")}.${bankNote}` : `We don't have revenue history for ${name}.`;
  }
  if (id === "roe") {
    const roe = data?.returnOnEquity;
    if (roe == null) return `We don't have return on equity for ${name}.`;
    if (data?.debtToEquity != null && data.debtToEquity < 0) {
      return `${name} owes more than it owns, so return on equity can be misleading here.`;
    }
    const period = " This covers the last 12 months, so it may not match the last full year's profit.";
    if (roe < 0) {
      return `${name}: ${formatPercent(roe)}. That's a loss of about ₹${Math.abs(roe * 100).toFixed(0)} for every ₹100 of owners' money.${period}`;
    }
    return `${name}: ${formatPercent(roe)}. That's about ₹${(roe * 100).toFixed(0)} of yearly profit for every ₹100 of owners' money.${period}`;
  }
  const years = Object.entries(data?.netIncomeCrore ?? {}).sort(([a], [b]) => a.localeCompare(b));
  return years.length ? `${name}: ${years.map(([y, v]) => `${y}: ${formatCrore(v)}`).join(", ")}.` : `We don't have profit history for ${name}.`;
}

function LessonSheet({ lesson, item, data, onClose, onGotIt }: {
  lesson: Lesson;
  item: WatchItem;
  data?: StockFundamentals;
  onClose: () => void;
  onGotIt: () => void;
}) {
  return (
    <div className="gz-sheet-backdrop" onClick={onClose}>
      <div className="gz-sheet" role="dialog" aria-modal="true" aria-label={lesson.title} onClick={(e) => e.stopPropagation()}>
        <span className="gz-chip">{lesson.hook}</span>
        <h3>{lesson.title}</h3>
        <p>{lesson.body}</p>
        <div className="gz-example">
          <strong>In your day</strong>
          <p>{exampleFor(lesson.id, item.company, data)}</p>
        </div>
        <div className="gz-sheet-actions">
          <button type="button" className="gz-btn ghost" onClick={onClose}>Not now</button>
          <button type="button" className="gz-btn" onClick={onGotIt} autoFocus>Got it</button>
        </div>
      </div>
    </div>
  );
}
