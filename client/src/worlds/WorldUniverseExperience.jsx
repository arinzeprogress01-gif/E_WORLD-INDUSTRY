import { useEffect, useMemo, useRef, useState } from "react";
import { WORLD_REGISTRY } from "./world-registry.js";
import { getDeviceProfile } from "../performance/device-profile.js";
import "./world-universe-experience.css";

const PALETTE = ["#83dce8", "#b9a2ff", "#f0a8cf", "#8ce5c9", "#e9c78b", "#86b9f5", "#d8a7ff", "#8ed8b5", "#f0b18b", "#a6c8f4", "#e8d58d", "#9cb5e9"];

function positionFor(index, total) {
  const ring = Math.floor(index / 4);
  const slot = index % 4;
  const angle = (slot / 4) * Math.PI * 2 + ring * 0.38;
  const radius = 2.7 + ring * 0.8;
  return [Math.cos(angle) * radius, (1 - ring) * 1.05 + Math.sin(angle * 2) * 0.28, Math.sin(angle) * radius];
}

function makeLabelTexture(THREE, title, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  const radius = 22;
  context.beginPath();
  context.roundRect(5, 8, 630, 112, radius);
  context.fillStyle = "rgba(5, 13, 29, 0.88)";
  context.fill();
  context.strokeStyle = `${color}cc`;
  context.lineWidth = 3;
  context.stroke();
  context.fillStyle = color;
  context.beginPath();
  context.arc(38, 64, 8, 0, Math.PI * 2);
  context.fill();
  context.font = "700 36px Arial, sans-serif";
  context.textBaseline = "middle";
  context.fillStyle = "#f1f8ff";
  context.fillText(title.toUpperCase(), 66, 65, 540);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function WorldUniverseExperience({ activeWorldId = "discover", onSelectWorld = () => {}, onEnterWorld = () => {} }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneState = useRef(null);
  const [selectedId, setSelectedId] = useState(activeWorldId);
  const [mode, setMode] = useState("loading");
  const [zoom, setZoom] = useState(9.5);
  const [showWorldList, setShowWorldList] = useState(false);
  const selected = useMemo(() => WORLD_REGISTRY.find((world) => world.id === selectedId) || WORLD_REGISTRY[0], [selectedId]);

  useEffect(() => setSelectedId(activeWorldId), [activeWorldId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return undefined;
    const device = getDeviceProfile();
    if (!device.allow3D) { setMode("fallback"); return undefined; }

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
    let dragging = false;
    let dragged = false;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let targetZoom = 9.5;
    let currentZoom = 9.5;

    const choose = (id) => {
      setSelectedId(id);
      onSelectWorld(id);
      const node = nodes.find((entry) => entry.world.id === id);
      if (node && selectionHalo) selectionHalo.position.copy(node.mesh.position);
      nodes.forEach((entry) => entry.mesh.scale.setScalar(entry.world.id === id ? 1.34 : 1));
    };

    const pointFromEvent = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
    };

    const onPointerDown = (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      dragging = true;
      dragged = false;
      downX = lastX = event.clientX;
      downY = lastY = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (dragging && universe) {
        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;
        if (Math.abs(event.clientX - downX) + Math.abs(event.clientY - downY) > 6) dragged = true;
        universe.rotation.y += dx * 0.005;
        universe.rotation.x = Math.max(-0.68, Math.min(0.68, universe.rotation.x + dy * 0.003));
        lastX = event.clientX;
        lastY = event.clientY;
      } else if (raycaster && pointer && camera) {
        pointFromEvent(event);
        const hits = raycaster.intersectObjects(nodes.flatMap((entry) => [entry.mesh, entry.label]), false);
        canvas.style.cursor = hits.length ? "pointer" : "grab";
      }
    };

    const onPointerUp = (event) => {
      if (!dragging) return;
      dragging = false;
      if (!dragged && raycaster && pointer && camera) {
        pointFromEvent(event);
        const hit = raycaster.intersectObjects(nodes.flatMap((entry) => [entry.mesh, entry.label]), false)[0];
        if (hit) {
          const id = hit.object.userData.worldId;
          if (id) choose(id);
        }
      }
    };

    const onWheel = (event) => {
      event.preventDefault();
      targetZoom = Math.max(5.5, Math.min(16, targetZoom + event.deltaY * 0.008));
      setZoom(targetZoom);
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
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, device.maxPixelRatio || 1.5));
        renderer.setClearColor(0x000000, 0);
        universe = new THREE.Group();
        scene.add(universe);
        scene.add(new THREE.AmbientLight(0x9db8df, 1.8));
        const keyLight = new THREE.PointLight(0x70d8ee, 7, 28);
        keyLight.position.set(0, 3, 4);
        scene.add(keyLight);

        const core = new THREE.Group();
        const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.72, 40, 40), new THREE.MeshBasicMaterial({ color: 0x143b68, transparent: true, opacity: 0.86 }));
        const coreWire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 2), new THREE.MeshBasicMaterial({ color: 0x8bdff0, wireframe: true, transparent: true, opacity: 0.48 }));
        const coreRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.014, 8, 120), new THREE.MeshBasicMaterial({ color: 0x9ce7f4, transparent: true, opacity: 0.82 }));
        coreRing.rotation.x = 1.05;
        core.add(coreSphere, coreWire, coreRing);
        universe.add(core);

        const branchMaterial = new THREE.LineBasicMaterial({ color: 0x64a9ca, transparent: true, opacity: 0.32 });
        universe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -2.3, 0), new THREE.Vector3(0, -1.2, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(0, 2.3, 0)]), branchMaterial));

        const starPositions = [];
        for (let index = 0; index < 700; index += 1) {
          starPositions.push((Math.random() - 0.5) * 42, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 42);
        }
        const starGeometry = new THREE.BufferGeometry();
        starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
        const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xa9c9e8, size: 0.025, transparent: true, opacity: 0.7 }));
        scene.add(stars);

        const nodeGeometry = new THREE.IcosahedronGeometry(0.23, 2);
        WORLD_REGISTRY.forEach((world, index) => {
          const position = positionFor(index, WORLD_REGISTRY.length);
          const color = new THREE.Color(PALETTE[index % PALETTE.length]);
          const mesh = new THREE.Mesh(nodeGeometry, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.72, metalness: 0.24, roughness: 0.34 }));
          mesh.position.set(...position);
          mesh.userData.worldId = world.id;
          universe.add(mesh);

          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.009, 6, 56), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.64 }));
          halo.position.copy(mesh.position);
          halo.rotation.x = 1.1 + index * 0.07;
          universe.add(halo);

          const labelTexture = makeLabelTexture(THREE, world.title, PALETTE[index % PALETTE.length]);
          const labelMaterial = new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthTest: false, depthWrite: false });
          const label = new THREE.Sprite(labelMaterial);
          label.position.set(position[0] * 1.08, position[1] + 0.43, position[2] * 1.08);
          label.scale.set(1.42, 0.285, 1);
          label.userData.worldId = world.id;
          universe.add(label);

          const branchPoints = [new THREE.Vector3(0, position[1] * 0.28, 0), new THREE.Vector3(position[0] * 0.48, position[1] * 0.68, position[2] * 0.48), new THREE.Vector3(...position)];
          universe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(branchPoints), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.43 })));
          nodes.push({ world, mesh, label });
        });

        WORLD_REGISTRY.forEach((world) => world.connections.forEach((targetId) => {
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
          initial.mesh.scale.setScalar(1.34);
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
        setMode("webgl");

        const animate = () => {
          if (disposed) return;
          frame = requestAnimationFrame(animate);
          if (!visible) return;
          currentZoom += (targetZoom - currentZoom) * 0.075;
          camera.position.z = currentZoom;
          if (!device.reducedMotion && !dragging) {
            universe.rotation.y += 0.00055;
            core.rotation.y += 0.0012;
            selectionHalo.rotation.z += 0.002;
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
    // The WebGL scene is initialized once; selection is mirrored into the scene below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { sceneState.current?.choose(selectedId); }, [selectedId]);
  useEffect(() => { sceneState.current?.setZoom(zoom); }, [zoom]);

  const enterSelected = () => onEnterWorld(selected.id);

  return (
    <main className="world-universe" aria-label="E-WORLD cosmic universe">
      <div className="universe-topline">
        <a className="universe-wordmark" href="#world-home" onClick={(event) => { event.preventDefault(); onEnterWorld(null); }} aria-label="Return to E-WORLD universe"><span>E</span> E-WORLD</a>
        <div className="universe-topline-meta"><i /> THE CONNECTED DIGITAL UNIVERSE <b>12 WORLDS</b></div>
        <span className="universe-instruction">DRAG TO EXPLORE · SELECT A WORLD</span>
      </div>

      <section className={`world-universe-stage ${mode === "fallback" ? "is-fallback" : ""}`} ref={hostRef} aria-label="Interactive 3D cosmic tree">
        {mode === "loading" && <div className="world-universe-loading"><span className="universe-loader-orb" /> FORMING YOUR UNIVERSE</div>}
        <canvas ref={canvasRef} className="world-universe-canvas" aria-label="Three-dimensional cosmic tree. Select a labeled world node to inspect it; use the world directory for keyboard navigation." />
        {mode === "fallback" && <div className="world-universe-fallback"><div className="world-universe-fallback-core">E</div><p>3D navigation is unavailable on this device. Use the world directory to enter a destination.</p></div>}
        <div className="universe-center-caption"><span>ONE IDENTITY</span><i /> <span>CONNECTED EXPERIENCES</span><i /> <span>ONE UNIVERSE</span></div>
        <div className="universe-zoom"><span>ZOOM</span><input aria-label="Zoom cosmic tree" type="range" min="5.5" max="16" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /><span>{zoom.toFixed(1)}×</span></div>
      </section>

      <section className="universe-selected" aria-live="polite">
        <div className="universe-selected-mark"><span>{selected.icon}</span></div>
        <div className="universe-selected-copy"><span>{selected.category} <i /> {selected.status === "foundation" ? "WORLD FOUNDATION" : "INTEGRATION READY"}</span><h1>{selected.title}</h1><p>{selected.description}</p><small>CONNECTED WORLDS: {selected.connections.map((id) => WORLD_REGISTRY.find((world) => world.id === id)?.title).filter(Boolean).join(" · ")}</small></div>
        <button className="universe-enter-button" type="button" onClick={enterSelected}>ENTER WORLD <b>↗</b></button>
      </section>

      <div className="universe-directory-toggle"><button type="button" onClick={() => setShowWorldList((value) => !value)} aria-expanded={showWorldList}>{showWorldList ? "HIDE WORLD DIRECTORY" : "OPEN WORLD DIRECTORY"} <span>{showWorldList ? "−" : "+"}</span></button><span>ACCESSIBLE NAVIGATION</span></div>
      {showWorldList && <nav className="world-universe-world-list" aria-label="World directory">{WORLD_REGISTRY.map((world, index) => <button type="button" key={world.id} className={selectedId === world.id ? "is-selected" : ""} onClick={() => { setSelectedId(world.id); onSelectWorld(world.id); }}><span>{String(index + 1).padStart(2, "0")}</span><b>{world.icon}</b><strong>{world.title}</strong><i>{selectedId === world.id ? "SELECTED" : "SELECT"}</i></button>)}</nav>}
    </main>
  );
}
