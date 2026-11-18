// Must be the FIRST import in every test file: configures env before src/config/env.ts loads.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-definitely-longer-than-32-characters";
process.env.BCRYPT_ROUNDS = "4"; // fast hashing in tests
process.env.RATE_LIMITS = "off";
process.env.GEMINI_API_KEY = ""; // tests never call the real Gemini API
process.env.INSIGHTS_PATH = "../data-science/output/insights.json";
