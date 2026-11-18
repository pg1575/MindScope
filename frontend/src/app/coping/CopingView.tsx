"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Markdown } from "@/components/coping/Markdown";
import { MoodFace } from "@/components/mood/MoodFace";
import { BreathingExercise } from "@/components/resources/Exercises";
import { StrategyCard } from "@/components/resources/StrategyCard";
import { MarginNote, PageHeader } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { ChatReply, SavedStrategy } from "@/lib/types";
import styles from "./coping.module.css";

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  reply?: ChatReply;
  savedId?: string;
}

const PROMPTS = [
  "Exams are stressing me out",
  "I can't sleep properly",
  "I'm overwhelmed by assignments",
  "I'm worried about placements",
  "I feel lonely in college",
  "Help me calm down right now",
];

const FOLLOW_UPS = ["Make it shorter", "Give me a 5-minute version", "Something I can do tonight", "Why would this help?"];

const MAX = 1000;

export function CopingView() {
  const { user } = useAuth();
  const toast = useToast();
  const saved = useApi<{ items: SavedStrategy[] }>("/coping/saved");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [usePersonal, setUsePersonal] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);
  const aiConsent = Boolean(user?.preferences.aiPersonalisation);
  const lastReply = [...messages].reverse().find((m) => m.role === "assistant")?.reply;

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const next: Message[] = [...messages, { id: Date.now(), role: "user", text: content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const { reply } = await api<{ reply: ChatReply }>("/coping/chat", {
        body: {
          messages: next.map((m) => ({ role: m.role, text: m.text })),
          personalise: aiConsent && usePersonal,
        },
      });
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", text: reply.text, reply }]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send your message.");
      setMessages((current) => current.slice(0, -1));
      setInput(content);
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  };

  const saveReply = async (message: Message) => {
    const question = [...messages].reverse().find((m) => m.role === "user" && m.id < message.id)?.text ?? "Coping ideas";
    try {
      const { saved: item } = await api<{ saved: SavedStrategy }>("/coping/saved", {
        body: { title: question.length > 60 ? `${question.slice(0, 57)}…` : question, content: message.text },
      });
      setMessages((current) => current.map((m) => (m.id === message.id ? { ...m, savedId: item.id } : m)));
      saved.setData((current) => ({ items: [item, ...(current?.items ?? [])] }));
      toast("Saved to your strategies");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't save that reply.");
    }
  };

  const removeSaved = async (item: SavedStrategy) => {
    try {
      await api(`/coping/saved/${item.id}`, { method: "DELETE" });
      saved.setData((current) => (current ? { items: current.items.filter((s) => s.id !== item.id) } : current));
      toast("Removed");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't remove that.");
    }
  };

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Messages go to Google&apos;s Gemini to write replies. Leave out names, numbers and anything identifying.</MarginNote>
        <PageHeader
          title="Coping assistant"
          intro="Describe what's on your mind and get practical, general strategies. It's not a therapist, and it won't diagnose anything."
        />

        <div className={styles.layout}>
          <section className={`sheet ${styles.chat}`} aria-label="Conversation">
            <div ref={logRef} className={styles.log} role="log" aria-live="polite" aria-relevant="additions">
              {messages.length === 0 ? (
                <div className={styles.intro}>
                  <MoodFace value={4} size={64} blink />
                  <h2>What would help right now?</h2>
                  <p className="muted">Pick a starting point or type your own. In a crisis, call Tele-MANAS on 14416 or 112.</p>
                  <div className="chips">
                    {PROMPTS.map((prompt) => (
                      <button key={prompt} type="button" className="chip" onClick={() => void send(prompt)}>
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {messages.map((message) =>
                message.role === "user" ? (
                  <div key={message.id} className={`${styles.message} ${styles.user} fade-up`}>
                    <span className="visually-hidden">You said: </span>
                    {message.text}
                  </div>
                ) : (
                  <AssistantMessage key={message.id} message={message} onSave={() => void saveReply(message)} />
                ),
              )}

              {!busy && lastReply?.type === "ai" ? (
                <div className={`chip-row ${styles.followUps}`} aria-label="Follow-up ideas">
                  {FOLLOW_UPS.map((text) => (
                    <button key={text} type="button" className="chip" onClick={() => void send(text)}>
                      {text}
                    </button>
                  ))}
                </div>
              ) : null}

              {busy ? (
                <div className={styles.thinking} role="status">
                  <MoodFace value={3.8} size={30} blink />
                  <span className={styles.dots} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="visually-hidden">Thinking about some ideas</span>
                </div>
              ) : null}
            </div>

            <form
              className={styles.composer}
              onSubmit={(event) => {
                event.preventDefault();
                void send(input);
              }}
            >
              {error ? (
                <p className="error-text" role="alert" style={{ margin: 0 }}>
                  {error}
                </p>
              ) : null}
              <label htmlFor="chat-input" className="visually-hidden">
                Your message
              </label>
              <div className={styles.composerRow}>
                <textarea
                  id="chat-input"
                  className="textarea"
                  value={input}
                  maxLength={MAX}
                  rows={2}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="For example: I have three exams next week and can't focus"
                />
                <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
                  <Icon name="send" size={18} />
                  Send
                </button>
              </div>
              <div className={styles.composerMeta}>
                {aiConsent ? (
                  <label className="cluster" style={{ gap: "var(--space-2)" }}>
                    <input type="checkbox" checked={usePersonal} onChange={(event) => setUsePersonal(event.target.checked)} />
                    Use my check-in scores to tailor replies
                  </label>
                ) : (
                  <span>
                    Replies aren&apos;t personalised. <Link href="/settings#ai">Change in Settings</Link>
                  </span>
                )}
                <span>
                  {input.length} / {MAX}
                </span>
              </div>
              {messages.length ? (
                <button type="button" className="btn btn-ghost btn-small" style={{ justifySelf: "start" }} onClick={() => setMessages([])}>
                  Start a new conversation
                </button>
              ) : null}
            </form>
          </section>

          <aside className={styles.side}>
            <section className={`sheet ${styles.calm}`} aria-labelledby="calm-title">
              <h2 id="calm-title">Need a minute first?</h2>
              <p className="small muted" style={{ margin: 0 }}>
                Breathe in for 4, out for 6. Your heart rate follows your breath.
              </p>
              <BreathingExercise pattern="breathing-exhale" compact />
            </section>
            <section className={`sheet ${styles.saved}`} aria-labelledby="saved-title">
            <h2 id="saved-title">Saved strategies</h2>
            {saved.data && !saved.data.items.length ? (
              <p className="small muted">Save replies or strategies you want to come back to. Conversations themselves aren&apos;t stored.</p>
            ) : null}
            {saved.data?.items.map((item) => (
              <div key={item.id} className={styles.savedItem}>
                <strong>{item.title}</strong>
                <details>
                  <summary className="small">Show</summary>
                  <p>{item.content}</p>
                </details>
                <div className="split">
                  <span className="muted">{formatDate(item.createdAt)}</span>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => void removeSaved(item)}>
                    <Icon name="trash" size={14} label={`Remove ${item.title}`} />
                  </button>
                </div>
              </div>
            ))}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function AssistantMessage({ message, onSave }: { message: Message; onSave: () => void }) {
  const reply = message.reply!;
  return (
    <div className={`${styles.assistantRow} fade-up`}>
      <span className={styles.avatar} aria-hidden="true">
        <MoodFace value={reply.type === "crisis" ? 2.6 : 4} size={30} animate={false} />
      </span>
      <AssistantBody message={message} onSave={onSave} />
    </div>
  );
}

function AssistantBody({ message, onSave }: { message: Message; onSave: () => void }) {
  const reply = message.reply!;
  if (reply.type === "crisis") {
    return (
      <div className={`${styles.message} ${styles.crisis}`} role="alert">
        <h3>{reply.title}</h3>
        <p>{reply.text}</p>
        <div className={styles.contacts}>
          {reply.contacts.map((contact) => (
            <div key={contact.id} className={styles.contact}>
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>
              <span>
                <strong>{contact.name}</strong>, {contact.hours}
              </span>
            </div>
          ))}
        </div>
        <p className="small">{reply.footnote}</p>
        <Link href="/support-plan" className="btn btn-secondary btn-small">
          Open my support plan
        </Link>
      </div>
    );
  }
  if (reply.type === "library") {
    return (
      <div className={`${styles.message} ${styles.assistant}`}>
        <p>{reply.text}</p>
        <div className={styles.librarySet}>
          {reply.strategies.map((strategy) => (
            <StrategyCard key={strategy.id} strategy={strategy} headingLevel={4} />
          ))}
        </div>
        <div className={styles.source}>From MindScope&apos;s strategy library</div>
      </div>
    );
  }
  return (
    <div className={`${styles.message} ${styles.assistant}`}>
      <span className="visually-hidden">Assistant: </span>
      <Markdown text={reply.text} />
      <div className={styles.source}>
        <span className="badge">
          <Icon name="sparkle" size={14} /> Gemini{reply.personalised ? ", personalised" : ""}
        </span>
        <span>General guidance, not medical advice.</span>
        <button type="button" className="btn btn-ghost btn-small" onClick={onSave} disabled={Boolean(message.savedId)}>
          <Icon name={message.savedId ? "bookmarkFilled" : "bookmark"} size={14} />
          {message.savedId ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}
