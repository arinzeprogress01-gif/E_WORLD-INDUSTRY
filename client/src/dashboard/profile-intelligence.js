const WORLD_META = {
  discover: { title: "Discover", subtitle: "New ideas, people and experiences worth exploring.", icon: "✧", color: "violet", category: "EXPLORE" },
  social: { title: "E-Socials", subtitle: "Your relationships, conversations and creator communities.", icon: "✳", color: "pink", category: "CONNECTION" },
  chats: { title: "E-WORLD Chats", subtitle: "Private conversations, group spaces and meaningful connections.", icon: "✉", color: "cyan", category: "COMMUNICATION" },
  entertainment: { title: "Entertainment", subtitle: "Stories, sound, play and culture from everywhere.", icon: "◉", color: "pink", category: "CULTURE" },
  news: { title: "World News", subtitle: "A wider view of what is changing across the planet.", icon: "◎", color: "amber", category: "LIVE PULSE" },
  sports: { title: "E-Sports", subtitle: "Competition, highlights and the communities around sport.", icon: "⚽", color: "orange", category: "ENERGY" },
  community: { title: "Communities", subtitle: "Find your people and shared missions.", icon: "⌘", color: "blue", category: "BELONGING" },
  learning: { title: "Learning", subtitle: "Knowledge paths shaped around your curiosity.", icon: "⌁", color: "cyan", category: "GROWTH" },
  finance: { title: "Finance & Crypto", subtitle: "Financial knowledge and digital asset experiences.", icon: "◈", color: "mint", category: "INTELLIGENCE" },
  safesign: { title: "SafeSign", subtitle: "Trust, wallet and transaction risk intelligence.", icon: "⬡", color: "blue", category: "TRUST" },
  opportunities: { title: "Opportunities", subtitle: "Careers, gigs, projects and ways to progress.", icon: "↗", color: "orange", category: "MOMENTUM" },
  marketplace: { title: "Marketplace", subtitle: "Products, services, creators and commerce.", icon: "◇", color: "gold", category: "COMMERCE" },
  technology: { title: "Technology", subtitle: "Science and emerging ideas shaping tomorrow.", icon: "⌬", color: "cyan", category: "FRONTIER" },
  business: { title: "E-Business", subtitle: "Business operations, customers, orders and growth.", icon: "▦", color: "gold", category: "BUSINESS" },
  agriculture: { title: "E-Agriculture", subtitle: "Growers, agricultural knowledge and connected markets.", icon: "♧", color: "green", category: "AGRICULTURE" },
};

const INTEREST_WORLDS = {
  Technology: ["technology", "discover", "learning"], Science: ["learning", "technology", "discover"],
  Business: ["business", "opportunities", "marketplace", "finance"],
  Agriculture: ["agriculture", "business", "learning", "marketplace"], "Art & Design": ["entertainment", "discover", "social"],
  Music: ["entertainment", "social", "discover"], Gaming: ["entertainment", "social", "technology"],
  Sports: ["sports", "social", "news"], Learning: ["learning", "technology", "discover"],
  Entertainment: ["entertainment", "discover", "social"], Community: ["community", "social", "discover"],
  Fashion: ["marketplace", "entertainment", "discover"], Travel: ["discover", "news", "community"],
};
const GOAL_WORLDS = {
  "Learn new skills": ["learning", "technology", "opportunities"], "Meet people": ["social", "chats", "community", "discover"],
  "Find opportunities": ["opportunities", "marketplace", "learning"], "Build a business": ["marketplace", "finance", "opportunities"],
  "Create things": ["social", "entertainment", "marketplace"], "Stay informed": ["news", "discover", "technology"],
  "Relax and explore": ["entertainment", "discover", "community"],
};
const ARCHETYPE_WORLDS = {
  thinker: ["learning", "technology", "news", "discover", "chats", "finance", "business", "agriculture"],
  creator: ["entertainment", "social", "marketplace", "business", "discover"],
  explorer: ["discover", "news", "entertainment", "chats", "community", "agriculture"],
  athlete: ["sports", "community", "social", "chats", "news", "business"],
  dreamer: ["discover", "learning", "entertainment", "chats", "community", "agriculture"],
  robot: ["technology", "safesign", "finance", "learning", "chats", "business"],
};
const ARCHETYPE_LABELS = { thinker: "Thinker", creator: "Creator", explorer: "Explorer", athlete: "Athlete", dreamer: "Dreamer", robot: "Robot" };
const ARCHETYPE_LAYOUTS = { thinker: "observatory", creator: "spiral", explorer: "constellation", athlete: "kinetic", dreamer: "nebula", robot: "grid" };
const EXPERIENCE_META = {
  "Dynamic & exploratory": { id: "exploratory", label: "Dynamic & exploratory", description: "A discovery-led universe with active pathways, visible connections and room to wander.", layout: "constellation", density: "open", palette: ["#79d8ed", "#a99aff", "#f0a4d1", "#8de4c4"], motion: "lively", boosts: ["discover", "entertainment", "social", "news"] },
  "Creative & expressive": { id: "creative", label: "Creative & expressive", description: "An expressive world with vivid colour, creative destinations and playful spatial composition.", layout: "spiral", density: "rich", palette: ["#ff9fbd", "#b89aff", "#ffbf83", "#80d9e7"], motion: "flowing", boosts: ["entertainment", "social", "marketplace", "discover"] },
  "Focused & productive": { id: "productive", label: "Focused & productive", description: "A purposeful environment that brings goals, learning and opportunities into clear view.", layout: "pathway", density: "structured", palette: ["#7ed8c1", "#83bdf4", "#a6a9ff", "#e8c77d"], motion: "measured", boosts: ["opportunities", "learning", "finance", "technology"] },
  "Calm & minimal": { id: "calm", label: "Calm & minimal", description: "A quieter universe with spacious composition, gentle movement and fewer competing signals.", layout: "orbit", density: "minimal", palette: ["#9ac9df", "#aeb9ed", "#9ed9c5", "#d8c7a0"], motion: "gentle", boosts: ["discover", "learning", "news", "community"] },
};
const DEFAULT_WORLD_ORDER = ["discover", "social", "chats", "learning", "news", "entertainment", "community", "opportunities", "technology", "sports", "marketplace", "business", "agriculture", "finance", "safesign"];
const asArray = (value) => Array.isArray(value) ? value : value ? [value] : [];
function addWorldScores(scores, ids, weight) { ids.forEach((id, index) => scores.set(id, (scores.get(id) || 0) + Math.max(1, weight - index))); }

