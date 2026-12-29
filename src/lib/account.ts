// Local accounts for the prototype.
//
// IMPORTANT: this is a browser-only demo. Accounts and routines are stored in this
// browser's localStorage. Nothing is sent to a server, and clearing site data deletes
// the account. A real sign-in needs a backend, which is a later phase.

export interface Account {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

import type { City } from "../data/cities";
import type { Persona } from "../data/personas";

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
  selections: string[]; // routine option ids
  assumedDefaults: boolean; // true when the user skipped everything
  completedAt: string | null;
  persona?: Persona; // who the user said they are; only used to pre-fill products
  city?: City; // only used to pick petrol and diesel prices
  introSeen?: boolean; // closed the "good product, good share" card on home
  tags?: Record<string, MyTag>; // ticker -> the user's own label
  learned?: Record<string, string[]>; // ticker -> lesson ids marked "Got it"
  notes?: Record<string, string>; // ticker -> the user's own short note, kept only in this browser
  checks?: Record<string, string[]>; // ticker -> checklist ids the user ticked themselves (see data/checklist.ts)
}

const ACCOUNTS_KEY = "usefolio.accounts";
const SESSION_KEY = "usefolio.session";
const profileKey = (email: string) => `usefolio.profile.${email}`;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function signUp(name: string, email: string, password: string): Promise<Account> {
  const cleanEmail = normaliseEmail(email);
  if (!name.trim()) throw new Error("Please tell us your name.");
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) throw new Error("Please enter a valid email address.");
  if (password.length < 6) throw new Error("Use at least 6 characters for your password.");

  const accounts = readJson<Record<string, Account>>(ACCOUNTS_KEY, {});
  if (accounts[cleanEmail]) throw new Error("An account with this email already exists. Try logging in.");

  const account: Account = {
    name: name.trim(),
    email: cleanEmail,
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  accounts[cleanEmail] = account;
  writeJson(ACCOUNTS_KEY, accounts);
  localStorage.setItem(SESSION_KEY, cleanEmail);
  return account;
}

export async function logIn(email: string, password: string): Promise<Account> {
  const cleanEmail = normaliseEmail(email);
  const accounts = readJson<Record<string, Account>>(ACCOUNTS_KEY, {});
  const account = accounts[cleanEmail];
  if (!account || account.passwordHash !== (await hashPassword(password))) {
    throw new Error("That email and password do not match. Check them and try again.");
  }
  localStorage.setItem(SESSION_KEY, cleanEmail);
  return account;
}

export function logOut() {
  localStorage.removeItem(SESSION_KEY);
}

export function currentAccount(): Account | null {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  const accounts = readJson<Record<string, Account>>(ACCOUNTS_KEY, {});
  return accounts[email] ?? null;
}

export function loadProfile(email: string): Profile | null {
  const profile = readJson<Profile | null>(profileKey(email), null);
  return profile && { ...profile, tags: currentTags(profile.tags) };
}

export function saveProfile(email: string, profile: Profile) {
  writeJson(profileKey(email), profile);
}
