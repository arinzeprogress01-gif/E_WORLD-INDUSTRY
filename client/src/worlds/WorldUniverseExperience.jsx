import { useEffect, useMemo, useRef, useState } from "react";
import { WORLD_REGISTRY } from "./world-registry.js";
import { buildMemberIntelligence } from "../dashboard/profile-intelligence.js";
import PersonalizationControlPanel from "../dashboard/PersonalizationControlPanel.jsx";
import { getDeviceProfile } from "../performance/device-profile.js";
import "./world-universe-experience.css";
import "../human-interface.css";

const PALETTE = ["#83dce8", "#b9a2ff", "#f0a8cf", "#8ce5c9", "#e9c78b", "#86b9f5", "#d8a7ff", "#8ed8b5", "#f0b18b", "#a6c8f4", "#e8d58d", "#9cb5e9"];

function positionFor(index, total, layout) {
  if (layout === "grid") {
    const column = index % 4;
    const row = Math.floor(index / 4);
    return [(column - 1.5) * 2.15, 1.65 - row * 1.65, ((column + row) % 2 ? -0.65 : 0.65)];
  }
  if (layout === "observatory") {
    const ring = Math.floor(index / 4);
    const angle = (index % 4) * (Math.PI / 2) + ring * 0.24;
    const radius = 2.45 + ring * 0.82;
    return [Math.cos(angle) * radius, (1 - ring) * 0.9, Math.sin(angle) * radius * 0.88];
  }
  if (layout === "kinetic") {
    const angle = (index / total) * Math.PI * 2;
    const radius = 3.05 + (index % 3) * 0.48;
    return [Math.cos(angle) * radius, Math.sin(index * 1.72) * 1.55, Math.sin(angle) * radius * 0.74];
  }
  if (layout === "nebula") {
    const angle = index * 2.3999632297;
    const radius = 1.9 + Math.sqrt(index + 1) * 0.76;
    return [Math.cos(angle) * radius, Math.sin(index * 1.91) * 1.9, Math.sin(angle) * radius * 0.8];
  }
  if (layout === "spiral") {
    const angle = index * 2.12;
    const radius = 1.65 + index * 0.31;
    return [Math.cos(angle) * radius, (index - (total - 1) / 2) * 0.31, Math.sin(angle) * radius];
  }
  if (layout === "orbit") {
    const angle = (index / total) * Math.PI * 2;
    const radius = 3.35 + (index % 2) * 0.42;
    return [Math.cos(angle) * radius, Math.sin(angle * 2) * 0.5, Math.sin(angle) * radius * 0.82];
  }
  // Constellation: a golden-angle arrangement makes the highest-ranked
  // destinations cluster nearer to the personal-world core.
  const angle = index * 2.3999632297;
  const radius = 1.85 + Math.sqrt(index + 1) * 0.88;
  return [Math.cos(angle) * radius, Math.sin(index * 1.37) * 1.35, Math.sin(angle) * radius];
}

function adaptPosition(position, experienceLayout, index) {
  const [x, y, z] = position;
  if (experienceLayout === "pathway") return [x * 0.86, y * 1.16, z * 0.74];
  if (experienceLayout === "orbit") return [x * 1.12, y * 0.62, z * 1.12];
  if (experienceLayout === "spiral") {
    const angle = index * 0.055;
    return [x * Math.cos(angle) - z * Math.sin(angle), y * 1.08, x * Math.sin(angle) + z * Math.cos(angle)];
  }
  return [x, y * 1.08, z];
}

