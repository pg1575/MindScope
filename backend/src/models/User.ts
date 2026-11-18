import { Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // bcrypt hash; never selected unless a query asks for it explicitly with .select("+passwordHash")
    passwordHash: { type: String, required: true, select: false },
    preferences: {
      // Opt-in: share de-identified check-in scores with Gemini to personalise suggestions.
      aiPersonalisation: { type: Boolean, default: false },
    },
    consentAcceptedAt: { type: Date, required: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

export const User = model("User", userSchema);
export type UserDocument = ReturnType<(typeof User)["hydrate"]>;
