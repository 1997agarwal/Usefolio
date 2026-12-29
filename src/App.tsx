import { useEffect, useState } from "react";
import AuthScreen from "./components/AuthScreen";
import Onboarding from "./components/Onboarding";
import GenZFeed from "./components/GenZFeed";
import {
  currentAccount,
  loadProfile,
  logOut,
  saveProfile,
  type Account,
  type MyTag,
  type Profile,
} from "./lib/account";
import { loadFundamentals, type FundamentalsFile } from "./lib/fundamentals";
import { loadCommodities, type CommoditiesFile } from "./lib/commodities";
import { DEFAULT_SELECTIONS } from "./data/routines";
import type { City } from "./data/cities";
import type { Persona } from "./data/personas";

type Screen = "auth" | "onboard" | "edit" | "dashboard";

export default function App() {
  const [account, setAccount] = useState<Account | null>(() => currentAccount());
  const [profile, setProfile] = useState<Profile | null>(() =>
    account ? loadProfile(account.email) : null,
  );
  const [screen, setScreen] = useState<Screen>(() => {
    if (!account) return "auth";
    const p = loadProfile(account.email);
    return p?.completedAt ? "dashboard" : "onboard";
  });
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
  }, [screen]);

  function handleAuth(acc: Account, isNew: boolean) {
    setAccount(acc);
    const existing = loadProfile(acc.email);
    setProfile(existing);
    setScreen(!isNew && existing?.completedAt ? "dashboard" : "onboard");
  }

  function finishOnboarding(selections: string[], persona?: Persona, city?: City) {
    if (!account) return;
    const skippedAll = selections.length === 0;
    const next: Profile = {
      ...profile, // keep tags and learning progress when the routine is edited
      selections: skippedAll ? DEFAULT_SELECTIONS : selections,
      assumedDefaults: skippedAll,
      persona,
      city,
      completedAt: new Date().toISOString(),
    };
    saveProfile(account.email, next);
    setProfile(next);
    setScreen("dashboard");
  }

  // Save a change that builds on the latest profile.
  function updateProfile(change: (current: Profile) => Partial<Profile>) {
    if (!account || !profile) return;
    const next = { ...profile, ...change(profile) };
    saveProfile(account.email, next);
    setProfile(next);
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
    updateProfile((p) => {
      const notes = { ...p.notes };
      if (clean.trim()) notes[ticker] = clean;
      else delete notes[ticker];
      return { notes };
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

  function handleLogout() {
    logOut();
    setAccount(null);
    setProfile(null);
    setScreen("auth");
  }

  if (screen === "auth" || !account) {
    return <AuthScreen onAuthenticated={handleAuth} />;
  }

  if (screen === "onboard" || screen === "edit") {
    const isEditing = screen === "edit";
    const initial = profile?.selections ?? [];
    return (
      <Onboarding
        key={isEditing ? "edit" : "new"}
        firstName={account.name.split(" ")[0]}
        initialSelections={isEditing ? initial : []}
        initialPersona={isEditing ? profile?.persona : undefined}
        initialCity={isEditing ? profile?.city : undefined}
        isEditing={isEditing}
        onFinish={finishOnboarding}
        onCancel={isEditing ? () => setScreen("dashboard") : undefined}
      />
    );
  }

  return (
    <GenZFeed
      account={account}
      selections={profile?.selections ?? []}
      assumedDefaults={profile?.assumedDefaults ?? false}
      fundamentals={fundamentals}
      fundamentalsStatus={fundamentalsStatus}
      commodities={commodities}
      persona={profile?.persona}
      city={profile?.city}
      onCity={(city) => updateProfile(() => ({ city }))}
      tags={profile?.tags ?? {}}
      learned={profile?.learned ?? {}}
      notes={profile?.notes ?? {}}
      checks={profile?.checks ?? {}}
      showIntro={!profile?.introSeen}
      onIntroSeen={() => updateProfile(() => ({ introSeen: true }))}
      onTag={setTag}
      onLearned={markLearned}
      onNote={setNote}
      onToggleCheck={toggleCheck}
      onEdit={() => setScreen("edit")}
      onLogout={handleLogout}
    />
  );
}
