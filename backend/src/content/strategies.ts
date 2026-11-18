/**
 * Coping-strategy library (original MindScope content).
 *
 * Used by: the Resources page, rule-based recommendations, assessment results,
 * and the coping assistant's offline fallback. To add a strategy, append an
 * object below; it appears everywhere automatically. Keep the language plain,
 * practical and non-clinical, and never suggest anything that involves pain
 * or physical shock (e.g. ice or cold water).
 */

export type StrategyCategory = "calm-body" | "calm-mind" | "sleep" | "study" | "connection" | "self-kindness";

export interface Strategy {
  id: string;
  title: string;
  category: StrategyCategory;
  minutes: number;
  summary: string;
  steps: string[];
  whyItHelps: string;
  /** Words that make this strategy a good match for a free-text request (offline fallback). */
  keywords: string[];
  interactive?: "breathing-box" | "breathing-exhale" | "grounding";
}

export const STRATEGY_CATEGORIES: { id: StrategyCategory; label: string }[] = [
  { id: "calm-body", label: "Calm your body" },
  { id: "calm-mind", label: "Settle your mind" },
  { id: "sleep", label: "Sleep" },
  { id: "study", label: "Study and time" },
  { id: "connection", label: "Connection" },
  { id: "self-kindness", label: "Self-kindness" },
];

