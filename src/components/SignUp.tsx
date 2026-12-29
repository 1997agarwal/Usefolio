import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { clearDevice, joinPicks, type Picks } from "../lib/account";
import { cleanEmail, sendCode, signIn, type SavedAccount } from "../lib/cloud";
import BrandMark from "./BrandMark";
import { CloseIcon, ThemeButton } from "./Icons";

// Signing up or in with an emailed code. Only shown when this build has email accounts.

interface FormProps {
  name: string;
  picks: Picks | null; // what this device already has, joined to the account
  onSignedIn: (saved: SavedAccount) => void;
}

export const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

function SignUpForm({ name, picks, onSignedIn }: FormProps) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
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
    void run(async () => onSignedIn(await signIn(email, code, { name, picks, productEmails: updates }, joinPicks)));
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
        <button className="primary" type="submit" disabled={busy || !code.trim()}>{busy ? "Checking…" : "Continue"}</button>
        <div className="account-row">
          <button type="button" className="gz-link" disabled={busy} onClick={() => { setError(null); setStep("email"); }}>Change email</button>
          <button type="button" className="gz-link" disabled={busy} onClick={sendIt}>Send a new code</button>
        </div>
      </form>
    );
  }

  return (
    <form className="form" onSubmit={submitEmail}>
      <label className="field">
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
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
      <p className="fine-print">Free, and no password. Been here before? Use the same email.</p>
    </form>
  );
}

function OnThisDevice() {
  return (
    <div className="signup-device">
      <p className="fine-print">This device already has saved picks. They will be added to your account when you sign in. Not yours? Clear them first.</p>
      <ClearDevice />
    </div>
  );
}

// The first screen for anyone who is not signed in.
export function SignUpScreen({ onGuest, ...form }: FormProps & { onGuest: () => void }) {
  return (
    <div className="onboard-shell">
      <div className="onboard-top"><BrandMark size="md" /><ThemeButton /></div>
      <section className="onboard-card signup-card">
        <p className="eyebrow">Know who's behind what you use</p>
        <h1>Sign up to start your day.</h1>
        <p className="lede">Next, tell us what you use. Then see the listed companies behind it, with their numbers in plain words.</p>
        <SignUpForm {...form} />
        {form.picks && <OnThisDevice />}
        <div className="signup-or"><span>or</span></div>
        <button type="button" className="ghost signup-guest" onClick={onGuest}>Look around as a guest</button>
        <p className="fine-print center">A quick look at a typical day, with the main features locked. Under 18? Please use this one.</p>
      </section>
      <p className="fine-print center">Usefolio is for learning. It does not tell you what to buy.</p>
    </div>
  );
}

// The same form over the page, when a guest taps something that is locked.
export function SignUpSheet({ feature, onClose, ...form }: FormProps & { feature: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // close only this, not the company behind it
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey, true);
      if (before?.isConnected) before.focus();
    };
  }, [onClose]);

  return (
    <div className="gz-sheet-backdrop" onClick={onClose}>
      <div className="gz-sheet signup-sheet" role="dialog" aria-modal="true" aria-label="Sign up" onClick={(e) => e.stopPropagation()}>
        <div className="section-head">
          <h3>Sign up free</h3>
          <button ref={closeRef} type="button" className="close-btn" aria-label="Close" onClick={onClose}><CloseIcon /></button>
        </div>
        <p>{feature}</p>
        <SignUpForm {...form} />
        {form.picks && <OnThisDevice />}
        <p className="fine-print">Under 18? Please keep looking around as a guest.</p>
      </div>
    </div>
  );
}

export function LockIcon() {
  return (
    <svg className="lock-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

// Blurs a feature for guests. Hovering, focusing or tapping it asks them to sign up.
// This only hides it from view: the numbers are public files, so nothing private depends on it.
export function Locked({ title, why, onSignUp, children }: { title: string; why: string; onSignUp?: (why: string) => void; children: ReactNode }) {
  if (!onSignUp) return <>{children}</>;
  return (
    <div className="locked">
      <div className="locked-content" aria-hidden="true" {...{ inert: "" }}>{children}</div>
      <button type="button" className="locked-cover" onClick={() => onSignUp(why)}>
        <span className="locked-title"><LockIcon /> {title}</span>
        <span className="locked-ask">Sign up free to unlock</span>
      </button>
    </div>
  );
}

export function ClearDevice() {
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
