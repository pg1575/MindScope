/**
 * Request validation (NFR-2: server-side input validation). One schema per
 * endpoint input; controllers call parseOrThrow(schema, req.body | req.query).
 */
import { z } from "zod";
import { MOOD_NOTE_MAX, MOOD_TAG_IDS } from "../content/mood";
import { ASSESSMENT_TYPES } from "../models";
import { DEFAULT_TIME_ZONE, isValidTimeZone } from "../utils/dates";

const email = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
  z.email("Enter a valid email address.").max(254, "That email address is too long."),
);

export const passwordRule = z
  .string({ error: "Enter a password." })
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

const name = z
  .string({ error: "Enter your name." })
  .trim()
  .min(1, "Enter your name.")
  .max(60, "Keep your name under 60 characters.");

export const registerSchema = z.object({
  name,
  email,
  password: passwordRule,
  acceptTerms: z.literal(true, { error: "Please confirm you understand MindScope isn't a diagnostic or emergency service." }),
  confirmAge: z.literal(true, { error: "MindScope is for students aged 18 or over." }),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: "Enter your password." }).min(1, "Enter your password.").max(200),
});

export const updateProfileSchema = z
  .object({
    name: name.optional(),
    preferences: z.object({ aiPersonalisation: z.boolean() }).partial().optional(),
  })
  .strict();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: passwordRule,
});

export const deleteAccountSchema = z.object({
  password: z.string({ error: "Enter your password to confirm." }).min(1, "Enter your password to confirm.").max(200),
});

export const submitAssessmentSchema = z.object({
  answers: z.array(z.number().int("Answers must be whole numbers.")).min(1).max(50),
});

export const resultsQuerySchema = z.object({
  type: z.enum(ASSESSMENT_TYPES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const tags = z
  .array(z.enum(MOOD_TAG_IDS, { error: "Unknown tag." }))
  .max(5, "Pick up to 5 tags.")
  .refine((list) => new Set(list).size === list.length, "Each tag can only be used once.");

const loggedAt = z.coerce
  .date({ error: "Enter a valid date and time." })
  .refine((date) => date.getTime() <= Date.now() + 5 * 60_000, "That time is in the future.")
  .refine((date) => date.getTime() >= Date.now() - 366 * 86_400_000, "That date is more than a year ago.");

export const createMoodSchema = z.object({
  mood: z.number({ error: "Choose how you're feeling." }).int().min(1, "Choose a mood from 1 to 5.").max(5, "Choose a mood from 1 to 5."),
  tags: tags.default([]),
  note: z.string().trim().max(MOOD_NOTE_MAX, `Keep notes under ${MOOD_NOTE_MAX} characters.`).default(""),
  loggedAt: loggedAt.optional(),
});

export const updateMoodSchema = z
  .object({
    mood: z.number().int().min(1).max(5).optional(),
    tags: tags.optional(),
    note: z.string().trim().max(MOOD_NOTE_MAX).optional(),
    loggedAt: loggedAt.optional(),
  })
  .refine((patch) => Object.values(patch).some((value) => value !== undefined), "Nothing to update.");

export const moodQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(366).default(30),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export const dashboardQuerySchema = z.object({
  days: z.coerce.number().int().min(7).max(90).default(30),
  tz: z.string().max(64).refine(isValidTimeZone, "Unknown time zone.").default(DEFAULT_TIME_ZONE),
});

export const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().trim().min(1, "Messages can't be empty.").max(4000),
      }),
    )
    .min(1)
    .max(30)
    .refine(
      (messages) => messages[messages.length - 1].role !== "user" || messages[messages.length - 1].text.length <= 1000,
      "Keep your message under 1,000 characters.",
    ),
  personalise: z.boolean().default(false),
});

export const saveStrategySchema = z.union([
  z.object({ strategyId: z.string().min(1).max(60) }).strict(),
  z.object({ title: z.string().trim().min(1).max(120), content: z.string().trim().min(1).max(4000) }).strict(),
]);

export const resourceClickSchema = z.object({ resourceId: z.string().min(1).max(60) });

export const feedbackSchema = z.object({
  usefulness: z.number().int().min(1).max(5),
  easeOfUse: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(""),
  page: z.string().trim().max(60).default(""),
});

/** MongoDB ids in URLs. Invalid ids are reported as "not found", like missing records. */
export const objectId = z.string().regex(/^[a-f\d]{24}$/i);

const planItem = z.string().trim().min(1, "Items can't be empty.").max(140, "Keep each item under 140 characters.");
const planList = z.array(planItem).max(8, "Up to 8 items per section.");

export const supportPlanSchema = z
  .object({
    warningSigns: planList.default([]),
    copingSteps: planList.default([]),
    distractions: planList.default([]),
    contacts: z
      .array(
        z.object({
          name: z.string().trim().min(1, "Add a name for each contact.").max(60, "Keep names under 60 characters."),
          phone: z
            .string()
            .trim()
            .max(20, "Phone numbers can be up to 20 characters.")
            .regex(/^[+\d\s()-]*$/, "Phone numbers can only contain digits, spaces, +, - and brackets.")
            .default(""),
        }),
      )
      .max(6, "Up to 6 contacts.")
      .default([]),
    reasons: planList.default([]),
  })
  .strict();
