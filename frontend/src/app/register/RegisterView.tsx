"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MoodFace } from "@/components/mood/MoodFace";
import { moodLabel } from "@/components/mood/MoodPicker";
import { MarginNote, PasswordField, TextField } from "@/components/ui/Basics";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { announceMoodLogged } from "@/lib/events";
import type { User } from "@/lib/types";
import { JournalPreview } from "@/components/auth/JournalPreview";
import styles from "../home.module.css";

function passwordProblem(password: string): string | undefined {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(password)) return "Include at least one letter.";
  if (!/\d/.test(password)) return "Include at least one number.";
  return undefined;
}

export function RegisterView() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const { setUser } = useAuth();
  const pendingMood = Number(params.get("mood"));
  const hasMood = Number.isInteger(pendingMood) && pendingMood >= 1 && pendingMood <= 5;

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmAge: false, acceptTerms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter a valid email address.";
    const pw = passwordProblem(form.password);
    if (pw) next.password = pw;
    if (!form.confirmAge) next.confirmAge = "MindScope is for students aged 18 or over.";
    if (!form.acceptTerms) next.acceptTerms = "Please confirm you understand what MindScope is for.";
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const { user } = await api<{ user: User }>("/auth/register", { body: form });
      setUser(user);
      if (hasMood) {
        await api("/moods", { body: { mood: pendingMood } }).catch(() => undefined);
        announceMoodLogged();
        toast("Account created and your first mood logged");
      } else {
        toast("Welcome to MindScope");
      }
      router.replace("/dashboard");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.details ?? {});
        setFormError(error.message);
      } else {
        setFormError("Couldn't create your account. Please try again.");
      }
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Takes under a minute.</MarginNote>
        <div className={styles.authLayout}>
          <section className="sheet" aria-labelledby="register-title">
            <h1 id="register-title">Create your account</h1>
            {hasMood ? (
              <div className="notice" style={{ display: "flex", gap: "var(--space-3)", alignItems: "center", marginBottom: "var(--space-4)" }}>
                <MoodFace value={pendingMood} size={44} />
                <p style={{ margin: 0 }}>
                  We&apos;ll log your mood as <strong>{moodLabel(pendingMood)}</strong> once your account is ready.
                </p>
              </div>
            ) : null}
            <form onSubmit={submit} noValidate>
              <TextField
                label="Name"
                hint="A first name or nickname is fine."
                autoComplete="given-name"
                value={form.name}
                onChange={(e) => update({ name: e.target.value })}
                error={errors.name}
                maxLength={60}
              />
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => update({ email: e.target.value })}
                error={errors.email}
              />
              <PasswordField
                label="Password"
                hint="At least 8 characters, with a letter and a number."
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => update({ password: e.target.value })}
                error={errors.password}
                maxLength={72}
              />
              <div className="check">
                <input id="confirmAge" type="checkbox" checked={form.confirmAge} onChange={(e) => update({ confirmAge: e.target.checked })} />
                <label htmlFor="confirmAge">I&apos;m 18 or older.</label>
              </div>
              {errors.confirmAge ? <p className="error-text">{errors.confirmAge}</p> : null}
              <div className="check">
                <input id="acceptTerms" type="checkbox" checked={form.acceptTerms} onChange={(e) => update({ acceptTerms: e.target.checked })} />
                <label htmlFor="acceptTerms">
                  I understand MindScope supports awareness and self-reflection. It doesn&apos;t diagnose anything and isn&apos;t an
                  emergency service.
                </label>
              </div>
              {errors.acceptTerms ? <p className="error-text">{errors.acceptTerms}</p> : null}
              {formError ? (
                <p className="notice notice-error" role="alert">
                  {formError}
                </p>
              ) : null}
              <button type="submit" className="btn btn-primary" disabled={busy} style={{ marginTop: "var(--space-3)" }}>
                {busy ? "Creating your account…" : "Create account"}
              </button>
            </form>
            <p style={{ marginTop: "var(--space-5)", marginBottom: 0 }}>
              Already have an account? <Link href="/login">Log in</Link>
            </p>
          </section>
          <aside className={styles.authAside}>
            <JournalPreview />
            <h2>What we keep, and what we don&apos;t</h2>
            <p>We store your name, email, check-in results and mood entries so you can see your own trends. Nobody else can see them.</p>
            <p>You can download or permanently delete everything from Settings at any time.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
