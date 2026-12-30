// What Usefolio keeps on this device: a first name, picks, tags, notes and learning progress.
// Nothing here is sent anywhere. The email account (cloud.ts) copies only the name and picks.

import type { City } from "../data/cities";
import type { Persona } from "../data/personas";
import { isAdded } from "./watchlist";

// A label the user sets for themselves. Usefolio never sets these and never recommends one.
// None of them is a trading call: "Buy" and "Sell" next to a price can read like advice.
export type MyTag = "Curious" | "Studying" | "I own this" | "Not for me";
export const MY_TAGS: MyTag[] = ["Curious", "Studying", "I own this", "Not for me"];

// Labels used before 29 Dec 2026, so tags people already saved are not lost.
const OLD_TAGS: Record<string, MyTag> = { Track: "Studying", Hold: "I own this", Buy: "Curious", Sell: "Not for me" };

export function currentTags(saved: Record<string, string> | undefined): Record<string, MyTag> {
  const out: Record<string, MyTag> = {};
  for (const [ticker, tag] of Object.entries(saved ?? {})) {
    const now = OLD_TAGS[tag] ?? MY_TAGS.find((t) => t === tag);
    if (now) out[ticker] = now;
  }
  return out;
}

export interface Profile {
  selections: string[]; // routine option ids, and companies added from search (see watchlist.ts)
  assumedDefaults: boolean; // true when the user skipped everything
  completedAt: string | null;
  persona?: Persona; // who the user said they are; only used to pre-fill products
  city?: City; // only used to pick petrol and diesel prices
  introSeen?: boolean; // closed the "good product, good share" card on home
  tags?: Record<string, MyTag>; // ticker -> the user's own label
  learned?: Record<string, string[]>; // ticker -> lesson ids marked "Got it"
  notes?: Record<string, string>; // ticker -> the user's own short note, never leaves this browser
  noteDates?: Record<string, string>; // ticker -> YYYY-MM-DD when the note was saved (for look-backs), never leaves this browser
  checks?: Record<string, string[]>; // ticker -> checklist ids the user ticked themselves (see data/checklist.ts)
}

const NAME_KEY = "usefolio.name";
const PROFILE_KEY = "usefolio.profile";
// Used before 29 Dec 2026, when the app asked for an email and password that never left the browser.
const OLD_ACCOUNTS_KEY = "usefolio.accounts";
const OLD_SESSION_KEY = "usefolio.session";
const oldProfileKey = (email: string) => `usefolio.profile.${email}`;

export const NAME_MAX = 40;

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is blocked or full. The app still works until the tab is closed.
  }
}

export function removeKey(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
}

export function loadName(): string {
  return readJson<string>(NAME_KEY, "");
}

export function saveName(name: string) {
  const clean = name.trim().slice(0, NAME_MAX);
  if (clean) writeJson(NAME_KEY, clean);
  else removeKey(NAME_KEY);
}

export function loadProfile(): Profile | null {
  const profile = readJson<Profile | null>(PROFILE_KEY, null);
  return profile && { ...profile, tags: currentTags(profile.tags) };
}

export function saveProfile(profile: Profile) {
  writeJson(PROFILE_KEY, profile);
}

// Carry over what people saved under the old email and password screen, and delete the stored passwords.
// If several people used this browser, the one who was logged in (or the latest one) is carried over.
// The others' saved picks are left where they are, not deleted.
export function moveOldAccount() {
  const accounts = readJson<Record<string, { name?: string }> | null>(OLD_ACCOUNTS_KEY, null);
  if (!accounts) return;
  const session = (() => {
    try {
      return localStorage.getItem(OLD_SESSION_KEY);
    } catch {
      return null;
    }
  })();
  const saved = (email: string) => readJson<Profile | null>(oldProfileKey(email), null);
  const newest = Object.keys(accounts)
    .filter(saved)
    .sort((a, b) => (saved(b)?.completedAt ?? "").localeCompare(saved(a)?.completedAt ?? ""))[0];
  const email = session && accounts[session] ? session : newest;
  if (email && !loadProfile()) {
    const profile = saved(email);
    if (profile) {
      saveProfile(profile);
      if (!loadProfile()) return; // it could not be written, so keep the old copy
      removeKey(oldProfileKey(email));
    }
    saveName(accounts[email].name ?? "");
  }
  removeKey(OLD_ACCOUNTS_KEY);
  removeKey(OLD_SESSION_KEY);
}

// Everything Usefolio has saved in this browser, including the email sign-in.
export function clearDevice() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith("usefolio.")) localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so nothing was saved.
  }
}

export interface Picks {
  selections: string[];
  assumedDefaults: boolean;
}

// Signing in must never lose picks: join the two lists, unless one is only the assumed typical day.
// Companies someone added themselves are always kept, even next to a typical day.
export function joinPicks(here: Picks | null, saved: Picks | null): Picks | null {
  const joined = joinRoutines(here, saved);
  const added = [here, saved].flatMap((p) => p?.selections ?? []).filter(isAdded);
  return joined && { ...joined, selections: [...new Set([...joined.selections, ...added])] };
}

function joinRoutines(here: Picks | null, saved: Picks | null): Picks | null {
  const own = (p: Picks | null) => p != null && p.selections.length > 0 && !p.assumedDefaults;
  if (own(here) && own(saved)) {
    return { selections: [...new Set([...saved!.selections, ...here!.selections])], assumedDefaults: false };
  }
  if (own(saved)) return saved;
  if (own(here)) return here;
  return [here, saved].find((p) => p != null && p.selections.length > 0) ?? null;
}
