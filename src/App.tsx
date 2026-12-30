import { useCallback, useEffect, useRef, useState } from "react";
import AccountSheet from "./components/AccountSheet";
import Onboarding from "./components/Onboarding";
import GenZFeed from "./components/GenZFeed";
import { SignUpScreen, SignUpSheet } from "./components/SignUp";
import {
  loadName,
  loadProfile,
  moveOldAccount,
  saveName,
  saveProfile,
  type MyTag,
  type Profile,
} from "./lib/account";
import { accountsOpen, savePicks, signedInEmail, syncPicks, type SavedAccount } from "./lib/cloud";
import { loadFundamentals, type FundamentalsFile } from "./lib/fundamentals";
import { loadCommodities, type CommoditiesFile } from "./lib/commodities";
import { toggleAdded } from "./lib/watchlist";
import type { Brand } from "./data/brands";
import { DEFAULT_SELECTIONS } from "./data/routines";
import type { City } from "./data/cities";
import type { Persona } from "./data/personas";

type Screen = "onboard" | "edit" | "dashboard";

// What a guest with nothing saved looks at. It is never written to the device or the account.
const TYPICAL_DAY: Profile = { selections: DEFAULT_SELECTIONS, assumedDefaults: true, completedAt: null };

moveOldAccount();

export default function App() {
  const [name, setName] = useState(loadName);
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [screen, setScreen] = useState<Screen>(() => (profile?.completedAt ? "dashboard" : "onboard"));
  const [email, setEmail] = useState(signedInEmail); // null for a guest
  // With email accounts on, the full app is for people who signed in. A build without accounts locks nothing.
  const locked = accountsOpen && email == null;
  const [guest, setGuest] = useState(() => new URLSearchParams(location.search).has("guest"));
  const [glimpse, setGlimpse] = useState<Profile>(TYPICAL_DAY);
  const [signUpFor, setSignUpFor] = useState<string | null>(null); // the locked feature a guest tapped
  const closeSignUp = useCallback(() => setSignUpFor(null), []);
  const [productEmails, setProductEmails] = useState<boolean | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [companyToOpen, setCompanyToOpen] = useState<string | null>(null); // asked for in the "You" sheet, cleared once it is open
  const closeAccount = useCallback(() => setAccountOpen(false), []);
  const latest = useRef(profile); // so a slow answer from the account never replaces newer picks
  const [fundamentals, setFundamentals] = useState<FundamentalsFile | null>(null);
  const [fundamentalsStatus, setFundamentalsStatus] = useState<"loading" | "ready" | "error">("loading");

  const [commodities, setCommodities] = useState<CommoditiesFile | null>(null);

  useEffect(() => {
    loadFundamentals().then((data) => {
      setFundamentals(data);
      setFundamentalsStatus(data ? "ready" : "error");
    });
    loadCommodities().then(setCommodities);
  }, []);

  // A new screen starts at the top, not where the last one was scrolled to.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, locked, guest]);

  // Signed in: pick up what was changed on another device.
  useEffect(() => {
    if (!email) return;
    const before = latest.current;
    syncPicks(before, name)
      .then((saved) => {
        if (!saved) return;
        setProductEmails(saved.productEmails);
        if (latest.current === before) takePicks(saved);
      })
      .catch(() => setEmail(signedInEmail())); // offline, or no longer signed in
    // Once per visit. Signing in reads the account by itself.
  }, []);

  function keep(next: Profile) {
    saveProfile(next);
    latest.current = next;
    setProfile(next);
  }

  function keepName(next: string) {
    saveName(next);
    setName(loadName());
  }

  function takePicks(saved: SavedAccount) {
    if (saved.name) keepName(saved.name);
    if (saved.selections.length === 0) return;
    const current = latest.current;
    keep({
      ...current,
      selections: saved.selections,
      assumedDefaults: saved.assumedDefaults,
      completedAt: current?.completedAt ?? new Date().toISOString(),
    });
    setScreen((s) => (s === "onboard" ? "dashboard" : s));
  }

  function lookAround(on: boolean) {
    history.replaceState(null, "", on ? "?guest" : location.pathname); // so a reload stays where it was
    setGuest(on);
  }

  function handleSignedIn(saved: SavedAccount) {
    lookAround(false);
    setSignUpFor(null);
    setEmail(signedInEmail());
    setProductEmails(saved.productEmails);
    takePicks(saved);
  }

  function finishOnboarding(selections: string[], persona?: Persona, city?: City, typedName = "") {
    const skippedAll = selections.length === 0;
    const next: Profile = {
      ...profile, // keep tags and learning progress when the routine is edited
      selections: skippedAll ? DEFAULT_SELECTIONS : selections,
      assumedDefaults: skippedAll,
      persona,
      city,
      completedAt: new Date().toISOString(),
    };
    keep(next);
    keepName(typedName);
    setScreen("dashboard");
    savePicks(next, loadName()).catch(() => setEmail(signedInEmail()));
  }

  // Save a change that builds on the latest profile.
  function updateProfile(change: (current: Profile) => Partial<Profile>) {
    if (!profile) {
      if (locked) setGlimpse((g) => ({ ...g, ...change(g) }));
      return;
    }
    keep({ ...profile, ...change(profile) });
  }

  function toggleCompany(brand: Brand) {
    if (!profile) return;
    const next = { ...profile, selections: toggleAdded(profile.selections, brand) };
    keep(next);
    savePicks(next, loadName()).catch(() => setEmail(signedInEmail()));
  }

  function setTag(ticker: string, tag: MyTag | null) {
    updateProfile((p) => {
      const tags = { ...p.tags };
      if (tag) tags[ticker] = tag;
      else delete tags[ticker];
      return { tags };
    });
  }

  function markLearned(ticker: string, lesson: string) {
    updateProfile((p) => ({
      learned: { ...p.learned, [ticker]: [...new Set([...(p.learned?.[ticker] ?? []), lesson])] },
    }));
  }

  function setNote(ticker: string, text: string) {
    const clean = text.slice(0, 500);
    const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD local date
    updateProfile((p) => {
      const notes = { ...p.notes };
      const noteDates = { ...p.noteDates };
      if (clean.trim()) {
        notes[ticker] = clean;
        noteDates[ticker] = today;
      } else {
        delete notes[ticker];
        delete noteDates[ticker];
      }
      return { notes, noteDates };
    });
  }

  function toggleCheck(ticker: string, id: string) {
    updateProfile((p) => {
      const current = new Set(p.checks?.[ticker] ?? []);
      if (current.has(id)) current.delete(id);
      else current.add(id);
      const checks = { ...p.checks };
      if (current.size > 0) checks[ticker] = [...current];
      else delete checks[ticker];
      return { checks };
    });
  }

  function handleName(next: string) {
    keepName(next);
    if (profile && email) savePicks(profile, loadName()).catch(() => setEmail(signedInEmail()));
  }

  const accountSheet = accountOpen && (
    <AccountSheet
      name={name}
      profile={profile}
      email={email}
      productEmails={productEmails}
      onName={handleName}
      onCity={(city) => updateProfile(() => ({ city }))}
      onEdit={() => setScreen("edit")}
      onOpenCompany={screen === "dashboard" ? setCompanyToOpen : undefined}
      onSignedOut={() => { setAccountOpen(false); setEmail(null); }}
      onProductEmails={setProductEmails}
      onClose={closeAccount}
    />
  );

  const signUp = { name, picks: profile, onSignedIn: handleSignedIn };
  if (locked && !guest) return <SignUpScreen {...signUp} onGuest={() => lookAround(true)} />;

  if (!locked && (screen === "onboard" || screen === "edit")) {
    const isEditing = screen === "edit";
    const initial = profile?.selections ?? [];
    return (
      <>
      <Onboarding
        key={isEditing ? "edit" : "new"}
        initialName={name}
        signedIn={email != null}
        initialSelections={isEditing ? initial : []}
        initialPersona={isEditing ? profile?.persona : undefined}
        initialCity={isEditing ? profile?.city : undefined}
        isEditing={isEditing}
        onFinish={finishOnboarding}
        onCancel={isEditing ? () => setScreen("dashboard") : undefined}
      />
      {accountSheet}
      </>
    );
  }

  const shown = profile ?? (locked ? glimpse : null);
  return (
    <>
    <GenZFeed
      onSignUp={locked ? setSignUpFor : undefined}
      name={name}
      selections={shown?.selections ?? []}
      assumedDefaults={shown?.assumedDefaults ?? false}
      fundamentals={fundamentals}
      fundamentalsStatus={fundamentalsStatus}
      commodities={commodities}
      persona={shown?.persona}
      city={shown?.city}
      onCity={(city) => updateProfile(() => ({ city }))}
      tags={shown?.tags ?? {}}
      learned={shown?.learned ?? {}}
      notes={shown?.notes ?? {}}
      noteDates={shown?.noteDates}
      checks={shown?.checks ?? {}}
      showIntro={!shown?.introSeen}
      onIntroSeen={() => updateProfile(() => ({ introSeen: true }))}
      onTag={setTag}
      onToggleCompany={toggleCompany}
      onLearned={markLearned}
      onNote={setNote}
      onToggleCheck={toggleCheck}
      onEdit={() => setScreen("edit")}
      onAccount={() => setAccountOpen(true)}
      companyToOpen={companyToOpen}
      onCompanyOpened={() => setCompanyToOpen(null)}
    />
    {!locked && accountSheet}
    {locked && signUpFor && <SignUpSheet {...signUp} feature={signUpFor} onClose={closeSignUp} />}
    </>
  );
}
