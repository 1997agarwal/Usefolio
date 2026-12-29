import { useEffect, useMemo, useState } from "react";
import { ROUTINE_STEPS } from "../data/routines";
import { POPULAR_CITIES, type City } from "../data/cities";
import { packFor, packName, WORK_OPTIONS, type Persona } from "../data/personas";
import { addedBrands, addedPick, buildWatchlist, isAdded } from "../lib/watchlist";
import CityPicker from "./CityPicker";
import { Avatar, brandShort } from "./StockBits";
import BrandMark from "./BrandMark";
import { ThemeButton } from "./Icons";
import { NAME_MAX } from "../lib/account";

interface Props {
  initialName: string;
  signedIn: boolean;
  initialSelections: string[];
  initialPersona?: Persona;
  initialCity?: City;
  isEditing: boolean;
  onFinish: (selections: string[], persona?: Persona, city?: City, name?: string) => void;
  onCancel?: () => void;
}

type Stage = "welcome" | "persona" | "pack" | "steps";

// Someone who just signed up starts at "who are you". The welcome screen is for builds without accounts.
// Welcome -> who are you -> starter pack -> done, or fine-tune in the routine steps.
// Within "steps", screens 1..N are the routine steps and N+1 is the review.
export default function Onboarding({ initialName, signedIn, initialSelections, initialPersona, initialCity, isEditing, onFinish, onCancel }: Props) {
  const steps = ROUTINE_STEPS;
  const reviewIndex = steps.length + 1;
  const [stage, setStage] = useState<Stage>(isEditing ? "steps" : signedIn ? "persona" : "welcome");
  const [screen, setScreen] = useState(1);
  const [persona, setPersona] = useState<Partial<Persona>>(initialPersona ?? {});
  const [name, setName] = useState(initialName);
  const [city, setCity] = useState<City | undefined>(initialCity);
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSelections));
  const [picksBeforePack, setPicksBeforePack] = useState(selected); // to go back to after looking at a starter pack

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage, screen]);

  // Signing in part-way can bring a saved name with it.
  useEffect(() => {
    if (initialName) setName(initialName);
  }, [initialName]);

  const current = stage === "steps" && screen <= steps.length ? steps[screen - 1] : null;
  // A persona only counts once the user has said what they do.
  const fullPersona = persona.work ? (persona as Persona) : undefined;
  const chosenInStep = (stepIdx: number) =>
    steps[stepIdx].options.filter((o) => selected.has(o.id)).length;

  const totalChosen = selected.size;
  const progress = Math.round((screen / reviewIndex) * 100);

  function toggle(optionId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(optionId)) next.delete(optionId);
      else next.add(optionId);
      return next;
    });
  }

  function finish() {
    onFinish([...selected], fullPersona, city, name);
  }

  function openPack() {
    if (!fullPersona) return;
    setSelected(new Set([...packFor(fullPersona), ...[...selected].filter(isAdded)])); // companies they added stay
    setStage("pack");
  }

  function pickMyself() {
    setPersona(initialPersona ?? {}); // nothing was applied, so keep what was saved
    setSelected(isEditing ? picksBeforePack : new Set()); // undo a previewed starter pack
    setScreen(1);
    setStage("steps");
  }

  const packCompanies = useMemo(() => buildWatchlist([...selected]), [selected]);

  const addedOnes = addedBrands(initialSelections); // from search, not one of the routine questions

  // Used by the review screen to show what each step contributed.
  const reviewGroups = useMemo(
    () =>
      steps.map((step, i) => ({
        step,
        screen: i + 1,
        picks: step.options.filter((o) => selected.has(o.id)),
      })),
    [selected, steps],
  );

  return (
    <div className="onboard-shell">
      <div className="onboard-top">
        <BrandMark size="md" />
        <div className="gz-top-actions">
          {onCancel && (
            <button className="link" type="button" onClick={onCancel}>
              Back to home
            </button>
          )}
          <ThemeButton />
        </div>
      </div>

      {stage === "steps" && (
        <div className="progress" aria-label={`Step ${screen} of ${reviewIndex}`}>
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
      )}

      {stage === "welcome" && (
        <section className="onboard-card">
          <p className="eyebrow">Know who's behind what you use</p>
          <h1>Let's find the companies you already use.</h1>
          <p className="lede">
            Tell us a bit about your life and we'll fill in a typical day for you. Then see the listed companies
            behind what you use, with their numbers in plain words.
          </p>
          <ul className="bullets">
            <li>Start with a ready-made pack, or pick everything yourself</li>
            <li>No sign-up, money or bank details needed</li>
            <li>You can change your answers any time</li>
          </ul>
          <div className="actions">
            <span />
            <button className="primary" type="button" onClick={() => setStage("persona")}>
              Start
            </button>
          </div>
        </section>
      )}

      {stage === "persona" && (
        <section className="onboard-card">
          <p className="eyebrow">About you</p>
          <h1>So, who are you?</h1>
          <label className="field name-field">
            <span>What should we call you? <em className="optional">· optional</em></span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Asha" maxLength={NAME_MAX} autoComplete="given-name" />
          </label>
          <Choice
            label="What do you do?"
            options={WORK_OPTIONS.map((w) => ({ value: w.id, label: `${w.emoji} ${w.label}` }))}
            value={persona.work}
            onPick={(work) => setPersona((p) => ({ ...p, work }))}
          />
          <Choice
            label="Single or married?"
            optional
            options={[{ value: "single" as const, label: "Single" }, { value: "married" as const, label: "Married" }]}
            value={persona.home}
            onPick={(home) => setPersona((p) => ({ ...p, home: p.home === home ? undefined : home }))}
          />
          <Choice
            label="Any kids?"
            optional
            options={[{ value: true, label: "Yes" }, { value: false, label: "No" }]}
            value={persona.kids}
            onPick={(kids) => setPersona((p) => ({ ...p, kids: p.kids === kids ? undefined : kids }))}
          />
          <Choice
            label="Where do you live?"
            optional
            options={POPULAR_CITIES}
            value={city}
            onPick={(c) => setCity(city === c ? undefined : c)}
          />
          <label className="city-more">
            Or find yours: <CityPicker value={city} onPick={setCity} label="All states and cities" />
          </label>
          <p className="persona-note">
            <strong>Why we ask:</strong> to guess the products in your day, so your list starts close to real life.
            Your city is only used to show petrol and diesel prices.
            These answers stay in this browser. We don't use them to judge which shares suit you, and this isn't investment advice.
          </p>
          <div className="actions">
            <button type="button" className="ghost" onClick={pickMyself}>
              {isEditing ? "Keep my current picks" : "Skip, I'll pick myself"}
            </button>
            <button type="button" className="primary" disabled={!fullPersona} onClick={openPack}>
              See my starter pack
            </button>
          </div>
        </section>
      )}

      {stage === "pack" && fullPersona && (
        <section className="onboard-card">
          <p className="eyebrow">Your starter pack</p>
          <h1>{packName(fullPersona)}</h1>
          <p className="lede">Our guess at your day. Tap anything you don't use to drop it.</p>
          {steps.map((step) => {
            const inPack = step.options.filter((o) => selected.has(o.id) || packFor(fullPersona).includes(o.id));
            if (inPack.length === 0) return null;
            return (
              <div key={step.id} className="pack-part">
                <h2>{step.title.replace("Your ", "").replace(" routine", "")}</h2>
                <div className="options">
                  {inPack.map((o) => (
                    <OptionButton key={o.id} label={o.label} on={selected.has(o.id)} onToggle={() => toggle(o.id)} />
                  ))}
                </div>
              </div>
            );
          })}
          <div className="pack-companies" aria-live="polite">
            <strong>{packCompanies.length} listed {packCompanies.length === 1 ? "company" : "companies"} behind this</strong>
            <ul>
              {packCompanies.map((c) => (
                <li key={c.ticker}><Avatar ticker={c.ticker} label={brandShort(c.brands[0])} />{brandShort(c.brands[0])}</li>
              ))}
            </ul>
          </div>
          {isEditing && <p className="muted small">Using this pack replaces your current picks. Companies you added, your tags and your progress stay.</p>}
          <div className="actions">
            <button type="button" className="ghost" onClick={() => setStage("persona")}>Back</button>
            <div className="actions-right">
              <button type="button" className="ghost" onClick={() => { setScreen(1); setStage("steps"); }}>Add more</button>
              <button type="button" className="primary" disabled={totalChosen === 0} onClick={finish}>Use this pack</button>
            </div>
          </div>
        </section>
      )}

      {current && (
        <section className="onboard-card">
          <p className="eyebrow">
            Step {screen} of {steps.length}
            {!current.mandatory && <span className="optional"> · optional</span>}
          </p>
          <h1>{current.title}</h1>
          <p className="lede">{current.question}</p>
          <p className="muted small">{current.hint}</p>

          <div className="options">
            {current.options.map((o) => (
              <OptionButton key={o.id} label={o.label} on={selected.has(o.id)} onToggle={() => toggle(o.id)} />
            ))}
          </div>

          <div className="actions">
            {isEditing && screen === 1 ? (
              <button type="button" className="ghost" onClick={() => { setPicksBeforePack(selected); setStage("persona"); }}>
                Try a starter pack
              </button>
            ) : (
              <button
                type="button"
                className="ghost"
                onClick={() => (screen > 1 ? setScreen(screen - 1) : setStage(fullPersona ? "pack" : "persona"))}
              >
                Back
              </button>
            )}
            <div className="actions-right">
              {chosenInStep(screen - 1) === 0 && (
                <button type="button" className="ghost" onClick={() => setScreen(screen + 1)}>
                  Skip this step
                </button>
              )}
              <button className="primary" type="button" onClick={() => setScreen(screen + 1)}>
                {screen === steps.length ? "Review my answers" : "Next"}
              </button>
            </div>
          </div>
        </section>
      )}

      {stage === "steps" && screen === reviewIndex && (
        <section className="onboard-card">
          <p className="eyebrow">Almost there</p>
          <h1>Here is what we heard</h1>

          {totalChosen === 0 ? (
            <div className="notice">
              <strong>You skipped everything.</strong> That is fine. We will assume a typical day, show you
              those companies, and you can change any of it later.
            </div>
          ) : (
            <div className="review">
              {reviewGroups.map(({ step, screen: s, picks }) => (
                <div key={step.id} className="review-row">
                  <div>
                    <strong>{step.title}</strong>
                    <p className="muted small">
                      {picks.length ? picks.map((p) => p.label).join(" · ") : "Skipped"}
                    </p>
                  </div>
                  <button type="button" className="link" onClick={() => setScreen(s)}>
                    Change
                  </button>
                </div>
              ))}
            </div>
          )}
          {addedOnes.length > 0 && (
            <div className="pack-part">
              <h2>Added by you</h2>
              <div className="options">
                {addedOnes.map((b) => <OptionButton key={b.id} label={brandShort(b)} on={selected.has(addedPick(b))} onToggle={() => toggle(addedPick(b))} />)}
              </div>
            </div>
          )}

          <div className="actions">
            <button type="button" className="ghost" onClick={() => setScreen(steps.length)}>
              Back
            </button>
            <button className="primary" type="button" onClick={finish}>
              {isEditing ? "Save and update my watchlist" : "Show my watchlist"}
            </button>
          </div>
        </section>
      )}

      <p className="fine-print center">
        Usefolio is for learning. It does not tell you what to buy.
      </p>
    </div>
  );
}

function OptionButton({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`option ${on ? "on" : ""}`} aria-pressed={on} onClick={onToggle}>
      <span className="tick" aria-hidden="true">{on ? "✓" : ""}</span>
      {label}
    </button>
  );
}

function Choice<T extends string | boolean>({ label, optional, options, value, onPick }: {
  label: string;
  optional?: boolean;
  options: { value: T; label: string }[];
  value?: T;
  onPick: (value: T) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{label}{optional && <span className="optional"> · optional</span>}</legend>
      {options.map((o) => (
        <button key={o.label} type="button" className={`option ${value === o.value ? "on" : ""}`} aria-pressed={value === o.value} onClick={() => onPick(o.value)}>
          {o.label}
        </button>
      ))}
    </fieldset>
  );
}
