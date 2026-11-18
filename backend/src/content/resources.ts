/**
 * Support resources served by GET /api/resources.
 *
 * helplines.json is also copied to frontend/src/content/helplines.json so the
 * "Get help now" section renders even if the API is down. A backend test fails
 * if the two copies drift apart: edit both together.
 */
import helplineData from "./helplines.json";

export const HELPLINES = helplineData;

/**
 * Campus support. Fill in the official contact details from the university and
 * set `showContact` to true. Until then the app shows the description only.
 */
export const CAMPUS_SUPPORT = {
  id: "campus-wellness",
  name: "Bennett University Wellness Centre",
  description:
    "On-campus medical and wellness support. Ask at the Wellness Centre, or your faculty mentor, about booking a counselling appointment.",
  showContact: false,
  phone: "",
  email: "",
  location: "",
};

export const TRUSTED_LINKS = [
  {
    id: "who-mental-health",
    title: "Mental health: strengthening our response",
    source: "World Health Organization",
    url: "https://www.who.int/news-room/fact-sheets/detail/mental-health-strengthening-our-response",
    description: "What mental health is, what affects it, and what helps.",
  },
  {
    id: "nimhans",
    title: "NIMHANS",
    source: "National Institute of Mental Health and Neurosciences",
    url: "https://nimhans.ac.in",
    description: "India's national institute for mental health care, which also runs Tele-MANAS.",
  },
  {
    id: "icall-site",
    title: "iCall resources",
    source: "TISS",
    url: "https://icallhelpline.org",
    description: "Counselling services and information from the Tata Institute of Social Sciences.",
  },
];

/** Ids that the click-metrics endpoint accepts (anonymous counters only). */
export const TRACKABLE_RESOURCE_IDS = new Set<string>([
  ...HELPLINES.helplines.map((h) => h.id),
  "find-a-helpline",
  CAMPUS_SUPPORT.id,
  ...TRUSTED_LINKS.map((l) => l.id),
]);
