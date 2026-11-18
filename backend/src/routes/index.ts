/**
 * API route map. Every route is listed here so you can see the whole API at a
 * glance; the README's "API reference" table mirrors this file.
 *
 * Public routes: health, insights, resources, assessment definitions, mood options,
 * resource-click metric. Everything else requires a session (requireAuth).
 */
import { Router } from "express";
import * as assessments from "../controllers/assessments.controller";
import * as auth from "../controllers/auth.controller";
import * as misc from "../controllers/misc.controller";
import * as moods from "../controllers/moods.controller";
import * as supportPlan from "../controllers/supportPlan.controller";
import * as users from "../controllers/users.controller";
import { requireAuth } from "../middleware/auth";
import type { Limiters } from "../middleware/rateLimiters";

export function createApiRouter(limits: Limiters): Router {
  const api = Router();

  // System
  api.get("/health", misc.health);

  // Authentication (FR-1)
  api.post("/auth/register", limits.register, auth.register);
  api.post("/auth/login", limits.login, auth.login);
  api.post("/auth/logout", auth.logout);
  api.get("/auth/me", requireAuth, auth.me);
  api.get("/auth/session", auth.session);

  // Profile, privacy and data rights (NFR-2)
  api.get("/users/me", requireAuth, users.getMe);
  api.patch("/users/me", requireAuth, users.updateMe);
  api.patch("/users/me/password", requireAuth, limits.login, users.changePassword);
  api.get("/users/me/export", requireAuth, users.exportMe);
  api.delete("/users/me", requireAuth, users.deleteMe);

  // Self-assessments (FR-2). /results routes come before /:type so they aren't read as a type.
  api.get("/assessments", assessments.listDefinitions);
  api.get("/assessments/results", requireAuth, assessments.listResults);
  api.get("/assessments/results/:id", requireAuth, assessments.getResult);
  api.delete("/assessments/results/:id", requireAuth, assessments.deleteResult);
  api.get("/assessments/:type", assessments.getDefinition);
  api.post("/assessments/:type/submit", requireAuth, assessments.submit);

  // Mood tracking (FR-3)
  api.get("/moods/options", moods.options);
  api.get("/moods", requireAuth, moods.list);
  api.post("/moods", requireAuth, moods.create);
  api.patch("/moods/:id", requireAuth, moods.update);
  api.delete("/moods/:id", requireAuth, moods.remove);

  // Dashboard and recommendations (FR-5)
  api.get("/dashboard", requireAuth, misc.dashboard);
  api.get("/recommendations", requireAuth, misc.recommendations);
  api.post("/recommendations/ai", requireAuth, limits.ai, misc.aiRecommendations);

  // Public-dataset insights (FR-4), kept separate from personal data (G3)
  api.get("/insights", misc.insights);

  // Coping support and resources (FR-6)
  api.get("/resources", misc.resources);
  api.post("/coping/chat", requireAuth, limits.ai, misc.chat);
  api.get("/coping/saved", requireAuth, misc.listSaved);
  api.post("/coping/saved", requireAuth, misc.saveStrategy);
  api.delete("/coping/saved/:id", requireAuth, misc.deleteSaved);

  // Personal support plan for tough moments (private; included in export and deletion)
  api.get("/support-plan", requireAuth, supportPlan.get);
  api.put("/support-plan", requireAuth, supportPlan.save);

  // Anonymous impact metrics and feedback (SDG measurable impact, usability testing)
  api.post("/metrics/resource-click", limits.publicWrite, misc.resourceClick);
  api.post("/feedback", requireAuth, limits.publicWrite, misc.feedback);

  return api;
}
