"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ErrorState, Loading, MarginNote, PageHeader } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import helplineData from "@/content/helplines.json";
import { api, ApiError } from "@/lib/api";
import { formatTime, relativeDay } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { SupportPlan } from "@/lib/types";
import styles from "./support-plan.module.css";

type ListKey = "warningSigns" | "copingSteps" | "distractions" | "reasons";

const SECTIONS: { key: ListKey; title: string; help: string; placeholder: string }[] = [
  {
    key: "warningSigns",
    title: "Signs a hard moment is starting",
    help: "Thoughts, feelings or habits that tell you things are getting heavy.",
    placeholder: "e.g. Skipping meals, staying in bed, snapping at friends",
  },
  {
    key: "copingSteps",
    title: "Things I can do on my own",
    help: "Small things that calm you or take the edge off, even a little.",
    placeholder: "e.g. Box breathing, a walk to the canteen, a hot shower",
  },
  {
    key: "distractions",
    title: "People and places that take my mind off things",
    help: "Somewhere to go or someone to be around, without needing to talk about it.",
    placeholder: "e.g. The library reading room, chai with my roommate",
  },
  {
    key: "reasons",
    title: "What matters to me",
    help: "People, plans and things you care about. Worth reading when everything feels flat.",
    placeholder: "e.g. My family, my dog, finishing my degree",
  },
];

const MAX_ITEMS = 8;
const PROFESSIONALS = helplineData.helplines.filter((h) => ["tele-manas", "icall", "emergency"].includes(h.id));

export function SupportPlanView() {
  const { data, error, loading, reload } = useApi<{ plan: SupportPlan }>("/support-plan");
  const [plan, setPlan] = useState<SupportPlan | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (data && !plan) {
      setPlan(data.plan);
      setSavedAt(data.plan.updatedAt);
    }
  }, [data, plan]);

  // Autosave shortly after each change.
  useEffect(() => {
    if (!plan || !dirty.current) return;
    setStatus("saving");
    const timer = window.setTimeout(async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { updatedAt, ...body } = plan;
        const { plan: saved } = await api<{ plan: SupportPlan }>("/support-plan", { method: "PUT", body });
        setSavedAt(saved.updatedAt);
        setStatus("saved");
        dirty.current = false;
      } catch (err) {
        setSaveError(err instanceof ApiError ? err.message : "Couldn't save your plan.");
        setStatus("error");
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [plan]);

  const update = (next: SupportPlan) => {
    dirty.current = true;
    setPlan(next);
  };

  if (loading && !plan) return <div className="page"><Loading label="Loading your plan…" /></div>;
  if (error && !plan) return <div className="page"><ErrorState message={error.message} onRetry={reload} /></div>;
  if (!plan) return null;

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Private to you. Make it on a calmer day, use it on a harder one.</MarginNote>
        <PageHeader
          title="My support plan"
          intro="A short, personal plan for tough moments: what to notice, what helps, and who to reach out to."
          actions={
            <button type="button" className="btn btn-secondary noPrint" onClick={() => window.print()}>
              <Icon name="download" size={18} /> Print or save as PDF
            </button>
          }
        />

        <section className={`sheet sheet-ruled ${styles.intro} ${styles.noPrint}`} aria-label="About this plan">
          <p>
            When things feel heavy it&apos;s hard to think clearly, so a plan you write now gives you steps to follow later. Keep
            it short and in your own words. You can change it any time.
          </p>
          <p className={styles.status} role="status" aria-live="polite">
            {status === "saving" ? (
              <>
                <span className="spinner" aria-hidden="true" /> Saving…
              </>
            ) : status === "error" ? (
              <span className="error-text">{saveError}</span>
            ) : savedAt ? (
              <>
                <Icon name="check" size={16} /> Saved {relativeDay(savedAt)} at {formatTime(savedAt)}
              </>
            ) : (
              "Changes save automatically."
            )}
          </p>
        </section>

        <ol className={styles.steps}>
          <ListSection section={SECTIONS[0]} items={plan.warningSigns} onChange={(items) => update({ ...plan, warningSigns: items })} />
          <ListSection section={SECTIONS[1]} items={plan.copingSteps} onChange={(items) => update({ ...plan, copingSteps: items })} />
          <ListSection section={SECTIONS[2]} items={plan.distractions} onChange={(items) => update({ ...plan, distractions: items })} />
          <ContactsSection contacts={plan.contacts} onChange={(contacts) => update({ ...plan, contacts })} />
          <li className={`sheet ${styles.step}`}>
            <h2>Professional support</h2>
            <p className={styles.help}>Free, trained people to talk to. You don&apos;t need to be in crisis to call.</p>
            <div className={styles.pros}>
              {PROFESSIONALS.map((line) => (
                <div key={line.id} className={styles.pro}>
                  <a href={`tel:${line.phone.replace(/[^\d+]/g, "")}`}>{line.phone}</a>
                  <span>
                    <strong>{line.name}</strong>, {line.hours}
                  </span>
                </div>
              ))}
              <div className={styles.pro}>
                <strong>Bennett University Wellness Centre</strong>
                <span>on campus: ask about a counselling appointment</span>
              </div>
            </div>
          </li>
          <ListSection section={SECTIONS[3]} items={plan.reasons} onChange={(items) => update({ ...plan, reasons: items })} />
        </ol>

        <details className={`${styles.why} ${styles.noPrint}`}>
          <summary>Why a plan like this helps</summary>
          <p>
            This plan follows the structure of safety planning (Stanley &amp; Brown): noticing warning signs, coping on your own,
            people and places that help, people to ask, and professional contacts. A meta-analysis found safety-planning-type
            interventions reduced suicidal behaviour (Nuij et al., 2021, British Journal of Psychiatry). MindScope&apos;s version is
            for self-help and reflection. A counsellor can help you build on it.
          </p>
        </details>
      </div>
    </div>
  );
}

