const SIGNALS = [
  { match: /crypto|finance|invest|trading|business|entrepreneur/i, worlds: ['finance','opportunities','marketplace'], archetype: 'Builder & Investor' },
  { match: /community|social|friend|people|network/i, worlds: ['community','social','news'], archetype: 'Connected Explorer' },
  { match: /technology|science|learn|skill|research|education/i, worlds: ['learning','technology','news'], archetype: 'Future Architect' },
  { match: /music|film|gaming|art|design|entertainment|sport/i, worlds: ['entertainment','social','discover'], archetype: 'Culture Creator' },
  { match: /career|job|opportunit|create|build|business/i, worlds: ['opportunities','learning','finance'], archetype: 'Opportunity Seeker' },
  { match: /travel|explor|informed|news|world/i, worlds: ['news','discover','community'], archetype: 'Global Observer' },
];

const WORLD_META = {
  discover: { title: 'Discover', subtitle: 'New ideas, emerging signals and places worth exploring.', icon: '✧', color: 'violet', category: 'EXPLORE' },
  finance: { title: 'Finance & Crypto', subtitle: 'Markets, digital assets and your financial frontier.', icon: '◈', color: 'mint', category: 'INTELLIGENCE' },
  community: { title: 'Communities', subtitle: 'Find your people, conversations and shared missions.', icon: '⌘', color: 'blue', category: 'CONNECTION' },
  news: { title: 'World News', subtitle: 'A wider view of what is changing across the planet.', icon: '◎', color: 'amber', category: 'LIVE PULSE' },
  social: { title: 'Social Universe', subtitle: 'Your relationships, creators and social spaces.', icon: '✳', color: 'pink', category: 'PEOPLE' },
  learning: { title: 'Learning', subtitle: 'Knowledge paths shaped around your curiosity.', icon: '⌁', color: 'cyan', category: 'GROWTH' },
  opportunities: { title: 'Opportunities', subtitle: 'Careers, gigs, projects and ways to move forward.', icon: '↗', color: 'orange', category: 'MOMENTUM' },
  marketplace: { title: 'Marketplace', subtitle: 'Discover products, services and new possibilities.', icon: '◇', color: 'gold', category: 'COMMERCE' },
  technology: { title: 'Technology', subtitle: 'Ideas and breakthroughs shaping tomorrow.', icon: '⌬', color: 'cyan', category: 'FRONTIER' },
  entertainment: { title: 'Entertainment', subtitle: 'Stories, sound, play and culture from everywhere.', icon: '◉', color: 'pink', category: 'CULTURE' },
};

function values(value) { return Array.isArray(value) ? value : value ? [value] : []; }

export function buildMemberIntelligence(profile = {}, user = {}) {
  const signals = [...values(profile.interests), ...values(profile.goals)];
  const scores = new Map();
  const archetypes = [];
  for (const signal of signals) {
    const found = SIGNALS.filter((entry) => entry.match.test(String(signal)));
    for (const entry of found) {
      if (!archetypes.includes(entry.archetype)) archetypes.push(entry.archetype);
      entry.worlds.forEach((world, index) => scores.set(world, (scores.get(world) || 0) + (3 - Math.min(index, 2))));
    }
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const fallback = ['discover', 'news', 'community', 'learning', 'social', 'opportunities', 'finance', 'entertainment', 'marketplace'];
  const worldIds = [...new Set([...ranked, ...fallback])].slice(0, 9);
  const firstName = (user.displayName || user.username || user.email || 'Explorer').split(/[ @._-]/)[0];
  const experience = String(profile.experienceStyle || '').toLowerCase();
  const mode = /visual|immersive|explor/i.test(experience) ? 'Immersive explorer' : /focus|simple|calm/i.test(experience) ? 'Focused navigator' : 'Adaptive experience';
  return {
    firstName,
    archetype: archetypes[0] || 'Global Explorer',
    secondaryArchetypes: archetypes.slice(1, 3),
    experienceMode: mode,
    ageGroup: profile.ageGroup || null,
    avatar: profile.avatar || 'explorer',
    interests: values(profile.interests),
    goals: values(profile.goals),
    worlds: worldIds.map((id, index) => ({ id, rank: index + 1, score: scores.get(id) || 0, ...WORLD_META[id] })),
    topWorlds: ranked.slice(0, 3),
  };
}
