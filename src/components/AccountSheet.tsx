import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { BRANDS } from "../data/brands";
import { CHECKLIST_QUESTIONS, knownChecks } from "../data/checklist";
import { placeFor, type City } from "../data/cities";
import { COMPETITOR_LISTINGS } from "../data/competitors";
import { LESSONS, LEVELS, STAND_IN_LESSONS } from "../data/lessons";
import { packName } from "../data/personas";
import { clearDevice, joinPicks, MY_TAGS, NAME_MAX, type MyTag, type Picks, type Profile } from "../lib/account";
import { accountsOpen, cleanEmail, deleteAccount, sendCode, setProductEmails, signIn, signOut, type SavedAccount } from "../lib/cloud";
import { buildWatchlist } from "../lib/watchlist";
import CityPicker from "./CityPicker";

interface Props {
  name: string;
  profile: Profile | null;
  picks: Picks | null;
  email: string | null; // signed in with this address
  productEmails: boolean | null; // null until it has been read from the account
  onName: (name: string) => void;
  onCity: (city: City) => void;
  onEdit: () => void;
  onOpenCompany?: (ticker: string) => void;
  onSignedIn: (saved: SavedAccount) => void;
  onSignedOut: () => void;
  onProductEmails: (on: boolean) => void;
  onClose: () => void;
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

const BRAND_BY_TICKER = new Map<string, (typeof BRANDS)[number]>();
for (const b of BRANDS) {
  if (!BRAND_BY_TICKER.has(b.ticker)) BRAND_BY_TICKER.set(b.ticker, b);
}
const RIVAL_BY_TICKER = new Map<string, string>();
for (const l of Object.values(COMPETITOR_LISTINGS)) {
  if (!RIVAL_BY_TICKER.has(l.ticker)) RIVAL_BY_TICKER.set(l.ticker, l.company);
}
const CHECK_LABEL = new Map<string, string>(CHECKLIST_QUESTIONS.map((q) => [q.id, q.label]));

function companyLabel(ticker: string): { name: string; clickable: boolean } {
  const brand = BRAND_BY_TICKER.get(ticker);
  if (brand) return { name: brand.company, clickable: true }; // the share, not one of its products
  return { name: RIVAL_BY_TICKER.get(ticker) ?? ticker, clickable: false };
}

function PersonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </svg>
  );
}

// "You": your name, routine setup, learning progress, saved tags/notes/checks, and data/account controls.
export default function AccountSheet(props: Props) {
  const { name, profile, email, onName, onCity, onEdit, onOpenCompany, onClose } = props;
  const closeRef = useRef<HTMLButtonElement>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(name);

  useEffect(() => {
    setDraftName(name);
  }, [name]);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [onClose]);

  const initial = name.trim().charAt(0).toUpperCase();
  const hasProfile = Boolean(profile?.completedAt);

  function saveDraftName(e: FormEvent) {
    e.preventDefault();
    onName(draftName);
    setEditingName(false);
  }

  return (
    <div className="gz-sheet-backdrop" onClick={onClose}>
      <div className="gz-sheet account-sheet" role="dialog" aria-modal="true" aria-label="You" onClick={(e) => e.stopPropagation()}>
        <div className="account-head">
          <div className="profile-identity">
            <span className="profile-avatar" aria-hidden="true">{initial || <PersonIcon />}</span>
            <div className="profile-identity-text">
              <h3>{name.trim() || "You"}</h3>
              <p className="muted small">{email ? `Signed in as ${email}` : accountsOpen ? "Not signed in" : "Saved only in this browser"}</p>
            </div>
          </div>
          <button ref={closeRef} type="button" className="gz-link" onClick={onClose}>Close</button>
        </div>

        <section className="profile-section" aria-label="Your name">
          {editingName ? (
            <form className="profile-name-form" onSubmit={saveDraftName}>
              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={NAME_MAX}
                placeholder="Your first name"
                aria-label="First name"
                autoComplete="given-name"
                autoFocus
              />
              <button type="submit" className="gz-btn">Save</button>
              <button type="button" className="gz-btn ghost" onClick={() => { setDraftName(name); setEditingName(false); }}>Cancel</button>
            </form>
          ) : (
            <div className="profile-row-between">
              <div>
                <span className="profile-label">First name</span>
                <p className="profile-value">{name.trim() || <span className="muted">Not added yet</span>}</p>
              </div>
              <button type="button" className="gz-link" onClick={() => { setDraftName(name); setEditingName(true); }}>
                {name.trim() ? "Edit" : "Add name"}
              </button>
            </div>
          )}
        </section>

        {hasProfile && profile && (
          <>
            <SetupSection profile={profile} onCity={onCity} onEdit={() => { onClose(); onEdit(); }} />
            <LearningSection learned={profile.learned} />
            <SavedCompaniesSection
              tags={profile.tags}
              notes={profile.notes}
              checks={profile.checks}
              onOpenCompany={onOpenCompany ? (ticker) => { onClose(); onOpenCompany(ticker); } : undefined}
            />
          </>
        )}

        <section className="profile-section profile-data-section" aria-label="Your data">
          <h4 className="profile-section-title">Your data</h4>
          {email ? <SignedIn {...props} email={email} /> : <Guest {...props} />}
          <ClearDevice />
          <p className="fine-print">
            <a href="./privacy.html">Privacy: what is kept, where and why</a>
          </p>
        </section>
      </div>
    </div>
  );
}

