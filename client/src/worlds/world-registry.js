/**
 * E-WORLD canonical world registry.
 *
 * This registry defines the universe independently from the UI.
 * Keep IDs stable: profiles, saved links and world connections may depend on them.
 * "foundation" means the navigation foundation exists; it does NOT claim the service is live.
 */
export const WORLD_REGISTRY_VERSION = 1;

export const WORLD_REGISTRY = [
  {
    id: "discover",
    title: "Discover",
    description: "Explore ideas, people, places and experiences across E-WORLD.",
    icon: "✧",
    category: "Explore",
    path: "/world/discover",
    status: "foundation",
    connections: ["social", "news", "entertainment", "learning", "opportunities"],
  },
  {
    id: "social",
    title: "E-Socials",
    description: "A full social environment for posts, creators, conversations and social discovery.",
    icon: "✳",
    category: "Social",
    path: "/world/social",
    status: "foundation",
    connections: ["chats", "community", "entertainment", "sports", "news"],
  },
  {
    id: "chats",
    title: "E-WORLD Chats",
    description: "Private conversations, group spaces and meaningful connections across your world.",
    icon: "✉",
    category: "Communication",
    path: "/world/chats",
    status: "foundation",
    connections: ["social", "community", "discover"],
  },
  {
    id: "entertainment",
    title: "Entertainment",
    description: "Movies, shows, music, video, gaming and culture.",
    icon: "◉",
    category: "Entertainment",
    path: "/world/entertainment",
    status: "foundation",
    connections: ["social", "sports", "community", "discover"],
  },
  {
    id: "news",
    title: "World News",
    description: "Global and local reporting, current affairs and information.",
    icon: "◎",
    category: "News",
    path: "/world/news",
    status: "foundation",
    connections: ["discover", "social", "sports", "technology"],
  },
  {
    id: "sports",
    title: "E-Sports",
    description: "Sports coverage, fixtures, scores, highlights and fan experiences.",
    icon: "⚽",
    category: "Sports",
    path: "/world/sports",
    status: "foundation",
    connections: ["social", "entertainment", "news", "community"],
  },
  {
    id: "community",
    title: "Communities",
    description: "Interest-based groups, shared projects and collective experiences.",
    icon: "⌘",
    category: "Community",
    path: "/world/community",
    status: "foundation",
    connections: ["social", "learning", "opportunities", "entertainment"],
  },
  {
    id: "learning",
    title: "Learning",
    description: "Courses, tutorials, research and knowledge communities.",
    icon: "⌁",
    category: "Learning",
    path: "/world/learning",
    status: "foundation",
    connections: ["community", "opportunities", "technology", "discover"],
  },
  {
    id: "finance",
    title: "Finance & Crypto",
    description: "Digital finance and cryptocurrency experiences.",
    icon: "◈",
    category: "Finance",
    path: "/world/finance",
    status: "foundation",
    connections: ["safesign", "news", "technology", "opportunities"],
  },
  {
    id: "safesign",
    title: "SafeSign",
    description: "A dedicated destination for wallet, token and transaction risk intelligence.",
    icon: "⬡",
    category: "Trust & Security",
    path: "/world/safesign",
    status: "integration-ready",
    connections: ["finance", "discover"],
  },
  {
    id: "opportunities",
    title: "Opportunities",
    description: "Careers, gigs, projects, collaboration and ways to progress.",
    icon: "↗",
    category: "Growth",
    path: "/world/opportunities",
    status: "foundation",
    connections: ["learning", "community", "marketplace", "finance"],
  },
  {
    id: "marketplace",
    title: "Marketplace",
    description: "Products, services, creators and commerce.",
    icon: "◇",
    category: "Commerce",
    path: "/world/marketplace",
    status: "foundation",
    connections: ["opportunities", "community", "finance", "discover"],
  },
  {
    id: "technology",
    title: "Technology",
    description: "Science, technology and emerging ideas shaping tomorrow.",
    icon: "⌬",
    category: "Frontier",
    path: "/world/technology",
    status: "foundation",
    connections: ["learning", "news", "finance", "discover"],
  },
  {
    id: "business",
    title: "E-Business",
    description: "Build and operate businesses, manage customers, orders, teams and growth.",
    icon: "▦",
    category: "Business",
    path: "/world/business",
    status: "foundation",
    connections: ["marketplace", "finance", "opportunities", "chats", "community"],
  },
  {
    id: "agriculture",
    title: "E-Agriculture",
    description: "Connect growers, agricultural knowledge, supply chains, markets and opportunities.",
    icon: "♧",
    category: "Agriculture",
    path: "/world/agriculture",
    status: "foundation",
    connections: ["business", "marketplace", "learning", "opportunities", "community"],
  },
];

const worldById = new Map(WORLD_REGISTRY.map((world) => [world.id, world]));

export function getWorldById(id) {
  return worldById.get(id) ?? null;
}

export function getConnectedWorlds(id) {
  const world = getWorldById(id);
  if (!world) return [];
  return world.connections.map(getWorldById).filter(Boolean);
}

export function isWorldId(id) {
  return worldById.has(id);
}
