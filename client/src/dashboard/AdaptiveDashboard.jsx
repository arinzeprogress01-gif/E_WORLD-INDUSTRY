import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/useAuth.js';;
import { buildMemberIntelligence } from './profile-intelligence.js';
import CosmicReturnExperience from '../components/cosmic/CosmicReturnExperience.jsx';
import './adaptive-dashboard.css';
import LanguageSwitcher from "./LanguageSwitcher.jsx";
import InstallAppButton from "./InstallAppButton.jsx";
import "./dashboard-tools.css";

const FEED = [
  { type: 'WORLD SIGNAL', title: 'Your universe is taking shape', body: 'Your interests and goals are now shaping the worlds surfaced in your personal command layer.', tag: 'PROFILE INTELLIGENCE', icon: '✧' },
  { type: 'GLOBAL PULSE', title: 'A connected view of the planet', body: 'News, markets, culture and community signals will converge here as live world services are connected.', tag: 'WORLDSTREAM', icon: '◎' },
  { type: 'NEXT FRONTIER', title: 'Turn curiosity into momentum', body: 'Your opportunity pathways will connect learning, projects, careers and commerce in one evolving space.', tag: 'OPPORTUNITY GRAPH', icon: '↗' },
];

function CosmicField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    let renderer; let frame; let observer; let disposed = false;
    let scene; let camera; let points; let core; let THREE;
    const mount = async () => {
      try {
        THREE = await import('three');
        if (disposed || !canvasRef.current) return;
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        camera.position.z = 8;
        renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
        const count = 1100; const positions = new Float32Array(count * 3); const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
          const radius = 2.1 + Math.random() * 5.4; const angle = Math.random() * Math.PI * 2;
          positions[i * 3] = Math.cos(angle) * radius; positions[i * 3 + 1] = Math.sin(angle) * radius * 0.58; positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
          const tint = Math.random(); colors[i * 3] = 0.34 + tint * 0.3; colors[i * 3 + 1] = 0.48 + tint * 0.34; colors[i * 3 + 2] = 0.8 + tint * 0.2;
        }
        const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.018, vertexColors: true, transparent: true, opacity: 0.82, sizeAttenuation: true })); scene.add(points);
        core = new THREE.Group();
        const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12, 4), new THREE.MeshBasicMaterial({ color: 0x4a83c7, wireframe: true, transparent: true, opacity: 0.25 }));
        const aura = new THREE.Mesh(new THREE.SphereGeometry(0.98, 48, 48), new THREE.MeshBasicMaterial({ color: 0x214b8b, transparent: true, opacity: 0.12 }));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.008, 8, 160), new THREE.MeshBasicMaterial({ color: 0x9bd8ee, transparent: true, opacity: 0.62 })); ring.rotation.x = 1.04; ring.rotation.y = 0.24;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.004, 8, 160), new THREE.MeshBasicMaterial({ color: 0x8c80dc, transparent: true, opacity: 0.4 })); ring2.rotation.x = 0.35; ring2.rotation.y = 1.1;
        core.add(aura, globe, ring, ring2); scene.add(core);
        const resize = () => { if (!canvasRef.current) return; const { width, height } = canvasRef.current.getBoundingClientRect(); renderer.setSize(width, height, false); camera.aspect = Math.max(width / Math.max(height, 1), 0.1); camera.updateProjectionMatrix(); };
        observer = new ResizeObserver(resize); observer.observe(canvasRef.current); resize();
        const animate = () => { if (disposed) return; frame = requestAnimationFrame(animate); points.rotation.z += 0.00018; core.rotation.y += 0.0018; core.rotation.x = Math.sin(performance.now() * 0.0002) * 0.08; renderer.render(scene, camera); };
        animate();
      } catch { /* The dashboard remains fully usable without WebGL. */ }
    };
    mount();
    return () => { disposed = true; cancelAnimationFrame(frame); observer?.disconnect(); if (renderer) renderer.dispose(); scene?.traverse((item) => { item.geometry?.dispose?.(); if (Array.isArray(item.material)) item.material.forEach((m) => m.dispose()); else item.material?.dispose?.(); }); };
  }, []);
  return <canvas className="adaptive-cosmic-canvas" ref={canvasRef} aria-hidden="true" />;
}