/** Deterministic, explainable personalization. The selected archetype is never inferred from interests. */
export function buildMemberIntelligence(profile = {}, user = {}) {
  const rawArchetype = String(profile.archetype || profile.avatar || "explorer").toLowerCase();
  const archetype = ARCHETYPE_LABELS[rawArchetype] ? rawArchetype : "explorer";
  const experience = EXPERIENCE_META[profile.experienceStyle] || EXPERIENCE_META["Dynamic & exploratory"];
  const interests = asArray(profile.interests);
  const goals = asArray(profile.goals);
  const scores = new Map(DEFAULT_WORLD_ORDER.map((id) => [id, 0]));
  addWorldScores(scores, ARCHETYPE_WORLDS[archetype], 5);
  interests.forEach((item) => addWorldScores(scores, INTEREST_WORLDS[item] || [], 4));
  goals.forEach((item) => addWorldScores(scores, GOAL_WORLDS[item] || [], 4));
  addWorldScores(scores, experience.boosts, 2);
  if (profile.ageGroup === "Under 13") {
    scores.set("finance", Math.max(0, scores.get("finance") - 5));
    scores.set("safesign", Math.max(0, scores.get("safesign") - 3));
    scores.set("marketplace", Math.max(0, scores.get("marketplace") - 2));
  }
  const rankedIds = [...DEFAULT_WORLD_ORDER].sort((a, b) => (scores.get(b) - scores.get(a)) || DEFAULT_WORLD_ORDER.indexOf(a) - DEFAULT_WORLD_ORDER.indexOf(b));
  const firstName = String(user.displayName || user.username || user.email || "Explorer").split(/[ @._-]/)[0];
  return {
    firstName, archetype, archetypeLabel: ARCHETYPE_LABELS[archetype], experienceStyle: experience.label,
    experienceId: experience.id, experienceDescription: experience.description, layout: ARCHETYPE_LAYOUTS[archetype],
    experienceLayout: experience.layout, density: experience.density, motion: experience.motion, palette: experience.palette, ageGroup: profile.ageGroup || null,
    interests, goals, worldScores: Object.fromEntries(scores), rankedWorldIds: rankedIds, topWorlds: rankedIds.slice(0, 4),
    worlds: rankedIds.map((id, index) => ({ id, rank: index + 1, score: scores.get(id) || 0, ...WORLD_META[id] })),
    completion: { hasArchetype: Boolean(profile.archetype || profile.avatar), hasExperienceStyle: Boolean(profile.experienceStyle), interests: interests.length, goals: goals.length },
  };
}
export function getPersonalizedWorldOrder(profile = {}, user = {}) { return buildMemberIntelligence(profile, user).rankedWorldIds; }
