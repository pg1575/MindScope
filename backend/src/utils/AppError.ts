/**
 * An error the API can show to the user. Anything that is *not* an AppError is
 * treated as unexpected and reported as a generic 500 (see middleware/errorHandler.ts).
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(message: string, details?: Record<string, string>) {
    return new AppError(400, "VALIDATION_ERROR", message, details);
  }
  static unauthenticated(message = "Please log in to continue.") {
    return new AppError(401, "UNAUTHENTICATED", message);
  }
  static forbidden(message: string) {
    return new AppError(403, "FORBIDDEN", message);
  }
  static notFound(message = "We couldn't find that.") {
    return new AppError(404, "NOT_FOUND", message);
  }
  static conflict(message: string) {
    return new AppError(409, "CONFLICT", message);
  }
}
