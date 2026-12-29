// The email account. It is off unless the site is built with a Supabase address and public key
// (see docs/ACCOUNTS.md), so a fork or a local copy has no login, locks nothing and calls nobody.
//
// Only these leave the device: email, first name, picks, and whether the person wants product emails.
// Tags ("I own this"), notes, checks, city and the "about you" answers stay in the browser.

import { BRANDS } from "../data/brands";
import { ROUTINE_STEPS } from "../data/routines";
import { addedPick } from "./watchlist";
import { NAME_MAX, readJson, removeKey, writeJson, type Picks } from "./account";

const BASE = (import.meta.env.VITE_SUPABASE_URL ?? "").replace(/\/$/, "");
const KEY = import.meta.env.VITE_SUPABASE_KEY ?? "";
const SESSION_KEY = "usefolio.signin";
const UNSENT_KEY = "usefolio.unsent"; // picks changed here but not saved to the account yet

export const accountsOpen = Boolean(BASE && KEY);

interface Session {
  access: string;
  refresh: string;
  expiresAt: number; // ms
  userId: string;
  email: string;
}

export interface SavedAccount extends Picks {
  name: string;
  productEmails: boolean;
}

class CloudError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const NO_CONNECTION = "We could not reach the server. Check your internet and try again. Your picks are still on this device.";

async function call(path: string, body: unknown, options: { method?: string; token?: string; prefer?: string } = {}): Promise<unknown> {
  const headers: Record<string, string> = { apikey: KEY, "Content-Type": "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.prefer) headers.Prefer = options.prefer;
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: options.method ?? "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new CloudError(NO_CONNECTION, 0);
  }
  if (!res.ok) {
    throw new CloudError(res.status === 429 ? "Too many tries. Wait a few minutes and try again." : "Something went wrong on our side. Please try again later.", res.status);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function keepSession(raw: unknown): Session {
  const r = raw as { access_token?: string; refresh_token?: string; expires_in?: number; user?: { id?: string; email?: string } };
  if (!r?.access_token || !r.refresh_token || !r.user?.id) throw new CloudError("Something went wrong on our side. Please try again later.", 500);
  const session: Session = {
    access: r.access_token,
    refresh: r.refresh_token,
    expiresAt: Date.now() + (r.expires_in ?? 3600) * 1000,
    userId: r.user.id,
    email: r.user.email ?? "",
  };
  writeJson(SESSION_KEY, session);
  return session;
}

function forgetSession() {
  removeKey(SESSION_KEY);
  removeKey(UNSENT_KEY);
}

export function signedInEmail(): string | null {
  return accountsOpen ? readJson<Session | null>(SESSION_KEY, null)?.email ?? null : null;
}

let refreshing: Promise<Session> | null = null;

async function session(): Promise<Session> {
  const saved = readJson<Session | null>(SESSION_KEY, null);
  if (!saved) throw new CloudError("You are signed out. Sign in again to save.", 401);
  if (saved.expiresAt - Date.now() > 60_000) return saved;
  refreshing ??= call("/auth/v1/token?grant_type=refresh_token", { refresh_token: saved.refresh })
    .then(keepSession)
    .catch((e) => {
      // The sign-in is no longer valid, for example because the account was deleted on another device.
      if (e instanceof CloudError && [400, 401, 403].includes(e.status)) {
        forgetSession();
        throw new CloudError("You are signed out. Sign in again to save.", 401);
      }
      throw e;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export const cleanEmail = (email: string) => email.trim().toLowerCase();

export async function sendCode(email: string): Promise<void> {
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail(email))) throw new Error("Please enter a valid email address.");
  await call("/auth/v1/otp", { email: cleanEmail(email), create_user: true });
}

const KNOWN_PICKS = new Set([...ROUTINE_STEPS.flatMap((s) => s.options.map((o) => o.id)), ...BRANDS.map(addedPick)]);

async function readSaved(s: Session): Promise<SavedAccount | null> {
  const rows = (await call(`/rest/v1/saved_picks?select=name,selections,assumed_defaults,product_emails&user_id=eq.${s.userId}`, undefined, {
    method: "GET",
    token: s.access,
  })) as { name: string | null; selections: string[] | null; assumed_defaults: boolean; product_emails: boolean }[];
  const row = rows?.[0];
  if (!row) return null;
  return {
    name: row.name ?? "",
    selections: (row.selections ?? []).filter((id) => KNOWN_PICKS.has(id)),
    assumedDefaults: row.assumed_defaults,
    productEmails: row.product_emails,
  };
}

async function change(s: Session, fields: Record<string, unknown>) {
  await call(`/rest/v1/saved_picks?user_id=eq.${s.userId}`, fields, { method: "PATCH", token: s.access, prefer: "return=minimal" });
}

// Checks the code, then joins what is on this device with what the account already has.
// The caller must have asked for the 18+ and privacy confirmation first; the database refuses a row without it.
export async function signIn(
  email: string,
  code: string,
  here: { name: string; picks: Picks | null; productEmails: boolean },
  join: (here: Picks | null, saved: Picks | null) => Picks | null,
): Promise<SavedAccount> {
  let s: Session;
  try {
    s = keepSession(await call("/auth/v1/verify", { type: "email", email: cleanEmail(email), token: code.replace(/\s/g, "") }));
  } catch (e) {
    if (e instanceof CloudError && [400, 401, 403, 422].includes(e.status)) {
      throw new Error("That code did not work. Check it, or ask for a new one.");
    }
    throw e;
  }
  try {
    const saved = await readSaved(s);
    const picks = join(here.picks, saved) ?? { selections: [], assumedDefaults: false };
    const result: SavedAccount = {
      ...picks,
      name: (saved?.name || here.name).slice(0, NAME_MAX),
      productEmails: here.productEmails || (saved?.productEmails ?? false),
    };
    const fields = { name: result.name || null, selections: result.selections, assumed_defaults: result.assumedDefaults, product_emails: result.productEmails };
    if (saved) await change(s, fields);
    else await call("/rest/v1/saved_picks", { ...fields, user_id: s.userId, adult_confirmed: true }, { token: s.access, prefer: "return=minimal" });
    return { ...picks, name: result.name, productEmails: result.productEmails };
  } catch (e) {
    forgetSession(); // never leave someone half signed in
    throw e;
  }
}

// Save picks to the account. If it fails, they are marked as unsent and go up the next time the app opens.
export async function savePicks(picks: Picks, name: string): Promise<void> {
  if (!signedInEmail()) return;
  writeJson(UNSENT_KEY, true);
  await change(await session(), { name: name || null, selections: picks.selections, assumed_defaults: picks.assumedDefaults });
  removeKey(UNSENT_KEY);
}

// On opening the app: send picks that did not go up last time, otherwise read what another device saved.
export async function syncPicks(here: Picks | null, name: string): Promise<SavedAccount | null> {
  if (readJson(UNSENT_KEY, false) && here) await savePicks(here, name);
  return readSaved(await session());
}

export async function setProductEmails(on: boolean): Promise<void> {
  await change(await session(), { product_emails: on });
}

export async function signOut(): Promise<void> {
  const s = readJson<Session | null>(SESSION_KEY, null);
  forgetSession();
  if (s) await call("/auth/v1/logout?scope=local", undefined, { token: s.access }).catch(() => undefined);
}

export async function deleteAccount(): Promise<void> {
  await call("/rest/v1/rpc/delete_my_account", {}, { token: (await session()).access });
  forgetSession();
}
