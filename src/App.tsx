import { useEffect, useState } from "react";
import AuthScreen from "./components/AuthScreen";
import Dashboard from "./components/Dashboard";
import Onboarding from "./components/Onboarding";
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
import { DEFAULT_SELECTIONS } from "./data/routines";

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

  useEffect(() => {
    loadFundamentals().then(setFundamentals);
  }, []);

  function handleAuth(acc: Account, isNew: boolean) {
    setAccount(acc);
    const existing = loadProfile(acc.email);
    setProfile(existing);
    setScreen(!isNew && existing?.completedAt ? "dashboard" : "onboard");
  }

  function finishOnboarding(selections: string[]) {
    if (!account) return;
    const skippedAll = selections.length === 0;
    const next: Profile = {
      selections: skippedAll ? DEFAULT_SELECTIONS : selections,
      assumedDefaults: skippedAll,
      completedAt: new Date().toISOString(),
    };
    saveProfile(account.email, next);
    setProfile(next);
    setScreen("dashboard");
  }

  function setTag(ticker: string, tag: MyTag | null) {
    if (!account || !profile) return;
    const tags = { ...(profile.tags ?? {}) };
    if (tag) tags[ticker] = tag;
    else delete tags[ticker];
    const next: Profile = { ...profile, tags };
    saveProfile(account.email, next);
    setProfile(next);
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
        isEditing={isEditing}
        onFinish={finishOnboarding}
        onCancel={isEditing ? () => setScreen("dashboard") : undefined}
      />
    );
  }

  return (
    <Dashboard
      account={account}
      selections={profile?.selections ?? []}
      assumedDefaults={profile?.assumedDefaults ?? false}
      fundamentals={fundamentals}
      tags={profile?.tags ?? {}}
      onSetTag={setTag}
      onEdit={() => setScreen("edit")}
      onLogout={handleLogout}
    />
  );
}