function makeLabelTexture(THREE, title, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  const radius = 22;
  context.beginPath();
  context.roundRect(8, 12, 1008, 232, 30);
  context.fillStyle = "rgba(5, 13, 29, 0.88)";
  context.fill();
  context.strokeStyle = `${color}cc`;
  context.lineWidth = 4;
  context.stroke();
  context.fillStyle = color;
  context.beginPath();
  context.arc(62, 128, 12, 0, Math.PI * 2);
  context.fill();
  context.font = "800 66px Arial, sans-serif";
  context.textBaseline = "middle";
  context.fillStyle = "#f1f8ff";
  context.fillText(title.toUpperCase(), 108, 130, 870);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

export default function WorldUniverseExperience({ activeWorldId, profile = {}, user = {}, onUpdateProfile, onSelectWorld = () => {}, onEnterWorld = () => {} }) {
  const personalization = useMemo(() => buildMemberIntelligence(profile, user), [profile, user]);
  const personalizedWorlds = useMemo(() => {
    const byId = new Map(WORLD_REGISTRY.map((world) => [world.id, world]));
    return personalization.rankedWorldIds.map((id) => byId.get(id)).filter(Boolean);
  }, [personalization]);
  const initialWorldId = activeWorldId || personalization.rankedWorldIds[0] || "discover";
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneState = useRef(null);
  const [localSelectedId, setLocalSelectedId] = useState(initialWorldId);
  const selectedId = activeWorldId || localSelectedId;
  const [mode, setMode] = useState(() => getDeviceProfile().allow3D ? "loading" : "fallback");
  const [zoom, setZoom] = useState(() => personalization.density === "minimal" ? 10.8 : personalization.density === "rich" ? 8.8 : 9.5);
  const [showWorldList, setShowWorldList] = useState(false);
  const [showPersonalization, setShowPersonalization] = useState(false);
  const selected = useMemo(() => WORLD_REGISTRY.find((world) => world.id === selectedId) || WORLD_REGISTRY[0], [selectedId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return undefined;
    const device = getDeviceProfile();
    if (!device.allow3D) return undefined;

    let disposed = false;
    let visible = true;
    let frame = 0;
    let renderer;
    let scene;
    let camera;
    let universe;
    let resizeObserver;
    let intersectionObserver;
    let raycaster;
    let pointer;
    let nodes = [];
    let selectionHalo;
    let dragged = false;
    let downX = 0;
    let downY = 0;
    let isRotating = false;
    let previousX = 0;
    let previousY = 0;
    let rotationVelocity = 0;
    let rotationXVelocity = 0;
    let targetZoom = zoom;
    let currentZoom = zoom;

    const choose = (id) => {
      setLocalSelectedId(id);
      onSelectWorld(id);
      const node = nodes.find((entry) => entry.world.id === id);
      if (node && selectionHalo) selectionHalo.position.copy(node.mesh.position);
      nodes.forEach((entry) => entry.mesh.scale.setScalar(entry.baseScale * (entry.world.id === id ? 1.15 : 1)));
    };

    const pointFromEvent = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
    };

    const onPointerDown = (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      downX = previousX = event.clientX;
      downY = previousY = event.clientY;
      dragged = false;
      isRotating = true;
      rotationVelocity = 0;
      rotationXVelocity = 0;
      canvas.classList.add("is-rotating");
      canvas.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (isRotating) {
        const deltaX = event.clientX - previousX;
        const deltaY = event.clientY - previousY;
        if (Math.abs(event.clientX - downX) + Math.abs(event.clientY - downY) > 5) dragged = true;
        if (dragged && universe) {
          universe.rotation.y += deltaX * 0.006;
          universe.rotation.x = Math.max(-0.55, Math.min(0.55, universe.rotation.x + deltaY * 0.003));
          rotationVelocity = deltaX * 0.0009;
          rotationXVelocity = deltaY * 0.00045;
        }
        previousX = event.clientX;
        previousY = event.clientY;
      }
      if (raycaster && pointer && camera) {
        pointFromEvent(event);
        const hits = raycaster.intersectObjects(nodes.flatMap((entry) => [entry.mesh, entry.label]), false);
        canvas.style.cursor = isRotating ? "grabbing" : hits.length ? "pointer" : "grab";
      }
    };

    const onPointerUp = (event) => {
      isRotating = false;
      canvas.classList.remove("is-rotating");
      if (canvas.hasPointerCapture?.(event.pointerId)) canvas.releasePointerCapture?.(event.pointerId);
      if (dragged || !raycaster || !pointer || !camera) return;
      pointFromEvent(event);
      const hit = raycaster.intersectObjects(nodes.flatMap((entry) => [entry.mesh, entry.label]), false)[0];
      if (hit) {
        const id = hit.object.userData.worldId;
        if (id) choose(id);
      }
    };

    const onWheel = (event) => {
      event.preventDefault();
      const nextZoom = Math.max(5.5, Math.min(16, targetZoom + Math.sign(event.deltaY) * 0.55));
      targetZoom = nextZoom;
      setZoom(nextZoom);
    };

    const onVisibility = () => { visible = !document.hidden; };
    const cleanupListeners = () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", onVisibility);
    };

    (async () => {
      try {
        const THREE = await import("three");
        if (disposed || !canvasRef.current) return;
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(43, 1, 0.1, 120);
        camera.position.set(0, 0.1, currentZoom);
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: device.tier === "rich", powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, device.tier === "rich" ? 2.25 : 1.85));
        renderer.setClearColor(0x000000, 0);
        universe = new THREE.Group();
        scene.add(universe);
        const accent = new THREE.Color(personalization.palette[0]);
        const secondaryAccent = new THREE.Color(personalization.palette[1]);
        scene.add(new THREE.AmbientLight(accent, personalization.density === "minimal" ? 2.05 : 1.8));
        const keyLight = new THREE.PointLight(accent, personalization.density === "rich" ? 8 : 6.5, 28);
        keyLight.position.set(0, 3, 4);
        scene.add(keyLight);

        const core = new THREE.Group();
        const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.72, 40, 40), new THREE.MeshBasicMaterial({ color: secondaryAccent, transparent: true, opacity: 0.86 }));
        const coreWire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 2), new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.48 }));
        const coreRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.014, 8, 120), new THREE.MeshBasicMaterial({ color: secondaryAccent, transparent: true, opacity: 0.82 }));
        coreRing.rotation.x = 1.05;
        core.add(coreSphere, coreWire, coreRing);
        universe.add(core);

        const branchMaterial = new THREE.LineBasicMaterial({ color: 0x64a9ca, transparent: true, opacity: 0.32 });
        universe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -2.3, 0), new THREE.Vector3(0, -1.2, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(0, 2.3, 0)]), branchMaterial));

        const starPositions = [];
        const starCount = personalization.density === "minimal" ? 360 : personalization.density === "rich" ? 980 : 700;
        for (let index = 0; index < starCount; index += 1) {
          starPositions.push((Math.random() - 0.5) * 42, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 42);
        }
        const starGeometry = new THREE.BufferGeometry();
        starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
        const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xa9c9e8, size: 0.025, transparent: true, opacity: 0.7 }));
        scene.add(stars);

        const nodeGeometry = new THREE.IcosahedronGeometry(0.23, 2);
        personalizedWorlds.forEach((world, index) => {
          const position = adaptPosition(positionFor(index, personalizedWorlds.length, personalization.layout), personalization.experienceLayout, index);
          const color = new THREE.Color(personalization.palette[index % personalization.palette.length] || PALETTE[index % PALETTE.length]);
          const mesh = new THREE.Mesh(nodeGeometry, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.72, metalness: 0.24, roughness: 0.34 }));
          mesh.position.set(...position);
          const rankScale = index < 3 ? 1.18 : index < 6 ? 1.04 : 0.9;
          mesh.scale.setScalar(rankScale);
          mesh.userData.worldId = world.id;
          universe.add(mesh);

          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.009, 6, 56), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.64 }));
          halo.position.copy(mesh.position);
          halo.rotation.x = 1.1 + index * 0.07;
          universe.add(halo);

          const labelTexture = makeLabelTexture(THREE, world.title, personalization.palette[index % personalization.palette.length] || PALETTE[index % PALETTE.length]);
          const labelMaterial = new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthTest: false, depthWrite: false });
          const label = new THREE.Sprite(labelMaterial);
          label.position.set(position[0] * 1.08, position[1] + 0.43, position[2] * 1.08);
          label.scale.set(index < 4 ? 1.9 : 1.62, index < 4 ? 0.46 : 0.39, 1);
          label.userData.worldId = world.id;
          universe.add(label);

          const branchPoints = [new THREE.Vector3(0, position[1] * 0.28, 0), new THREE.Vector3(position[0] * 0.48, position[1] * 0.68, position[2] * 0.48), new THREE.Vector3(...position)];
          universe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(branchPoints), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.43 })));
          nodes.push({ world, mesh, label, baseScale: rankScale });
        });

        personalizedWorlds.forEach((world) => world.connections.forEach((targetId) => {
          if (world.id.localeCompare(targetId) >= 0) return;
          const from = nodes.find((node) => node.world.id === world.id);
          const to = nodes.find((node) => node.world.id === targetId);
          if (!from || !to) return;
          const curve = new THREE.QuadraticBezierCurve3(from.mesh.position, new THREE.Vector3(0, 0.25, 0), to.mesh.position);
          universe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(28)), new THREE.LineBasicMaterial({ color: 0x83b5d2, transparent: true, opacity: 0.2 })));
        }));

        selectionHalo = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.022, 8, 64), new THREE.MeshBasicMaterial({ color: 0xe0faff, transparent: true, opacity: 0.95 }));
        selectionHalo.rotation.x = 1.12;
        universe.add(selectionHalo);
        raycaster = new THREE.Raycaster();
        pointer = new THREE.Vector2();
        const initial = nodes.find((node) => node.world.id === selectedId) || nodes[0];
        if (initial) {
          selectionHalo.position.copy(initial.mesh.position);
          initial.mesh.scale.setScalar((nodes.find((node) => node.world.id === initial.world.id)?.baseScale || 1) * 1.15);
        }

        const resize = () => {
          const { width, height } = host.getBoundingClientRect();
          if (!width || !height) return;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);
        resize();
        intersectionObserver = new IntersectionObserver((entries) => { visible = !document.hidden && Boolean(entries[0]?.isIntersecting); }, { threshold: 0.05 });
        intersectionObserver.observe(host);
        document.addEventListener("visibilitychange", onVisibility);
        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointercancel", onPointerUp);
        canvas.addEventListener("wheel", onWheel, { passive: false });
        canvas.style.cursor = "grab";
        setMode("webgl");

        const animate = () => {
          if (disposed) return;
          frame = requestAnimationFrame(animate);
          if (!visible) return;
          currentZoom += (targetZoom - currentZoom) * 0.075;
          camera.position.z = currentZoom;
          if (!device.reducedMotion) {
            const motionScale = personalization.motion === "gentle" ? 0.35 : personalization.motion === "measured" ? 0.55 : personalization.motion === "flowing" ? 1.35 : 1;
            universe.rotation.y += 0.00055 * motionScale + (isRotating ? 0 : rotationVelocity);
            universe.rotation.x = Math.max(-0.55, Math.min(0.55, universe.rotation.x + (isRotating ? 0 : rotationXVelocity)));
            rotationVelocity *= isRotating ? 1 : 0.94;
            rotationXVelocity *= isRotating ? 1 : 0.94;
            core.rotation.y += 0.0012 * motionScale;
            selectionHalo.rotation.z += 0.002 * motionScale;
          }
          renderer.render(scene, camera);
        };
        animate();
        sceneState.current = { choose, setZoom: (value) => { targetZoom = Math.max(5.5, Math.min(16, value)); } };
      } catch (error) {
        console.error("E-WORLD universe could not initialize WebGL:", error);
        if (!disposed) setMode("fallback");
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      cleanupListeners();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      renderer?.dispose();
      scene?.traverse((object) => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((material) => { material.map?.dispose?.(); material.dispose?.(); });
        else if (object.material) { object.material.map?.dispose?.(); object.material.dispose?.(); }
      });
      sceneState.current = null;
    };
    // Rebuild the scene when a member's saved personal-world configuration changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personalization]);

  useEffect(() => { sceneState.current?.choose(selectedId); }, [selectedId]);
  useEffect(() => { sceneState.current?.setZoom(zoom); }, [zoom]);

  const enterSelected = () => onEnterWorld(selected.id);

  return (
    <main className="world-universe" data-archetype={personalization.archetype} data-experience={personalization.experienceId} data-layout={personalization.layout} data-density={personalization.density} aria-label="E-WORLD personalized cosmic universe">
      <div className="universe-topline">
        <a className="universe-wordmark" href="#world-home" onClick={(event) => { event.preventDefault(); onEnterWorld(null); }} aria-label="Return to E-WORLD universe"><span>E</span> E-WORLD</a>
        <div className="universe-topline-meta"><i /> Your universe <b>12 WORLDS</b></div>
        <span className="universe-instruction">Drag to rotate · Scroll to zoom</span>
      </div>

      <section className="universe-personal-world" aria-label="Your personal E-WORLD configuration">
        <div className="personal-world-copy">
          <span className="personal-world-eyebrow">YOUR UNIVERSE</span>
          <h1>Your <em>universe.</em></h1>
          <p>{personalization.experienceDescription}</p>
          <small className="personal-world-generated-note">COMPOSED FROM YOUR ARCHETYPE · EXPERIENCE STYLE · {personalization.interests.length} INTERESTS · {personalization.goals.length} GOALS</small>
          <div className="personal-world-signals">
            <span className="personal-world-archetype">{personalization.archetypeLabel}</span>
            <span>{personalization.experienceStyle}</span>
            {personalization.interests.slice(0, 4).map((interest) => <span key={interest}>{interest}</span>)}
            {personalization.goals.slice(0, 2).map((goal) => <span className="personal-world-goal" key={goal}>GOAL · {goal}</span>)}
          </div>
        </div>
        <div className="personal-world-orbit-card">
          <span>PRIORITY WORLDS</span>
          <div>{personalization.topWorlds.slice(0, 3).map((id, index) => <b key={id}><i>{String(index + 1).padStart(2, "0")}</i>{WORLD_REGISTRY.find((world) => world.id === id)?.title}</b>)}</div>
          <button type="button" className="personal-world-tune" onClick={() => setShowPersonalization(true)}>Personalize</button>
        </div>
      </section>

      <section className={`world-universe-stage ${mode === "fallback" ? "is-fallback" : ""}`} ref={hostRef} aria-label={`Interactive ${personalization.archetypeLabel} ${personalization.experienceStyle} 3D universe`}>
        {mode === "loading" && <div className="world-universe-loading"><span className="universe-loader-orb" /> Loading universe…</div>}
        <canvas ref={canvasRef} className="world-universe-canvas" aria-label="Interactive three-dimensional universe. Drag to rotate, scroll to zoom, and select a world to inspect it." />
        {mode === "fallback" && <div className="world-universe-fallback"><div className="world-universe-fallback-core">E</div><p>3D navigation is unavailable on this device. Use the world directory to enter a destination.</p></div>}
        <div className="universe-center-caption"><span>E-WORLD</span><i /> <span>12 WORLDS</span><i /> <span></span></div>
        <div className="universe-zoom"><span>ZOOM</span><input aria-label="Zoom cosmic tree" type="range" min="5.5" max="16" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /><span>{zoom.toFixed(1)}×</span></div>
      </section>

      <section className="universe-selected" aria-live="polite">
        <div className="universe-selected-mark"><span>{selected.icon}</span></div>
        <div className="universe-selected-copy"><span>{selected.category} <i /> {selected.status === "foundation" ? "FOUNDATION" : "AVAILABLE"}</span><h1>{selected.title}</h1><p>{selected.description}</p><small>CONNECTED WORLDS: {selected.connections.map((id) => WORLD_REGISTRY.find((world) => world.id === id)?.title).filter(Boolean).join(" · ")}</small></div>
        <button className="universe-enter-button" type="button" onClick={enterSelected}>Open world <b>↗</b></button>
      </section>

      <section className="personal-world-portals" aria-label="Your recommended world pathways">
        <div className="personal-world-portals-heading"><div><span>YOUR WORLDS</span><h2>Recommended</h2><p></p></div><b>01 — 04 <i> / 12</i></b></div>
        <div className="personal-world-portals-grid">{personalization.worlds.slice(0, 4).map((world, index) => <button type="button" key={world.id} className={`personal-world-portal portal-${index + 1}`} style={{ "--portal-accent": personalization.palette[index % personalization.palette.length] }} onClick={() => onEnterWorld(world.id)}><span className="personal-world-portal-top"><i>PATHWAY {String(index + 1).padStart(2, "0")}</i><b>{world.category}</b></span><span className="personal-world-portal-visual"><i /><i /><strong>{world.icon}</strong></span><span className="personal-world-portal-copy"><strong>{world.title}</strong><small>{world.subtitle}</small></span><span className="personal-world-portal-enter">Open world <b>↗</b></span></button>)}</div>
      </section>

      <div className="universe-directory-toggle"><button type="button" onClick={() => setShowWorldList((value) => !value)} aria-expanded={showWorldList}>{showWorldList ? "Hide worlds" : "All worlds"} <span>{showWorldList ? "−" : "+"}</span></button><span>12 worlds</span></div>
      {showWorldList && <nav className="world-universe-world-list" aria-label="World directory">{personalizedWorlds.map((world, index) => <button type="button" key={world.id} className={selectedId === world.id ? "is-selected" : ""} onClick={() => { setLocalSelectedId(world.id); onSelectWorld(world.id); }}><span>{String(index + 1).padStart(2, "0")}</span><b>{world.icon}</b><strong>{world.title}</strong><i>{selectedId === world.id ? "SELECTED" : "SELECT"}</i></button>)}</nav>}
      {showPersonalization && <PersonalizationControlPanel profile={profile} onSave={onUpdateProfile || (async () => { throw new Error("Profile editing is unavailable."); })} onClose={() => setShowPersonalization(false)} />}
    </main>
  );
}