function ListSection({
  section,
  items,
  onChange,
}: {
  section: (typeof SECTIONS)[number];
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const add = (event: FormEvent) => {
    event.preventDefault();
    const value = draft.trim();
    if (!value || items.length >= MAX_ITEMS || items.includes(value)) return;
    onChange([...items, value]);
    setDraft("");
  };
  const inputId = `add-${section.key}`;
  return (
    <li className={`sheet ${styles.step}`}>
      <h2 id={`${inputId}-title`}>{section.title}</h2>
      <p className={styles.help}>{section.help}</p>
      {items.length ? (
        <ul className={styles.items} aria-labelledby={`${inputId}-title`}>
          {items.map((item) => (
            <li key={item} className={styles.item}>
              {item}
              <button type="button" className={`${styles.remove} ${styles.noPrint}`} onClick={() => onChange(items.filter((i) => i !== item))}>
                <Icon name="close" size={14} label={`Remove ${item}`} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <form className={`${styles.adder} ${styles.noPrint}`} onSubmit={add}>
        <label htmlFor={inputId} className="visually-hidden">
          Add to: {section.title}
        </label>
        <input
          id={inputId}
          className="input"
          value={draft}
          maxLength={140}
          placeholder={items.length >= MAX_ITEMS ? "This section is full" : section.placeholder}
          disabled={items.length >= MAX_ITEMS}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="btn btn-secondary btn-small" disabled={!draft.trim() || items.length >= MAX_ITEMS}>
          <Icon name="plus" size={16} /> Add
        </button>
      </form>
    </li>
  );
}

function ContactsSection({ contacts, onChange }: { contacts: SupportPlan["contacts"]; onChange: (contacts: SupportPlan["contacts"]) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState("");
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setProblem("Add a name.");
    if (phone && !/^[+\d\s()-]*$/.test(phone)) return setProblem("Phone numbers can only contain digits, spaces, +, - and brackets.");
    if (contacts.length >= 6) return setProblem("Up to 6 contacts.");
    onChange([...contacts, { name: name.trim(), phone: phone.trim() }]);
    setName("");
    setPhone("");
    setProblem("");
  };
  return (
    <li className={`sheet ${styles.step}`}>
      <h2>People I can ask for help</h2>
      <p className={styles.help}>Friends, family, a mentor or a senior. Stored only in your account.</p>
      {contacts.length ? (
        <div className={styles.contacts}>
          {contacts.map((contact, index) => (
            <div key={`${contact.name}-${index}`} className={styles.contact}>
              <span>
                <strong>{contact.name}</strong>
                {contact.phone ? (
                  <>
                    {" "}
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>
                  </>
                ) : null}
              </span>
              <button type="button" className={`${styles.remove} ${styles.noPrint}`} onClick={() => onChange(contacts.filter((_, i) => i !== index))}>
                <Icon name="close" size={14} label={`Remove ${contact.name}`} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      <form className={`${styles.contactAdder} ${styles.noPrint}`} onSubmit={add}>
        <label className="visually-hidden" htmlFor="contact-name">
          Contact name
        </label>
        <input id="contact-name" className="input" placeholder="Name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <label className="visually-hidden" htmlFor="contact-phone">
          Phone number (optional)
        </label>
        <input id="contact-phone" className="input" placeholder="Phone (optional)" inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button type="submit" className="btn btn-secondary btn-small">
          <Icon name="plus" size={16} /> Add
        </button>
      </form>
      {problem ? <p className="error-text">{problem}</p> : null}
    </li>
  );
}
