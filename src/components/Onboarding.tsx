import { useMemo, useState } from "react";
import { ROUTINE_STEPS } from "../data/routines";

interface Props {
  firstName: string;
  initialSelections: string[];
  isEditing: boolean;
  onFinish: (selections: string[]) => void;
  onCancel?: () => void;
}

// Screens: 0 = welcome, 1..N = routine steps, N+1 = review.
export default function Onboarding({ firstName, initialSelections, isEditing, onFinish, onCancel }: Props) {
  const steps = ROUTINE_STEPS;
  const reviewIndex = steps.length + 1;
  const [screen, setScreen] = useState(isEditing ? 1 : 0);
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSelections));

  const current = screen >= 1 && screen <= steps.length ? steps[screen - 1] : null;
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
    onFinish([...selected]);
  }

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
        <span className="brand-mark">Usefolio</span>
        {onCancel && (
          <button className="link" type="button" onClick={onCancel}>
            Back to dashboard
          </button>
        )}
      </div>

      {screen > 0 && screen <= reviewIndex && (
        <div className="progress" aria-label={`Step ${screen} of ${reviewIndex}`}>
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
      )}

      {screen === 0 && (
        <section className="onboard-card">
          <p className="eyebrow">Welcome, {firstName}</p>
          <h1>Let's find the companies you already use.</h1>
          <p className="lede">
            Answer five quick questions about your day. We will show you the listed companies behind what you
            use, and explain their numbers in plain words. Every step is optional, and you can skip them all.
          </p>
          <ul className="bullets">
            <li>Takes about 2 minutes</li>
            <li>No money or bank details needed</li>
            <li>You can change your answers any time</li>
          </ul>
          <div className="actions">
            <span />
            <button className="primary" type="button" onClick={() => setScreen(1)}>
              Start
            </button>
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
            {current.options.map((o) => {
              const on = selected.has(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  className={`option ${on ? "on" : ""}`}
                  aria-pressed={on}
                  onClick={() => toggle(o.id)}
                >
                  <span className="tick" aria-hidden="true">{on ? "✓" : ""}</span>
                  {o.label}
                </button>
              );
            })}
          </div>

          <div className="actions">
            {isEditing && screen === 1 ? (
              <span />
            ) : (
              <button type="button" className="ghost" onClick={() => setScreen(screen - 1)}>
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

      {screen === reviewIndex && (
        <section className="onboard-card">
          <p className="eyebrow">Almost there</p>
          <h1>Here is what we heard</h1>

          {totalChosen === 0 ? (
            <div className="notice">
              <strong>You skipped everything.</strong> That is fine. We will assume a typical day for someone
              your age, show you those companies, and you can change any of it from your dashboard.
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
