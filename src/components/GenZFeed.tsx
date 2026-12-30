import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { MyTag } from "../lib/account";
import { addedBrands, buildWatchlist, isAdded, type WatchItem } from "../lib/watchlist";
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
import WholePictureSheet from "./WholePictureSheet";
import { CompareIcon, PictureIcon, RoutineIcon, ThemeButton } from "./Icons";
import SearchBar from "./SearchBar";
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
  noteDates?: Record<string, string>; // ticker -> YYYY-MM-DD when the note was saved (local only)
  checks: Record<string, string[]>; // ticker -> checklist ids ticked
  showIntro: boolean;
  onIntroSeen: () => void;
  onTag: (ticker: string, tag: MyTag | null) => void;
  onToggleCompany: (brand: Brand) => void; // add a company from search, or take it out again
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
  const { name, selections, assumedDefaults, fundamentals, fundamentalsStatus, commodities, persona, city, onCity, tags, learned, notes, noteDates, checks, showIntro, onIntroSeen, onTag, onToggleCompany, onLearned, onNote, onToggleCheck, onSignUp, onEdit, onAccount, companyToOpen, onCompanyOpened } = props;
  const wide = useIsWide();
  const locked = onSignUp != null;
  const edit = onSignUp ? () => onSignUp("Pick the products you really use, and see the companies behind your own day.") : onEdit;
  const [part, setPart] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [commodityId, setCommodityId] = useState<CommodityId | null>(null); // open instead of a company
  const [catalogQuery, setCatalogQuery] = useState<string | null>(null); // the full list is open, starting with this search
  const catalogOpen = catalogQuery != null;
  const [compareState, setCompareState] = useState<{ category?: CategoryId; ticker?: string } | null>(null);
  const [pictureOpen, setPictureOpen] = useState(false);
  const compareBtnRef = useRef<HTMLButtonElement>(null);
  const pictureBtnRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [previewBrand, setPreviewBrand] = useState<Brand | null>(null);
  const [lesson, setLesson] = useState<{ id: LessonId; ticker: string } | null>(null);

  const watchlist = useMemo(() => buildWatchlist(selections), [selections]);
  const routineTickers = useMemo(() => new Set(watchlist.map((w) => w.ticker)), [watchlist]);
  const added = useMemo(() => new Set(addedBrands(selections).map((b) => b.ticker)), [selections]);
  // Companies added from search, then one section per part of the day that has picks.
  // Each company shows the choice made in that part.
  const sections = useMemo(
    () =>
      [
        { id: "added", name: "Added by you", picks: selections.filter(isAdded) },
        ...ROUTINE_STEPS.map((step) => ({ id: step.id as string, name: partName(step), picks: selections.filter((id) => step.options.some((o) => o.id === id)) })),
      ]
        .map((s) => ({ ...s, items: buildWatchlist(s.picks) }))
        .filter((s) => s.items.length > 0),
    [selections],
  );
  const shownPart = sections.some((s) => s.id === part) ? part : "all"; // the last company in a part can be taken out
  const visible = shownPart === "all" ? sections : sections.filter((s) => s.id === shownPart);

  // Wide screens always show a story, so fall back to the first company in view.
  const inPart = (ticker: string | null) => visible.some((s) => s.items.some((i) => i.ticker === ticker));
  const inView = inPart(selected);
  const storyTicker = wide ? (inView ? selected : visible[0]?.items[0].ticker ?? null) : selected;
  const commodity = commodities && COMMODITIES.find((c) => c.id === commodityId) || null;
  const previewItem: WatchItem | null = previewBrand
    ? { ticker: previewBrand.ticker, company: previewBrand.company, brands: [previewBrand], reasons: [], stepIds: [] }
    : null;
  const story = commodity ? null : watchlist.find((w) => w.ticker === (previewBrand?.ticker ?? storyTicker)) ?? previewItem;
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
  function openCatalog(query: string) {
    restoreFocusRef.current = document.querySelector<HTMLElement>(".gz-search input");
    setCatalogQuery(query);
  }
  function closeCatalog() {
    setCatalogQuery(null);
    // Return focus to the search bar so keyboard users keep their place.
    const target = restoreFocusRef.current;
    requestAnimationFrame(() => target?.isConnected && target.focus());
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
  function closePicture() {
    setPictureOpen(false);
    requestAnimationFrame(() => pictureBtnRef.current?.focus());
  }
  function openFromCatalog(brand: Brand) {
    setCatalogQuery(null);
    if (routineTickers.has(brand.ticker)) {
      openCompany(brand.ticker);
      return;
    }
    setCommodityId(null);
    setSelected(null);
    setSelectedPart(null);
    setPreviewBrand(brand);
  }
  // Add or remove from the company's own page, and keep that page open.
  function toggleFromStory(brand: Brand) {
    onToggleCompany(brand);
    if (added.has(brand.ticker)) {
      setSelected(null);
      setPreviewBrand(brand);
    } else {
      openCompany(brand.ticker, "added");
    }
  }
  const mine = { inDay: routineTickers, added, onToggle: onToggleCompany };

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
      else if (pictureOpen) closePicture();
      else if (compareState) closeCompare();
      else if (catalogOpen) closeCatalog();
      else if (fullScreen) closeStory();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lesson, pictureOpen, compareState, catalogOpen, fullScreen]);

  // Stop the feed scrolling behind the full-screen story or sheets.
  useEffect(() => {
    document.body.style.overflow = fullScreen || catalogOpen || compareState || pictureOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [fullScreen, catalogOpen, compareState, pictureOpen]);

  const onUntouchedPack = persona != null && [...packFor(persona)].sort().join() === selections.filter((id) => !isAdded(id)).sort().join();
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
      added={added.has(story.ticker)}
      onToggleCompany={locked ? undefined : () => toggleFromStory(story.brands[0])}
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
  const activePart = selectedPart && visible.some((s) => s.id === selectedPart && s.items.some((i) => i.ticker === storyTicker))
    ? selectedPart
    : visible.find((s) => s.items.some((i) => i.ticker === storyTicker))?.id ?? null;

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

        <div className="gz-top-actions">
        <ThemeButton />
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
        </div>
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

      <div className="gz-tools">
        <SearchBar
          mine={mine}
          onPick={openFromCatalog}
          onBrowse={openCatalog}
          onLocked={onSignUp ? () => onSignUp("Search every company in Usefolio, not only the ones in this typical day.") : undefined}
        />
        <button ref={compareBtnRef} type="button" className="gz-tool" data-tip={locked ? "Sign up to compare" : undefined} onClick={onSignUp ? () => onSignUp("Put up to three companies side by side.") : () => openCompare({})}>
          <span className="gz-tool-icon compare"><CompareIcon /></span>Compare{locked && <LockIcon />}
        </button>
        <button ref={pictureBtnRef} type="button" className="gz-tool" onClick={() => setPictureOpen(true)}>
          <span className="gz-tool-icon picture"><PictureIcon /></span>Big picture
        </button>
        <button type="button" className="gz-tool" data-tip={locked ? "Sign up to pick your own" : undefined} onClick={edit}>
          <span className="gz-tool-icon routine"><RoutineIcon /></span>Edit routine{locked && <LockIcon />}
        </button>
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
        <p className="gz-notice">Nothing picked yet. Search for a company to add, or tap Edit routine.</p>
      ) : (
        <>
          <div className="gz-day-head">
            <h2>{assumedDefaults ? "A typical day" : "Your routine"}</h2>
            {assumedDefaults
              ? <span className="gz-pack-tag">An example, not your picks</span>
              : onUntouchedPack && persona && <span className="gz-pack-tag">{packName(persona)} pack</span>}
          </div>
          <div className="gz-filters" role="group" aria-label="Parts of your day">
            {[{ id: "all", name: "All", count: watchlist.length }, ...sections.map((s) => ({ id: s.id, name: s.name, count: s.items.length }))].map((f) => (
              <button key={f.id} type="button" aria-pressed={shownPart === f.id} className={`gz-filter ${shownPart === f.id ? "on" : ""}`} onClick={() => { setPart(f.id); setCommodityId(null); setPreviewBrand(null); }}>
                {f.name} <span>{f.count}</span>
              </button>
            ))}
          </div>

          <div className="gz-split">
            <div className="gz-list">
              {visible.map((s) => (
                <section key={s.id} aria-label={s.name}>
                  <h2 className="gz-part">{s.name}</h2>
                  {s.items.map((item) => {
                    const Item = wide ? ListRow : FeedCard;
                    return (
                      <Item
                        key={item.ticker}
                        guest={locked}
                        item={item}
                        data={fundamentals?.stocks[item.ticker]}
                        tag={tags[item.ticker]}
                        active={wide && !commodity && !previewBrand && item.ticker === storyTicker && s.id === activePart}
                        onOpen={() => openCompany(item.ticker, s.id)}
                      />
                    );
                  })}
                </section>
              ))}
            </div>
            {wide && <div className="gz-pane" key={commodity?.id ?? story?.ticker}>{storyView}</div>}
          </div>
        </>
      )}

      <p className="gz-foot">
        For learning only. Not advice, and nothing here tells you to buy or sell. Company numbers come from a free, unofficial
        source and can be late or wrong. Petrol and diesel prices are from PPAC, Government of India. Gold, silver and crude are our estimates. Check NSE or the company's filings, and talk to a SEBI-registered adviser before you invest.
      </p>

      {fullScreen && (
        <div className="gz-full" key={commodity?.id ?? story?.ticker} role="dialog" aria-modal="true" aria-label={commodity?.name ?? story?.company}>
          <button type="button" className="gz-back" onClick={closeStory} autoFocus>← Back</button>
          {storyView}
        </div>
      )}

      {catalogQuery != null && (
        <CatalogSheet
          initialQuery={catalogQuery}
          mine={mine}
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

      {pictureOpen && (
        <WholePictureSheet
          watchlist={watchlist}
          assumedDefaults={assumedDefaults}
          notes={notes}
          noteDates={noteDates}
          onOpenCompany={(ticker) => {
            const brand = BRANDS.find((b) => b.ticker === ticker);
            if (brand) openFromCatalog(brand);
          }}
          onClose={closePicture}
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
        <span className="gz-chip">{item.reasons.length === 0 ? "Added by you" : guest ? item.reasons[0] : `You use ${item.reasons[0].toLowerCase()}`}</span>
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