function SetupSection({ profile, onCity, onEdit }: { profile: Profile; onCity: (city: City) => void; onEdit: () => void }) {
  const watchlist = useMemo(() => buildWatchlist(profile.selections), [profile.selections]);
  const place = placeFor(profile.city);
  const productCount = profile.selections.length;
  const companyCount = watchlist.length;

  const routineText = productCount === 0
    ? "No products picked yet"
    : `${productCount} ${productCount === 1 ? "product" : "products"} · ${companyCount} ${companyCount === 1 ? "company" : "companies"}`;

  const cityNote = place.kind === "metro"
    ? `Official daily petrol and diesel prices for ${place.label}.`
    : place.kind === "state"
      ? `Petrol and diesel prices estimated from the state tax in ${place.state}.`
      : profile.city
        ? "We have no fuel prices for your state yet, so you see Delhi's."
        : "No city picked yet, so you see Delhi's fuel prices.";

  return (
    <section className="profile-section" aria-label="Your setup">
      <div className="profile-section-head">
        <h4 className="profile-section-title">Your setup</h4>
        <button type="button" className="gz-link" onClick={onEdit}>Edit routine</button>
      </div>
      <dl className="profile-facts">
        <div>
          <dt>About you</dt>
          <dd>{profile.persona ? packName(profile.persona) : <span className="muted">Not set</span>}</dd>
        </div>
        <div>
          <dt>Your routine</dt>
          <dd>
            {routineText}
            {profile.assumedDefaults && <span className="profile-subnote">Typical day assumed</span>}
          </dd>
        </div>
        <div className="profile-city-row">
          <dt>Your city</dt>
          <dd>
            <CityPicker value={profile.city} onPick={onCity} label="Your city for petrol and diesel prices" />
            <span className="profile-subnote">{cityNote}</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}

function LearningSection({ learned }: { learned?: Record<string, string[]> }) {
  const allDecoded = useMemo(() => new Set(Object.values(learned ?? {}).flat()), [learned]);
  const coreDecoded = LESSONS.filter((l) => allDecoded.has(l.id));
  const standInDecoded = STAND_IN_LESSONS.filter((l) => allDecoded.has(l.id));
  const level = [...LEVELS].reverse().find((l) => coreDecoded.length >= l.at) ?? LEVELS[0];

  return (
    <section className="profile-section" aria-label="Learning progress">
      <div className="profile-section-head">
        <h4 className="profile-section-title">Learning progress</h4>
        <span className="gz-term-count">{coreDecoded.length}/{LESSONS.length} terms</span>
      </div>
      <div className="profile-level-row">
        <span className="gz-level-pill">{level.name}</span>
        <span className="muted small">{level.note}</span>
      </div>
      <div className="gz-progress" aria-hidden="true">
        <div className="gz-progress-bar" style={{ width: `${(coreDecoded.length / LESSONS.length) * 100}%` }} />
      </div>
      <ul className="profile-lessons">
        {LESSONS.map((l) => {
          const done = allDecoded.has(l.id);
          return (
            <li key={l.id} className={done ? "done" : ""}>
              <span className="profile-lesson-mark" aria-hidden="true">{done ? "✓" : "○"}</span>
              <span>{l.title}</span>
              <span className="sr-only">{done ? "decoded" : "not decoded yet"}</span>
            </li>
          );
        })}
      </ul>
      {standInDecoded.length > 0 && (
        <p className="muted small">Also decoded: {standInDecoded.map((l) => l.title).join(", ")}.</p>
      )}
    </section>
  );
}

function SavedCompaniesSection({
  tags,
  notes,
  checks,
  onOpenCompany,
}: {
  tags?: Record<string, MyTag>;
  notes?: Record<string, string>;
  checks?: Record<string, string[]>;
  onOpenCompany?: (ticker: string) => void;
}) {
  const tagGroups = useMemo(
    () =>
      MY_TAGS.map((tag) => ({
        tag,
        tickers: Object.entries(tags ?? {})
          .filter(([, value]) => value === tag)
          .map(([ticker]) => ticker),
      })).filter((g) => g.tickers.length > 0),
    [tags],
  );

  const noteEntries = useMemo(
    () => Object.entries(notes ?? {}).filter(([, text]) => text.trim().length > 0),
    [notes],
  );

  // Respects checklist.ts: lists only the items the user ticked, with no score or total.
  const checkEntries = useMemo(
    () =>
      Object.entries(checks ?? {})
        .map(([ticker, ids]) => ({
          ticker,
          labels: knownChecks(ids).map((id) => CHECK_LABEL.get(id) ?? id),
        }))
        .filter((e) => e.labels.length > 0),
    [checks],
  );

  const empty = tagGroups.length === 0 && noteEntries.length === 0 && checkEntries.length === 0;

  return (
    <section className="profile-section" aria-label="Saved on companies">
      <h4 className="profile-section-title">Saved on companies</h4>
      {empty ? (
        <p className="muted small">
          No tags, notes or checks yet. Open any company to add your own label, a private note, or tick what you looked at.
        </p>
      ) : (
        <div className="profile-saved-groups">
          {tagGroups.length > 0 && (
            <div className="profile-subgroup">
              <span className="profile-label">Your tags</span>
              <div className="profile-tag-groups">
                {tagGroups.map((g) => (
                  <div key={g.tag} className="profile-tag-group">
                    <span className="profile-tag-name">{g.tag}</span>
                    <div className="profile-chip-row">
                      {g.tickers.map((ticker) => {
                        const info = companyLabel(ticker);
                        if (info.clickable && onOpenCompany) {
                          return (
                            <button
                              key={ticker}
                              type="button"
                              className="profile-company-chip"
                              title={`${info.name} (${ticker})`}
                              onClick={() => onOpenCompany(ticker)}
                            >
                              {info.name}
                            </button>
                          );
                        }
                        return (
                          <span key={ticker} className="profile-company-chip static" title={ticker}>
                            {info.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {noteEntries.length > 0 && (
            <div className="profile-subgroup">
              <span className="profile-label">Your notes</span>
              <ul className="profile-item-list">
                {noteEntries.map(([ticker, text]) => {
                  const info = companyLabel(ticker);
                  const content = (
                    <>
                      <strong>{info.name}</strong>
                      <span className="profile-note-snippet">{text.trim()}</span>
                    </>
                  );
                  return (
                    <li key={ticker}>
                      {info.clickable && onOpenCompany ? (
                        <button type="button" className="profile-item-btn" onClick={() => onOpenCompany(ticker)}>
                          {content}
                        </button>
                      ) : (
                        <div className="profile-item-btn static">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {checkEntries.length > 0 && (
            <div className="profile-subgroup">
              <span className="profile-label">Things you checked</span>
              <ul className="profile-item-list">
                {checkEntries.map(({ ticker, labels }) => {
                  const info = companyLabel(ticker);
                  const content = (
                    <>
                      <strong>{info.name}</strong>
                      <span className="muted small">{labels.join(", ")}</span>
                    </>
                  );
                  return (
                    <li key={ticker}>
                      {info.clickable && onOpenCompany ? (
                        <button type="button" className="profile-item-btn" onClick={() => onOpenCompany(ticker)}>
                          {content}
                        </button>
                      ) : (
                        <div className="profile-item-btn static">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
      <p className="fine-print">Tags, notes, checks, city and "about you" stay only in this browser.</p>
    </section>
  );
}

function Guest({ name, picks, onSignedIn }: Props) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState(name);
  const [adult, setAdult] = useState(false);
  const [updates, setUpdates] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(work: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  const sendIt = () => run(async () => {
    await sendCode(email);
    setCode("");
    setStep("code");
  });

  function submitEmail(e: FormEvent) {
    e.preventDefault();
    if (adult) void sendIt();
  }

  function submitCode(e: FormEvent) {
    e.preventDefault();
    void run(async () => onSignedIn(await signIn(email, code, { name: firstName.trim(), picks, productEmails: updates }, joinPicks)));
  }

  if (!accountsOpen) {
    return (
      <p className="small">
        Usefolio has no login yet. Your name, picks, tags and notes are saved only in this browser. Clearing your browser
        data removes them, and they do not show up on your other devices.
      </p>
    );
  }

  if (step === "code") {
    return (
      <form className="form" onSubmit={submitCode}>
        <p>We sent a code to <strong>{cleanEmail(email)}</strong>. It can take a minute. Check spam too.</p>
        <label className="field">
          <span>Code from the email</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={12} required autoFocus />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy || !code.trim()}>{busy ? "Checking…" : "Save my picks"}</button>
        <div className="account-row">
          <button type="button" className="gz-link" disabled={busy} onClick={() => { setError(null); setStep("email"); }}>Change email</button>
          <button type="button" className="gz-link" disabled={busy} onClick={sendIt}>Send a new code</button>
        </div>
      </form>
    );
  }

  return (
    <form className="form" onSubmit={submitEmail}>
      <p>You are not signed in, and you don't have to be. To see your picks on any device, save them with your email. Been here before? Use the same email.</p>
      <label className="field">
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
      </label>
      <label className="field">
        <span>First name <em className="optional">· optional</em></span>
        <input value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={NAME_MAX} autoComplete="given-name" />
      </label>
      <label className="tick-row">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
        <span>I am 18 or older, and I agree to my email, name and picks being saved as the <a href="./privacy.html" target="_blank" rel="noreferrer">privacy page</a> says.</span>
      </label>
      <label className="tick-row">
        <input type="checkbox" checked={updates} onChange={(e) => setUpdates(e.target.checked)} />
        <span>Email me when Usefolio adds something new. <em className="optional">Optional</em></span>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={busy || !adult}>{busy ? "Sending…" : "Email me a code"}</button>
      <p className="fine-print">No password. Your tags, notes and city stay on this device. Under 18? Keep using Usefolio without signing in.</p>
    </form>
  );
}

function SignedIn({ email, productEmails, onSignedOut, onProductEmails }: Props & { email: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sure, setSure] = useState(false);

  async function run(work: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form">
      <p>Signed in as <strong>{email}</strong>. Your picks and first name are saved to your account. Tags, notes and city stay on this device.</p>
      {productEmails != null && (
        <label className="tick-row">
          <input
            type="checkbox"
            checked={productEmails}
            disabled={busy}
            onChange={(e) => {
              const on = e.target.checked;
              void run(async () => {
                await setProductEmails(on);
                onProductEmails(on);
              });
            }}
          />
          <span>Email me when Usefolio adds something new.</span>
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {sure ? (
        <div className="account-confirm">
          <p>Delete your account? Your email, name and saved picks are removed from our server and cannot be brought back. What is on this device stays.</p>
          <div className="account-row">
            <button type="button" className="ghost" onClick={() => setSure(false)}>Keep it</button>
            <button type="button" className="danger" disabled={busy} onClick={() => run(async () => { await deleteAccount(); onSignedOut(); })}>Yes, delete my account</button>
          </div>
        </div>
      ) : (
        <div className="account-row">
          <button type="button" className="ghost" disabled={busy} onClick={() => run(async () => { await signOut(); onSignedOut(); })}>Sign out</button>
          <button type="button" className="gz-link danger-link" onClick={() => setSure(true)}>Delete my account</button>
        </div>
      )}
    </div>
  );
}

function ClearDevice() {
  const [sure, setSure] = useState(false);
  if (!sure) {
    return <button type="button" className="gz-link danger-link account-clear" onClick={() => setSure(true)}>Clear everything on this device</button>;
  }
  return (
    <div className="account-confirm">
      <p>This removes your picks, tags, notes and learning progress from this browser. It does not delete an email account.</p>
      <div className="account-row">
        <button type="button" className="ghost" onClick={() => setSure(false)}>Keep them</button>
        <button type="button" className="danger" onClick={() => { clearDevice(); location.reload(); }}>Yes, clear this device</button>
      </div>
    </div>
  );
}
