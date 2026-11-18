/**
 * Safety layer for the coping assistant. Runs BEFORE any AI call.
 *
 * - detectCrisis(): if a message suggests suicide, self-harm, abuse or danger,
 *   the app answers with helplines immediately and does not call Gemini.
 * - redactPersonalInfo(): strips emails, phone numbers and links before text
 *   leaves the server, in line with Gemini's free-tier terms ("do not submit
 *   sensitive or personal information").
 *
 * Keyword matching is a safety net, not clinical risk assessment: it can miss
 * messages and occasionally over-trigger. That limitation is documented in the
 * README and shown to students in the app.
 */

const normalise = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

const SELF_HARM: RegExp[] = [
  /\bsuicid(e|al)\b/,
  /\bkill(ing)? ?my ?self\b/,
  /\bend(ing)? (my life|it all)\b/,
  /\btake my (own )?life\b/,
  /\b(want(ed)? to|wanna|going to|gonna) die\b/,
  /\bwish i (was|were) (dead|never born)\b/,
  /\bbetter off dead\b/,
  /\b(don't|dont|do not) want to (live|be alive|exist|wake up)\b/,
  /\bno (reason|point) (to|in) (live|living|go on|going on)\b/,
  /\bself ?-?harm(ing)?\b/,
  /\b(hurt|hurting|harm|harming|cut|cutting) ?my ?self\b/,
  /\boverdos(e|ing)\b/,
  /\bhang ?my ?self\b/,
  /\bjump (off|from) (a |the |my )?(building|bridge|roof|terrace|balcony)\b/,
  // Romanised Hindi / Hinglish
  /\b(khud ?kushi|aatm ?hatya|atm ?hatya)\b/,
  /\bmar(na)? (jaana|jana|jaun|jaunga|jaungi) chaht[aei]\b/,
  /\bmarna chaht[aei]\b/,
  /\bjeena nahi chaht[aei]\b/,
  /\bzindagi khatam\b/,
];

const DANGER: RegExp[] = [
  /\b(someone|somebody|he|she|they|my \w+) (is|are|keeps|keep) (hurting|beating|hitting|abusing|threatening) me\b/,
  /\bi('m| am) not safe\b/,
  /\bsexual(ly)? (assault(ed)?|abuse(d)?|harass(ed|ment)?)\b/,
  /\braped?\b/,
  /\bbeing abused\b/,
];

export type CrisisKind = "self-harm" | "danger";

export function detectCrisis(text: string): { flagged: boolean; kind?: CrisisKind } {
  const value = normalise(text);
  if (SELF_HARM.some((pattern) => pattern.test(value))) return { flagged: true, kind: "self-harm" };
  if (DANGER.some((pattern) => pattern.test(value))) return { flagged: true, kind: "danger" };
  return { flagged: false };
}

export function redactPersonalInfo(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email removed]")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[link removed]")
    // Phone-like runs: 10+ digits, optionally separated by spaces or dashes (years like "2025 2026" are kept)
    .replace(/\+?\d[\d\s-]{8,}\d/g, (match) => (match.replace(/\D/g, "").length >= 10 ? "[number removed]" : match));
}
