"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Icon } from "../ui/Icon";
import styles from "./layout.module.css";
import { LogoMark } from "./Logo";
import { QuickMood } from "./QuickMood";

const PRIVATE_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/check-ins", label: "Check-ins" },
  { href: "/mood", label: "Mood" },
  { href: "/insights", label: "Insights" },
  { href: "/coping", label: "Coping" },
  { href: "/resources", label: "Resources" },
];

const PUBLIC_LINKS = [
  { href: "/insights", label: "Insights" },
  { href: "/resources", label: "Resources" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user, status, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const links = status === "authenticated" ? PRIVATE_LINKS : status === "anonymous" ? PUBLIC_LINKS : [];
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link href={user ? "/dashboard" : "/"} className={styles.logo} aria-label="MindScope home">
          <LogoMark />
          MindScope
        </Link>

        <nav className={styles.nav} aria-label="Main">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={styles.navLink} aria-current={isCurrent(link.href) ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className={styles.right}>
          {status === "authenticated" ? <QuickMood /> : null}
          <Link href="/resources#helplines" className={styles.help}>
            <Icon name="lifebuoy" size={18} />
            <span className={styles.helpLong}>Get help now</span>
            <span className={styles.helpShort}>Help</span>
          </Link>

          {status === "authenticated" && user ? (
            <div className={`${styles.account} ${styles.desktopOnly}`} ref={menuRef}>
              <button
                type="button"
                className={styles.accountButton}
                aria-expanded={menuOpen}
                aria-haspopup="true"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className={styles.avatar} aria-hidden="true">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="visually-hidden">Account menu for</span>
                {user.name.split(" ")[0]}
                <Icon name="chevronDown" size={16} />
              </button>
              {menuOpen ? (
                <div className={styles.menu}>
                  <Link href="/support-plan">My support plan</Link>
                  <Link href="/settings">Settings and privacy</Link>
                  <Link href="/feedback">Give feedback</Link>
                  <button type="button" onClick={() => void logout()}>
                    Log out
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {status === "anonymous" ? (
            <div className={`cluster ${styles.desktopOnly}`}>
              <Link href="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary btn-small">
                Sign up
              </Link>
            </div>
          ) : null}

          <button
            type="button"
            className={styles.menuToggle}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileOpen((open) => !open)}
          >
            <Icon name={mobileOpen ? "close" : "menu"} label={mobileOpen ? "Close menu" : "Open menu"} />
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav id="mobile-nav" className={styles.mobilePanel} aria-label="Main">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={styles.navLink} aria-current={isCurrent(link.href) ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
          {status === "authenticated" ? (
            <>
              <Link href="/support-plan" className={styles.navLink}>
                My support plan
              </Link>
              <Link href="/settings" className={styles.navLink}>
                Settings and privacy
              </Link>
              <Link href="/feedback" className={styles.navLink}>
                Give feedback
              </Link>
              <button type="button" className="btn btn-secondary" onClick={() => void logout()}>
                Log out
              </button>
            </>
          ) : (
            <div className="cluster" style={{ marginTop: "var(--space-3)" }}>
              <Link href="/login" className="btn btn-secondary">
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary">
                Sign up
              </Link>
            </div>
          )}
        </nav>
      ) : null}
    </header>
  );
}
