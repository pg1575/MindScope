// Adds the authenticated user's id to Express requests (set by middleware/auth.ts).
import "express-serve-static-core";

declare module "express-serve-static-core" {
  interface Request {
    userId?: string;
  }
}
