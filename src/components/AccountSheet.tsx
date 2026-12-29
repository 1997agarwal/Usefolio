import { useEffect, useRef, useState, type FormEvent } from "react";
import { clearDevice, joinPicks, NAME_MAX, type Picks } from "../lib/account";
import { accountsOpen, cleanEmail, deleteAccount, sendCode, setProductEmails, signIn, signOut, type SavedAccount } from "../lib/cloud";

interface Props {
  name: string;
  picks: Picks | null;
  email: string | null; // signed in with this address
  productEmails: boolean | null; // null until it has been read from the account
  onSignedIn: (saved: SavedAccount) => void;
  onSignedOut: () => void;
  onProductEmails: (on: boolean) => void;
  onClose: () => void;
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

// "Your data": what is saved and where, the optional email account, and how to delete it all.
export default function AccountSheet(props: Props) {
  const { email, onClose } = props;
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="gz-sheet-backdrop" onClick={onClose}>
      <div className="gz-sheet account-sheet" role="dialog" aria-modal="true" aria-label="Your data" onClick={(e) => e.stopPropagation()}>
        <div className="account-head">
          <h3>Your data</h3>
          <button ref={closeRef} type="button" className="gz-link" onClick={onClose}>Close</button>
        </div>
        {email ? <SignedIn {...props} email={email} /> : <Guest {...props} />}
        <ClearDevice />
        <p className="fine-print">
          <a href="./privacy.html">Privacy: what is kept, where and why</a>
        </p>
      </div>
    </div>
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
      <p>
        You are using Usefolio as a guest. Your picks, tags and notes are saved only in this browser. Clearing your browser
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
      <p>You are a guest, and that is fine. To see your picks on any device, save them with your email. Been here before? Use the same email.</p>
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
      <p className="fine-print">No password. Your tags, notes and city stay on this device. Under 18? Keep going as a guest.</p>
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
