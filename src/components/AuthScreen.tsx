import { useState, type FormEvent } from "react";
import { logIn, signUp, type Account } from "../lib/account";
import BrandMark from "./BrandMark";

interface Props {
  onAuthenticated: (account: Account, isNew: boolean) => void;
}

export default function AuthScreen({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const account = await signUp(name, email, password);
        onAuthenticated(account, true);
      } else {
        const account = await logIn(email, password);
        onAuthenticated(account, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <BrandMark size="lg" />
          <span className="auth-pill">Invest in what you use</span>
        </div>
        <h1>{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">
          {mode === "signup"
            ? "It takes a minute. Then we will learn what you use each day and show you the companies behind it."
            : "Log in to see your watchlist."}
        </p>

        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            className={mode === "signup" ? "active" : ""}
            onClick={() => { setMode("signup"); setError(null); }}
          >
            New here
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "active" : ""}
            onClick={() => { setMode("login"); setError(null); }}
          >
            I have an account
          </button>
        </div>

        <form onSubmit={submit} className="form">
          {mode === "signup" && (
            <label className="field">
              <span>Your name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Asha" autoComplete="name" />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </label>

          {error && <p className="error" role="alert">{error}</p>}

          <button className="primary" type="submit" disabled={busy}>
            {mode === "signup" ? "Create account and continue" : "Log in"}
          </button>
        </form>

        <p className="fine-print">
          Your account and choices are saved only in this browser for now. Clearing your browser data removes them.
        </p>
      </div>
    </div>
  );
}
