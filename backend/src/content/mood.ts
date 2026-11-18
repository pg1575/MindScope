/** Mood scale and tags. The frontend reads these from GET /api/moods/options. */

export const MOOD_SCALE = [
  { value: 1, label: "Very low", emoji: "😞" },
  { value: 2, label: "Low", emoji: "🙁" },
  { value: 3, label: "Okay", emoji: "😐" },
  { value: 4, label: "Good", emoji: "🙂" },
  { value: 5, label: "Great", emoji: "😄" },
] as const;

export const MOOD_TAGS = [
  { id: "exams", label: "Exams" },
  { id: "assignments", label: "Assignments" },
  { id: "sleep", label: "Sleep" },
  { id: "friends", label: "Friends" },
  { id: "family", label: "Family" },
  { id: "health", label: "Health" },
  { id: "money", label: "Money" },
  { id: "career", label: "Career" },
  { id: "relationships", label: "Relationships" },
  { id: "exercise", label: "Exercise" },
  { id: "hobbies", label: "Hobbies" },
  { id: "other", label: "Other" },
] as const;

export const MOOD_TAG_IDS = MOOD_TAGS.map((tag) => tag.id) as [string, ...string[]];
export const MOOD_NOTE_MAX = 500;
