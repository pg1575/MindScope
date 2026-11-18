"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MarginNote, PasswordField, TextField } from "@/components/ui/Basics";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";
import { JournalPreview } from "@/components/auth/JournalPreview";
import styles from "../home.module.css";

/** Only allow redirects to pages on this site. */
export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    if (!password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    try {
      const { user } = await api<{ user: User }>("/auth/login", { body: { email, password } });
      setUser(user);
      router.replace(safeNext(params.get("next")));
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.details ?? {});
        setFormError(error.message);
      } else {
        setFormError("Couldn't log you in. Please try again.");
      }
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Welcome back.</MarginNote>
        <div className={styles.authLayout}>
          <section className="sheet" aria-labelledby="login-title">
            <h1 id="login-title">Log in</h1>
            <form onSubmit={submit} noValidate>
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                required
              />
              <PasswordField
                label="Password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                required
              />
              {formError ? (
                <p className="notice notice-error" role="alert">
                  {formError}
                </p>
              ) : null}
              <button type="submit" className="btn btn-primary" disabled={busy} style={{ marginTop: "var(--space-3)" }}>
                {busy ? "Logging in…" : "Log in"}
              </button>
            </form>
            <p style={{ marginTop: "var(--space-5)", marginBottom: 0 }}>
              New to MindScope? <Link href="/register">Create an account</Link>
            </p>
          </section>
          <aside className={styles.authAside}>
            <JournalPreview />
            <h2>Need to talk to someone now?</h2>
            <p>
              You don&apos;t need an account for support. Tele-MANAS is free and open 24×7: <a href="tel:14416">14416</a>.
            </p>
            <Link href="/resources#helplines">See all helplines</Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
