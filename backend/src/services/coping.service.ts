/**
 * Coping assistant (FR-6 + Gemini). Order of operations for every message:
 *   1. crisis check  -> helplines, no AI call
 *   2. AI configured? -> otherwise curated library
 *   3. optional de-identified personalisation (student opted in)
 *   4. Gemini (primary -> fallback model)  -> otherwise curated library
 */
import { getStrategy, matchStrategies } from "../content/strategies";
import { HELPLINES } from "../content/resources";
import { SavedStrategy, User } from "../models";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";
import { AiBlockedError, getAiClient } from "./ai/client";
import { buildPersonalContext } from "./ai/context";
import { COPING_SYSTEM_PROMPT } from "./ai/prompts";
import { CrisisKind, detectCrisis, redactPersonalInfo } from "./ai/safety";
import { METRIC_KEYS, track } from "./metrics.service";
import { toStrategyDTO } from "./strategyDto";

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const CRISIS_COPY: Record<CrisisKind, { title: string; message: string; contactIds: string[] }> = {
  "self-harm": {
    title: "You don't have to carry this alone",
    message:
      "It sounds like you're going through something really painful, and I'm glad you said it. Please talk to someone right now. A trained counsellor is available any time, for free.",
    contactIds: ["tele-manas", "emergency", "vandrevala"],
  },
  danger: {
    title: "Your safety comes first",
    message:
      "It sounds like you might not be safe. If you're in immediate danger, call 112. You can also talk to a trained counsellor at any time.",
    contactIds: ["emergency", "tele-manas", "anti-ragging"],
  },
};

function crisisResponse(kind: CrisisKind) {
  const copy = CRISIS_COPY[kind];
  return {
    type: "crisis" as const,
    title: copy.title,
    text: copy.message,
    contacts: copy.contactIds
      .map((id) => HELPLINES.helplines.find((h) => h.id === id))
      .filter(Boolean)
      .map((h) => ({ id: h!.id, name: h!.name, phone: h!.phone, hours: h!.hours })),
    footnote:
      "If I've misunderstood and you're safe right now, I'm glad. You can keep chatting below, and you can reach out to someone you trust whenever you need to.",
  };
}

type LibraryReason = "not-configured" | "unavailable" | "blocked";

function libraryResponse(text: string, reason: LibraryReason) {
  const intro: Record<LibraryReason, string> = {
    "not-configured": "Here are a few strategies from MindScope's library that match what you wrote.",
    unavailable:
      "The AI assistant is busy right now, so here are a few strategies from MindScope's library that match what you wrote.",
    blocked:
      "I can't respond to that one, but these strategies might help. If you're going through something serious, please talk to someone you trust or call Tele-MANAS on 14416.",
  };
  return {
    type: "library" as const,
    reason,
    text: intro[reason],
    strategies: matchStrategies(text).map(toStrategyDTO),
  };
}

export async function chat(userId: string, input: { messages: ChatMessage[]; personalise: boolean }) {
  track(METRIC_KEYS.copingRequest);
  const last = input.messages[input.messages.length - 1];
  if (!last || last.role !== "user") throw AppError.badRequest("The last message must be from you.");

  const crisis = detectCrisis(last.text);
  if (crisis.flagged && crisis.kind) {
    track(METRIC_KEYS.copingSafetyResponse);
    return crisisResponse(crisis.kind);
  }

  const ai = getAiClient();
  if (!ai.configured) return libraryResponse(last.text, "not-configured");

  let systemInstruction = COPING_SYSTEM_PROMPT;
  let personalised = false;
  if (input.personalise) {
    const user = await User.findById(userId).select("preferences");
    if (user?.preferences?.aiPersonalisation) {
      const context = await buildPersonalContext(userId);
      if (context.hasData) {
        systemInstruction += `\n\n${context.text}`;
        personalised = true;
      }
    }
  }

  // Gemini expects the conversation to start with a user turn; keep the last 12 turns.
  const recent = input.messages.slice(-12);
  while (recent.length && recent[0].role !== "user") recent.shift();
  const messages = recent.map((m) => ({
    role: m.role === "assistant" ? ("model" as const) : ("user" as const),
    text: redactPersonalInfo(m.text),
  }));

  try {
    const reply = await ai.generate({ systemInstruction, messages, temperature: 0.6 });
    return { type: "ai" as const, text: reply.text, model: reply.model, personalised };
  } catch (error) {
    track(METRIC_KEYS.aiFallback);
    logger.warn(`Coping assistant fell back to the library: ${(error as Error).message}`);
    return libraryResponse(last.text, error instanceof AiBlockedError ? "blocked" : "unavailable");
  }
}

// Saved strategies ("saved insights" in the architecture diagram) ---------------------------------

function toSavedDTO(doc: InstanceType<typeof SavedStrategy>) {
  return {
    id: doc.id as string,
    kind: doc.kind,
    strategyId: doc.strategyId ?? null,
    title: doc.title,
    content: doc.content,
    createdAt: (doc.get("createdAt") as Date).toISOString(),
  };
}

export async function listSaved(userId: string) {
  const docs = await SavedStrategy.find({ user: userId }).sort({ createdAt: -1 }).limit(100);
  return docs.map(toSavedDTO);
}

export async function saveLibraryStrategy(userId: string, strategyId: string) {
  const strategy = getStrategy(strategyId);
  if (!strategy) throw AppError.notFound("That strategy doesn't exist.");
  const existing = await SavedStrategy.findOne({ user: userId, kind: "library", strategyId });
  if (existing) return toSavedDTO(existing);
  const doc = await SavedStrategy.create({
    user: userId,
    kind: "library",
    strategyId,
    title: strategy.title,
    content: [strategy.summary, ...strategy.steps.map((step) => `- ${step}`)].join("\n"),
  });
  return toSavedDTO(doc);
}

export async function saveAssistantReply(userId: string, input: { title: string; content: string }) {
  const doc = await SavedStrategy.create({ user: userId, kind: "assistant", title: input.title, content: input.content });
  return toSavedDTO(doc);
}

export async function deleteSaved(userId: string, id: string) {
  const { deletedCount } = await SavedStrategy.deleteOne({ _id: id, user: userId });
  if (!deletedCount) throw AppError.notFound("We couldn't find that saved strategy.");
}