export const STRATEGIES: Strategy[] = [
  {
    id: "box-breathing",
    title: "Box breathing",
    category: "calm-body",
    minutes: 2,
    summary: "Slow, even breaths in four equal counts to steady your body when stress spikes.",
    steps: [
      "Sit comfortably and let your shoulders drop.",
      "Breathe in through your nose for a count of 4.",
      "Hold gently for 4.",
      "Breathe out slowly for 4.",
      "Hold for 4, then repeat for about two minutes.",
    ],
    whyItHelps:
      "Slower, regular breathing helps your body ease out of 'alarm mode', which makes racing thoughts easier to manage.",
    keywords: ["anxious", "anxiety", "panic", "nervous", "calm", "overwhelmed", "tense", "racing", "exam", "presentation"],
    interactive: "breathing-box",
  },
  {
    id: "longer-exhale",
    title: "Longer out-breath",
    category: "calm-body",
    minutes: 2,
    summary: "Breathe out for longer than you breathe in to slow things down.",
    steps: [
      "Breathe in gently through your nose for a count of 4.",
      "Breathe out slowly through your mouth for a count of 6.",
      "Keep it comfortable; don't force the breath.",
      "Repeat for six to ten rounds.",
    ],
    whyItHelps: "A longer out-breath is one of the simplest ways to signal to your body that it can slow down.",
    keywords: ["calm", "heart", "breathe", "breathing", "panic", "stressed", "angry"],
    interactive: "breathing-exhale",
  },
  {
    id: "grounding-54321",
    title: "5-4-3-2-1 grounding",
    category: "calm-mind",
    minutes: 3,
    summary: "Use your senses to bring your attention back to the present moment.",
    steps: [
      "Name five things you can see.",
      "Name four things you can feel, like your feet on the floor or the chair under you.",
      "Name three things you can hear.",
      "Name two things you can smell, or two smells you like.",
      "Name one thing you can taste, or one kind thing you can say to yourself.",
    ],
    whyItHelps: "Focusing on your senses pulls your attention away from a worry spiral and into the here and now.",
    keywords: ["spiral", "overthinking", "panic", "anxious", "present", "ground", "zoning", "overwhelmed"],
    interactive: "grounding",
  },
  {
    id: "muscle-release",
    title: "Quick muscle release",
    category: "calm-body",
    minutes: 5,
    summary: "Gently tense and release muscle groups to let go of physical stress.",
    steps: [
      "Starting with your hands, tense the muscles gently for about five seconds: firm, never painful.",
      "Release and notice the difference for about ten seconds.",
      "Move through your shoulders, face, stomach and legs in the same way.",
      "Finish with three slow breaths.",
    ],
    whyItHelps: "Noticing the contrast between tension and release helps your body learn what 'relaxed' feels like.",
    keywords: ["tense", "tension", "headache", "shoulders", "body", "relax", "tight"],
  },
  {
    id: "worry-time",
    title: "Scheduled worry time",
    category: "calm-mind",
    minutes: 15,
    summary: "Give worries a set time each day so they take up less of the rest of it.",
    steps: [
      "Pick a 15-minute slot each day, not right before bed.",
      "When a worry pops up, jot it down and tell yourself you'll think about it at worry time.",
      "At worry time, go through the list: is there something I can do about this?",
      "If yes, write down the next step. If not, practise letting it go for today.",
      "When the time is up, stop and do something else.",
    ],
    whyItHelps: "Postponing worries gives you more say over when you think about them.",
    keywords: ["worry", "worried", "overthinking", "thoughts", "mind", "future", "can't stop"],
  },
  {
    id: "thought-reframe",
    title: "Balance an unhelpful thought",
    category: "calm-mind",
    minutes: 10,
    summary: "Check a harsh or all-or-nothing thought against the evidence.",
    steps: [
      "Write down the thought that's bothering you, for example: 'I'm going to fail everything.'",
      "List the evidence for it, and the evidence against it.",
      "Ask: what would I say to a friend who thought this?",
      "Write a more balanced version, such as: 'This exam is hard, but I've passed hard ones before and I have three days to prepare.'",
      "Notice how you feel after reading the balanced version.",
    ],
    whyItHelps: "Stress often comes with all-or-nothing thinking. Testing thoughts against evidence makes them less powerful.",
    keywords: ["fail", "failure", "useless", "stupid", "never", "always", "confidence", "self-esteem", "negative"],
  },
  {
    id: "focus-sprints",
    title: "Focus sprints",
    category: "study",
    minutes: 30,
    summary: "Short, timed bursts of focused work with real breaks in between.",
    steps: [
      "Choose one small task.",
      "Put your phone in another room or on Do Not Disturb.",
      "Work on just that task for 25 minutes.",
      "Take a five-minute break away from the screen: stretch or refill your water.",
      "After four sprints, take a longer 20 to 30 minute break.",
    ],
    whyItHelps: "Short, defined sessions make starting easier and protect your attention from interruptions.",
    keywords: ["focus", "concentrate", "procrastinate", "procrastination", "distracted", "phone", "study", "productive"],
  },
  {
    id: "task-breakdown",
    title: "Shrink the next step",
    category: "study",
    minutes: 10,
    summary: "Turn a big, scary task into small steps you can actually start.",
    steps: [
      "Write the big task at the top of a page, for example 'Prepare for the DBMS exam'.",
      "Break it into pieces that each take 30 minutes or less, like 'Revise normalisation notes'.",
      "Put the pieces in order and give the first few a time slot this week.",
      "Start the first piece with a two-minute version: just open the notes.",
      "Tick pieces off as you finish them.",
    ],
    whyItHelps: "Big, vague tasks feel threatening. Small, concrete steps are easier to start and show your progress.",
    keywords: ["exam", "exams", "assignment", "assignments", "deadline", "deadlines", "project", "syllabus", "workload", "too much", "behind"],
  },
  {
    id: "sleep-wind-down",
    title: "Wind-down routine",
    category: "sleep",
    minutes: 30,
    summary: "Build a buffer between studying and sleep so your body knows it's time to rest.",
    steps: [
      "Keep a consistent wake-up time, even after a late night.",
      "Stop studying and put screens away 30 to 60 minutes before bed.",
      "Do the same calm things each night: a shower, light reading, stretching or a breathing exercise.",
      "Keep your room as dark, cool and quiet as you can.",
      "If you can't sleep after about 20 minutes, get up, do something calm in dim light, and go back when you feel sleepy.",
      "Avoid caffeine from late afternoon onwards.",
    ],
    whyItHelps: "A regular rhythm and a calm buffer before bed help your body settle into sleep.",
    keywords: ["sleep", "insomnia", "awake", "tired", "night", "bed", "rest", "exhausted", "fatigue"],
  },
  {
    id: "movement-break",
    title: "Ten-minute movement break",
    category: "calm-body",
    minutes: 10,
    summary: "A short walk or stretch to reset your body and mood.",
    steps: [
      "Step away from your desk.",
      "Walk around the block, campus or corridor, or put on a song and stretch.",
      "Notice your breathing and what you can see around you.",
      "Come back to your task with a glass of water.",
    ],
    whyItHelps: "Even short bursts of physical activity can lift your mood and ease physical tension.",
    keywords: ["stuck", "restless", "low", "sad", "energy", "tired", "headache", "sitting", "down"],
  },
  {
    id: "reach-out",
    title: "Reach out to one person",
    category: "connection",
    minutes: 5,
    summary: "Send one message to someone you trust. You don't have to explain everything.",
    steps: [
      "Think of one person you feel safe with: a friend, family member, mentor or counsellor.",
      "Send a simple message, like: 'Hey, it's been a rough week. Free to talk for a bit?'",
      "Say what would help: someone to listen, company, or a distraction.",
      "If no one comes to mind, campus counselling or Tele-MANAS (14416) is a good place to start.",
    ],
    whyItHelps: "Talking to someone you trust can make problems feel more manageable and less lonely.",
    keywords: ["lonely", "alone", "isolated", "friends", "nobody", "talk", "homesick", "sad", "family", "support"],
  },
  {
    id: "self-compassion",
    title: "Self-compassion pause",
    category: "self-kindness",
    minutes: 3,
    summary: "Talk to yourself the way you would talk to a good friend.",
    steps: [
      "Notice what you're feeling and name it: 'This is really stressful right now.'",
      "Remind yourself that struggling is part of being human; other students feel this too.",
      "Ask: what would I say to a close friend in my position?",
      "Say that to yourself, or write it down.",
      "Do one small, kind thing for yourself today.",
    ],
    whyItHelps: "Being harsh with yourself adds a second layer of stress. Kindness makes it easier to keep going.",
    keywords: ["guilty", "ashamed", "disappointed", "low", "sad", "worthless", "hard on myself", "mistake", "failed"],
  },
  {
    id: "comparison-reset",
    title: "Step back from comparison",
    category: "self-kindness",
    minutes: 10,
    summary: "Measure progress against your past self instead of other people.",
    steps: [
      "Notice when you're comparing: marks, internships, social media.",
      "Remind yourself you're seeing someone else's highlights, not their whole story.",
      "Write down one thing you've improved at this semester, however small.",
      "Set your next goal based on your own last result.",
      "Consider muting accounts that consistently leave you feeling worse.",
    ],
    whyItHelps: "Comparison fuels pressure. Progress against your own past is fairer and more motivating.",
    keywords: ["compare", "comparison", "peers", "peer", "pressure", "everyone else", "jealous", "behind", "instagram", "social media"],
  },
  {
    id: "ask-for-help",
    title: "Ask a teacher for help",
    category: "study",
    minutes: 10,
    summary: "A simple way to get unstuck early instead of worrying alone.",
    steps: [
      "Write down exactly what you're stuck on: a topic, a question or a deadline.",
      "Check your teacher's office hours, or send a short, polite email.",
      "Try: 'I'm finding [topic] difficult and I've tried [what you tried]. Could I come to office hours this week?'",
      "Bring your notes or attempts with you.",
      "Remember that asking for help is a normal part of learning.",
    ],
    whyItHelps: "Getting unstuck early saves hours of worry, and most teachers welcome students who ask.",
    keywords: ["teacher", "professor", "faculty", "understand", "confused", "stuck", "marks", "grades", "attendance"],
  },
  {
    id: "career-next-step",
    title: "Turn career worry into one step",
    category: "calm-mind",
    minutes: 15,
    summary: "Swap a big question about the future for one thing you can do this week.",
    steps: [
      "Write the worry as a question, like 'Will I get an internship?'",
      "Ask: what is one small thing I could do this week? Update my CV, talk to a senior, visit the career services cell, apply to two roles, or practise one skill.",
      "Put that one thing in your calendar.",
      "Let the rest of the question wait until next week's step.",
    ],
    whyItHelps: "Career worries are about a future you can't settle today. One concrete step turns worry into progress.",
    keywords: ["career", "job", "placement", "placements", "internship", "future", "cv", "resume", "interview", "company"],
  },
  {
    id: "study-space-reset",
    title: "Reset your study space",
    category: "study",
    minutes: 10,
    summary: "Small changes to your surroundings that make focus easier.",
    steps: [
      "Clear your desk of everything you don't need for the next task.",
      "Reduce noise with earphones, a quieter corner, or the library.",
      "Sit where you can see clearly without hunching.",
      "Keep water nearby and your phone out of reach.",
      "If your room is too noisy or crowded, try the library or a quiet campus space.",
    ],
    whyItHelps: "Your surroundings affect your focus. A calmer space can make study time feel less draining.",
    keywords: ["noise", "noisy", "room", "hostel", "roommate", "space", "messy", "environment", "distracting"],
  },
];

const byId = new Map(STRATEGIES.map((strategy) => [strategy.id, strategy]));

export function getStrategy(id: string): Strategy | undefined {
  return byId.get(id);
}

export function getStrategies(ids: string[]): Strategy[] {
  return [...new Set(ids)].map((id) => byId.get(id)).filter((s): s is Strategy => Boolean(s));
}

/** Pick strategies whose keywords appear in free text (used when the AI is unavailable). */
export function matchStrategies(text: string, limit = 3): Strategy[] {
  const lower = ` ${text.toLowerCase()} `;
  const scored = STRATEGIES.map((strategy) => ({
    strategy,
    score: strategy.keywords.reduce((total, keyword) => total + (lower.includes(keyword) ? 1 : 0), 0),
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const picked = scored.slice(0, limit).map((item) => item.strategy);
  for (const fallbackId of ["box-breathing", "task-breakdown", "reach-out"]) {
    if (picked.length >= limit) break;
    const fallback = byId.get(fallbackId);
    if (fallback && !picked.includes(fallback)) picked.push(fallback);
  }
  return picked;
}