export default function AdaptiveDashboard() {
  const { user, profile, logout } = useAuth();
  const intelligence = useMemo(() => buildMemberIntelligence(profile, user), [profile, user]);
  const [activeWorld, setActiveWorld] = useState(intelligence.worlds[0]?.id || 'discover');
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => { const timer = window.setInterval(() => setClock(new Date()), 30000); return () => window.clearInterval(timer); }, []);
  const worlds = intelligence.worlds.filter((world) => `${world.title} ${world.subtitle}`.toLowerCase().includes(query.toLowerCase()));
  const currentWorld = intelligence.worlds.find((world) => world.id === activeWorld) || intelligence.worlds[0];
  const initials = (user?.displayName || intelligence.firstName).slice(0, 1).toUpperCase();
  return (
    <main className="adaptive-dashboard">
      <CosmicReturnExperience user={user} />
      <div className="adaptive-backdrop" /><CosmicField />
      <header className="adaptive-topbar">
        <a className="adaptive-brand" href="#world-home" onClick={() => setActiveWorld(intelligence.worlds[0]?.id || 'discover')}><span className="adaptive-brand-mark">E</span><span>E-WORLD<small>YOUR UNIVERSE. YOUR RULES.</small></span></a>
        <div className="adaptive-top-status"><i /> PERSONAL WORLD ACTIVE <span>·</span> {clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="adaptive-dashboard-tools"><LanguageSwitcher /><InstallAppButton /></div><div className="adaptive-account"><button className="adaptive-avatar" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen}>{initials}</button>{menuOpen && <div className="adaptive-account-menu"><strong>{user?.displayName || intelligence.firstName}</strong><span>{user?.email}</span><button onClick={() => logout()}>Sign out ↗</button></div>}</div>
      </header>
      <div className="adaptive-layout">
        <aside className="adaptive-rail"><span className="adaptive-rail-label">YOUR WORLDS</span><button className="active adaptive-rail-home" title="Overview" onClick={() => setActiveWorld(intelligence.worlds[0]?.id || 'discover')}>⌂</button>{intelligence.worlds.slice(0, 7).map((world) => <button key={world.id} className={`adaptive-rail-link ${activeWorld === world.id ? 'active' : ''}`} title={world.title} onClick={() => setActiveWorld(world.id)}>{world.icon}</button>)}<span className="adaptive-rail-bottom">✧</span></aside>
        <section className="adaptive-main" id="world-home">
          <div className="adaptive-hero">
            <div className="adaptive-hero-copy"><div className="adaptive-eyebrow"><span /> YOUR PERSONALIZED DIGITAL UNIVERSE</div><p className="adaptive-date">{clock.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><h1>Welcome into<br /><em>your world, {intelligence.firstName}.</em></h1><p className="adaptive-intro">Your world is arranged around what moves you. Explore the signals, people, knowledge and opportunities that matter to your journey.</p><div className="adaptive-persona"><span className="adaptive-persona-glyph">✧</span><span><small>YOUR WORLD IDENTITY</small><strong>{intelligence.archetype}</strong></span><i>{intelligence.experienceMode}</i></div></div>
            <div className="adaptive-orbit-wrap"><div className="adaptive-orbit-label orbit-label-one">CONNECTED WORLDS <b>09</b></div><div className="adaptive-orbit-label orbit-label-two">PROFILE SYNC <b>ACTIVE</b></div><div className="adaptive-orbit-core"><span>EW</span><small>ONE WORLD<br />MANY POSSIBILITIES</small></div><div className="adaptive-orbit orbit-a" /><div className="adaptive-orbit orbit-b" /><div className="adaptive-orbit orbit-c" /></div>
          </div>
          <div className="adaptive-section-head"><div><span className="adaptive-eyebrow">BUILT AROUND YOUR SIGNALS</span><h2>Your world network<span>.</span></h2><p>Worlds are prioritized using your interests, goals and experience preferences.</p></div><div className="adaptive-world-count"><strong>{String(intelligence.worlds.length).padStart(2, '0')}</strong><span>CONNECTED<br />WORLDS</span></div></div>
          <div className="adaptive-world-grid">{worlds.map((world) => <button key={world.id} className={`adaptive-world-card tone-${world.color} ${activeWorld === world.id ? 'selected' : ''}`} onClick={() => setActiveWorld(world.id)}><span className="adaptive-card-top"><i>{world.category}</i><b>{String(world.rank).padStart(2, '0')}</b></span><span className="adaptive-world-icon">{world.icon}</span><strong>{world.title}</strong><p>{world.subtitle}</p><span className="adaptive-card-open">ENTER WORLD <b>↗</b></span></button>)}</div>
          <div className="adaptive-lower-grid"><section className="adaptive-world-focus"><div className="adaptive-panel-heading"><div><span className="adaptive-eyebrow">WORLD GATEWAY</span><h3>{currentWorld?.title || 'Discover'} <span>·</span></h3></div><span className="adaptive-live-indicator">● PERSONALIZED</span></div><div className="adaptive-gateway-visual"><div className="gateway-ring gateway-ring-one"/><div className="gateway-ring gateway-ring-two"/><div className="gateway-glyph">{currentWorld?.icon || '✧'}</div><div className="gateway-copy"><small>SELECTED WORLD</small><strong>{currentWorld?.title}</strong><p>{currentWorld?.subtitle}</p></div></div><div className="adaptive-gateway-foot"><span>PROFILE-ALIGNED ENTRY</span><span>WORLD NODE / {String(currentWorld?.rank || 1).padStart(2, '0')}</span></div></section>
            <section className="adaptive-stream"><div className="adaptive-panel-heading"><div><span className="adaptive-eyebrow">THE WORLDSTREAM</span><h3>Signals for you<span>.</span></h3></div><span className="adaptive-stream-mark">◎</span></div>{FEED.map((item) => <article className="adaptive-feed-item" key={item.tag}><span className="adaptive-feed-icon">{item.icon}</span><div><small>{item.type}</small><strong>{item.title}</strong><p>{item.body}</p><em>{item.tag}</em></div></article>)}</section></div>
          <footer className="adaptive-footer"><span> E-WORLD <i>·</i> A UNIVERSE THAT ADAPTS TO YOU</span><span>PROFILE ENGINE <b>● ONLINE</b></span></footer>
        </section>
        <aside className="adaptive-insight"><span className="adaptive-eyebrow">YOUR PROFILE SIGNALS</span><div className="adaptive-insight-orb">✧</div><h3>{intelligence.archetype}</h3><p>Your profile is the foundation of a world that evolves with you.</p><div className="adaptive-signal-list"><div><span>INTERESTS</span><b>{String(intelligence.interests.length).padStart(2, '0')}</b></div><div><span>GOALS</span><b>{String(intelligence.goals.length).padStart(2, '0')}</b></div><div><span>EXPERIENCE</span><b>{intelligence.experienceMode.toUpperCase()}</b></div><div><span>AGE BAND</span><b>{intelligence.ageGroup || 'SET'}</b></div></div><div className="adaptive-interest-tags">{intelligence.interests.slice(0, 8).map((interest) => <span key={interest}>{interest}</span>)}</div><label className="adaptive-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a world..." /></label><div className="adaptive-insight-note"><i>✦</i><span>Personalization grows as you explore and shape your world.</span></div></aside>
      </div>
    </main>
  );
}
