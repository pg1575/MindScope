"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ConfirmDialog, MarginNote, PageHeader, PasswordField, TextField } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";

export function SettingsView() {
  const router = useRouter();
  const toast = useToast();
  const { user, setUser } = useAuth();
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (user) setName(user.name);
  }, [user]);

  if (!user) return <div className="page" />;

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setNameError("Enter your name.");
      return;
    }
    try {
      const { user: updated } = await api<{ user: User }>("/users/me", { method: "PATCH", body: { name } });
      setUser(updated);
      setNameError("");
      toast("Name updated");
    } catch (error) {
      setNameError(error instanceof ApiError ? error.message : "Couldn't update your name.");
    }
  };

  const toggleAi = async (enabled: boolean) => {
    setAiBusy(true);
    try {
      const { user: updated } = await api<{ user: User }>("/users/me", { method: "PATCH", body: { preferences: { aiPersonalisation: enabled } } });
      setUser(updated);
      toast(enabled ? "AI personalisation turned on" : "AI personalisation turned off");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't change that setting.");
    } finally {
      setAiBusy(false);
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api("/users/me/password", { method: "PATCH", body: passwords });
      setPasswords({ currentPassword: "", newPassword: "" });
      setPasswordErrors({});
      toast("Password changed");
    } catch (error) {
      if (error instanceof ApiError) setPasswordErrors(error.details ?? { newPassword: error.message });
    }
  };

  const exportData = async () => {
    setExporting(true);
    try {
      const data = await api<unknown>("/users/me/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `mindscope-export-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't prepare your download.");
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await api("/users/me", { method: "DELETE", body: { password: deletePassword } });
      setUser(null);
      router.replace("/");
    } catch (error) {
      setDeleteError(error instanceof ApiError ? error.message : "Couldn't delete your account.");
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Everything here is yours to export or delete.</MarginNote>
        <PageHeader title="Settings and privacy" />

        <section className="sheet" aria-labelledby="profile-title">
          <h2 id="profile-title">Profile</h2>
          <form onSubmit={saveName} noValidate style={{ maxWidth: 440 }}>
            <TextField label="Name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} error={nameError} />
            <p className="small muted">
              Email: <strong>{user.email}</strong>
            </p>
            <button type="submit" className="btn btn-secondary btn-small">
              Save name
            </button>
          </form>
        </section>

        <section className="sheet" id="ai" aria-labelledby="ai-title">
          <h2 id="ai-title">AI personalisation</h2>
          <div className="cluster" style={{ flexWrap: "nowrap", gap: "var(--space-4)", marginBottom: "var(--space-4)" }}>
            <Switch checked={user.preferences.aiPersonalisation} disabled={aiBusy} onChange={(next) => void toggleAi(next)} labelledBy="ai-toggle-label" />
            <span id="ai-toggle-label">
              <strong>Let Gemini use my check-in results to tailor suggestions</strong>
              <span className="small muted" style={{ display: "block" }}>
                {user.preferences.aiPersonalisation ? "On: replies and suggestions can use your scores." : "Off: replies are general."}
              </span>
            </span>
          </div>
          <div className="grid-2">
            <div>
              <h3 style={{ fontSize: "1rem" }}>Shared when this is on</h3>
              <ul className="small">
                <li>Your latest check-in scores and their ranges</li>
                <li>The names of areas you flagged in the stress-factors check</li>
                <li>Your average mood over the last 14 days</li>
              </ul>
            </div>
            <div>
              <h3 style={{ fontSize: "1rem" }}>Never shared</h3>
              <ul className="small">
                <li>Your name or email</li>
                <li>Your journal notes or mood tags</li>
                <li>Exact dates or anything else that identifies you</li>
              </ul>
            </div>
          </div>
          <p className="small muted">
            Messages you type into the coping assistant are always sent to Google&apos;s Gemini to write a reply, with emails, phone
            numbers and links removed first. On Gemini&apos;s free tier, Google may use them to improve its products, so leave out
            anything identifying.
          </p>
        </section>

        <section className="sheet" aria-labelledby="password-title">
          <h2 id="password-title">Change password</h2>
          <form onSubmit={changePassword} noValidate style={{ maxWidth: 440 }}>
            <PasswordField
              label="Current password"
              autoComplete="current-password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              error={passwordErrors.currentPassword}
            />
            <PasswordField
              label="New password"
              hint="At least 8 characters, with a letter and a number."
              autoComplete="new-password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              error={passwordErrors.newPassword}
            />
            <button type="submit" className="btn btn-secondary btn-small">
              Change password
            </button>
          </form>
        </section>

        <section className="sheet" aria-labelledby="data-title">
          <h2 id="data-title">Your data</h2>
          <p>Download everything MindScope stores about you as a JSON file, or delete your account and all of your data for good.</p>
          <div className="btn-row">
            <button type="button" className="btn btn-secondary" onClick={() => void exportData()} disabled={exporting}>
              <Icon name="download" size={18} />
              {exporting ? "Preparing…" : "Download my data"}
            </button>
            <button type="button" className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
              Delete my account
            </button>
          </div>
          <p className="small muted" style={{ marginTop: "var(--space-4)" }}>
            Helping us improve? <Link href="/feedback">Give feedback on MindScope</Link>
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete your account?"
        confirmLabel="Delete everything"
        busy={deleting}
        onConfirm={() => void deleteAccount()}
        onCancel={() => {
          setDeleteOpen(false);
          setDeletePassword("");
          setDeleteError("");
        }}
      >
        <p>This permanently deletes your account, check-in results, mood journal and saved strategies. It can&apos;t be undone.</p>
        <PasswordField
          label="Enter your password to confirm"
          autoComplete="current-password"
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
          error={deleteError}
        />
      </ConfirmDialog>
    </div>
  );
}
