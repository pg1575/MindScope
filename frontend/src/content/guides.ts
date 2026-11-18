/**
 * Short educational guides shown on the Help & resources page (original MindScope content).
 * Plain language, non-clinical. Edit freely; each guide renders as an expandable section.
 */
export interface Guide {
  id: string;
  title: string;
  minutes: number;
  paragraphs: string[];
  bullets?: string[];
}

export const GUIDES: Guide[] = [
  {
    id: "academic-stress",
    title: "What academic stress is, and isn't",
    minutes: 2,
    paragraphs: [
      "Stress is your body and mind responding to demands: exams, deadlines, placements, expectations. In small doses it can sharpen focus. It becomes a problem when the pressure stays high for weeks and there's no time to recover.",
      "Feeling stressed during a heavy semester doesn't mean something is wrong with you. It's a signal worth listening to, the same way hunger tells you to eat.",
    ],
    bullets: [
      "Common signs: trouble sleeping, irritability, headaches or tight shoulders, putting things off, feeling on edge.",
      "What usually helps: breaking work into smaller steps, regular sleep, movement, and talking to people you trust.",
    ],
  },
  {
    id: "body",
    title: "How stress shows up in your body",
    minutes: 2,
    paragraphs: [
      "Stress isn't only in your head. When you feel under pressure, your body prepares to act: your heart beats faster, muscles tense and breathing gets quicker. That's useful for a short sprint, but tiring if it never switches off.",
      "Slow breathing, a short walk, or gently tensing and releasing your muscles can tell your body it's safe to slow down. If physical symptoms like headaches, chest pain or breathing trouble keep coming back, see a doctor to rule out other causes.",
    ],
  },
  {
    id: "sleep",
    title: "Sleep and stress: a two-way street",
    minutes: 2,
    paragraphs: [
      "Stress makes it harder to sleep, and poor sleep makes everything feel more stressful the next day. In the public dataset on our Insights page, students who rated their sleep poorly were far more often in the highest stress level.",
      "You don't need perfect sleep. Aim for a regular wake-up time, a calmer last hour before bed, and fewer all-nighters. One good night won't fix a bad week, but a steadier rhythm adds up.",
    ],
  },
  {
    id: "friend",
    title: "How to support a friend who's struggling",
    minutes: 2,
    paragraphs: ["You don't have to have the right words or fix anything. Being there is often what helps most."],
    bullets: [
      "Ask, and mean it: \"You've seemed low lately. How are you really doing?\"",
      "Listen more than you advise. Repeating back what you heard shows you understood.",
      "Offer practical help: a study session together, a walk, a meal.",
      "If they mention wanting to hurt themselves or not wanting to live, take it seriously. Stay with them, help them contact Tele-MANAS (14416) or emergency services (112), and tell a trusted adult or the campus wellness centre.",
    ],
  },
  {
    id: "when-to-reach-out",
    title: "When to reach out for professional help",
    minutes: 2,
    paragraphs: [
      "Self-help strategies are useful, but they aren't meant to carry everything. Reach out to a counsellor, doctor or helpline if:",
    ],
    bullets: [
      "low mood, worry or stress has lasted more than two weeks and isn't easing,",
      "it's affecting your sleep, eating, studies or relationships,",
      "you're using alcohol or other substances to cope,",
      "you have thoughts of harming yourself. In that case, reach out right away: Tele-MANAS 14416, or 112 in an emergency.",
    ],
  },
  {
    id: "scores",
    title: "Understanding your MindScope scores",
    minutes: 2,
    paragraphs: [
      "MindScope's check-ins are snapshots, not diagnoses. WHO-5 and PSS-10 are widely used research questionnaires; the Stress Factors Check was designed for MindScope to show which areas weigh on you most.",
      "The most useful thing is the trend: how your scores change across the semester. A single low score is a reason to look after yourself and perhaps talk to someone, not a label.",
    ],
  },
];
