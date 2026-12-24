import { useMemo } from "react";
import { WORLD_REGISTRY, getConnectedWorlds } from "./world-registry.js";
import "./world-experience.css";
import "../human-interface.css";

const WORLD_CONTENT = {
  discover: { eyebrow: "THE WORLD AT A GLANCE", modules: ["Trending across E-WORLD", "People and creators to discover", "Experiences selected around your interests"] },
  social: { eyebrow: "YOUR SOCIAL UNIVERSE", modules: ["Social feed and posts", "Creators and people to follow", "Short video and conversations", "Social discovery"] },
  entertainment: { eyebrow: "YOUR ENTERTAINMENT UNIVERSE", modules: ["Movies and series", "Music and audio", "Video, gaming and culture"] },
  news: { eyebrow: "THE GLOBAL INFORMATION SPACE", modules: ["World and local headlines", "Business, science and technology", "Topics and trusted sources"] },
  sports: { eyebrow: "THE WORLD OF SPORT", modules: ["Fixtures and competitions", "Scores, highlights and analysis", "Teams, athletes and fan communities"] },
  community: { eyebrow: "FIND YOUR PEOPLE", modules: ["Interest-based communities", "Group discussions and shared projects", "Community events and collaboration"] },
  learning: { eyebrow: "KNOWLEDGE WITHOUT BORDERS", modules: ["Courses and learning paths", "Tutorials and practical skills", "Research and learning communities"] },
  finance: { eyebrow: "YOUR FINANCIAL FRONTIER", modules: ["Financial education and insights", "Market and crypto information", "Personal finance tools — integration pending"] },
  safesign: { eyebrow: "TRUST AND TRANSACTION SAFETY", modules: ["Identity and trust foundations", "Risk intelligence concepts", "Secure transaction integrations — pending"] },
  opportunities: { eyebrow: "YOUR NEXT POSSIBILITY", modules: ["Careers and job discovery", "Gigs, projects and collaboration", "Skills-to-opportunity pathways"] },
  marketplace: { eyebrow: "THE E-WORLD MARKETPLACE", modules: ["Products and services", "Creators and merchants", "Commerce and transaction foundations"] },
  technology: { eyebrow: "WHAT IS NEXT", modules: ["Emerging technology", "Science and innovation", "Technology communities and explainers"] },
};

export default function WorldExperience({ worldId, onBack, onNavigate }) {
  const world = WORLD_REGISTRY.find((entry) => entry.id === worldId) || WORLD_REGISTRY[0];
  const connected = useMemo(() => getConnectedWorlds(world.id), [world.id]);
  const content = WORLD_CONTENT[world.id] || WORLD_CONTENT.discover;
  const isFoundation = world.status === "foundation";

  return (
    <main className={`world-experience world-experience-${world.id}`}>
      <header className="world-experience-topbar">
        <button type="button" className="world-experience-back" onClick={onBack}>← <span>UNIVERSE</span></button>
        <a href="#world-home" className="world-experience-brand" onClick={(event) => { event.preventDefault(); onBack(); }}><b>E</b> E-WORLD</a>
        <span className="world-experience-status"><i /> {isFoundation ? "FOUNDATION BUILD" : "INTEGRATION READY"}</span>
      </header>

      <section className="world-experience-hero">
        <div className="world-experience-orbit" aria-hidden="true"><span>{world.icon}</span><i /><b /><em /></div>
        <div className="world-experience-copy">
          <span className="world-experience-eyebrow">{content.eyebrow}</span>
          <h1>{world.title}<span>.</span></h1>
          <p>{world.description}</p>
          <div className="world-experience-state"><i /> {isFoundation ? "WORLD NAVIGATION IS ACTIVE · SERVICES ARE BEING BUILT" : "READY FOR SERVICE INTEGRATION"}</div>
        </div>
      </section>

      <section className="world-experience-content">
        <div className="world-experience-section-heading"><div><span>INSIDE THIS WORLD</span><h2>Explore the experience.</h2></div><small>WORLD NODE / {world.id.toUpperCase()}</small></div>
        <div className="world-experience-modules">{content.modules.map((module, index) => <article className="world-experience-module" key={module}><span>{String(index + 1).padStart(2, "0")}</span><div><b>{module}</b><p>{isFoundation ? "Experience foundation planned for this world. This area will become interactive as its service is implemented." : "This integration is being prepared. No live transaction or service is claimed here."}</p></div><i>IN DEVELOPMENT</i></article>)}</div>
      </section>

      <section className="world-experience-connections"><div><span>CONNECTED PATHWAYS</span><h2>Continue your journey.</h2></div><div className="world-experience-connection-list">{connected.map((target) => <button type="button" key={target.id} onClick={() => onNavigate(target.id)}><span>{target.icon}</span><b>{target.title}</b><i>↗</i></button>)}</div></section>
      <footer className="world-experience-footer"><span>E-WORLD · ONE IDENTITY, MANY WORLDS</span><button type="button" onClick={onBack}>RETURN TO COSMIC TREE ↑</button></footer>
    </main>
  );
}
