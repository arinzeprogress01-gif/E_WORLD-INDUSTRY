import { useEffect, useRef, useState } from "react";
import "./application-return-experience.css";

const LAST_ACTIVITY_KEY = "eworld:application:last-activity";
const RETURN_THRESHOLD = 30 * 60 * 1000;
const EXPERIENCE_DURATION = 9000;

function readLastActivity() {
    try {
        return Number(window.localStorage.getItem(LAST_ACTIVITY_KEY)) || 0;
    } catch {
        return 0;
    }
}

function writeLastActivity(timestamp) {
    try {
        window.localStorage.setItem(LAST_ACTIVITY_KEY, String(timestamp));
    } catch {
        // The experience remains usable when browser storage is unavailable.
    }
}

function ApplicationReturnScene({ onComplete }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        let animationFrame = 0;
        let renderer;
        let resizeObserver;
        let resizeHandler;
        let scene;

        async function startScene() {
            try {
                const THREE = await import("three");
                if (cancelled || !canvasRef.current) return;

                scene = new THREE.Scene();
                scene.background = new THREE.Color("#05090d");
                scene.fog = new THREE.FogExp2("#05090d", 0.035);

                const camera = new THREE.PerspectiveCamera(
                    43,
                    window.innerWidth / window.innerHeight,
                    0.1,
                    100
                );
                const cameraStart = new THREE.Vector3(0, 10, 17);
                const cameraEnd = new THREE.Vector3(0, 7.1, 12.5);
                camera.position.copy(cameraStart);
                camera.lookAt(0, 1.2, 0);

                renderer = new THREE.WebGLRenderer({
                    canvas: canvasRef.current,
                    antialias: true,
                    alpha: false,
                    powerPreference: "high-performance",
                });
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
                renderer.setSize(window.innerWidth, window.innerHeight);
                renderer.outputColorSpace = THREE.SRGBColorSpace;
                renderer.toneMapping = THREE.ACESFilmicToneMapping;
                renderer.toneMappingExposure = 1.12;

                scene.add(new THREE.AmbientLight("#9aaab2", 1.15));

                const keyLight = new THREE.DirectionalLight("#d8e4e8", 2.1);
                keyLight.position.set(-5, 10, 7);
                scene.add(keyLight);

                const circuitLight = new THREE.PointLight("#55b9c8", 2.0, 18);
                circuitLight.position.set(0, 2.5, 0);
                scene.add(circuitLight);

                const floorGrid = new THREE.GridHelper(19, 48, 0x24434a, 0x14242a);
                floorGrid.position.y = 0.015;
                floorGrid.material.transparent = true;
                floorGrid.material.opacity = 0.34;
                scene.add(floorGrid);

                const bars = [];
                const bodyGeometry = new THREE.BoxGeometry(0.13, 1, 0.13);
                const accentGeometry = new THREE.BoxGeometry(0.018, 1, 0.018);
                const capGeometry = new THREE.BoxGeometry(0.16, 0.055, 0.16);

                const bodyMaterials = [
                    new THREE.MeshStandardMaterial({
                        color: "#18242a",
                        metalness: 0.82,
                        roughness: 0.3,
                        emissive: "#071116",
                        emissiveIntensity: 0.7,
                    }),
                    new THREE.MeshStandardMaterial({
                        color: "#202d33",
                        metalness: 0.88,
                        roughness: 0.26,
                        emissive: "#0a171c",
                        emissiveIntensity: 0.8,
                    }),
                ];
                const accentMaterial = new THREE.MeshStandardMaterial({
                    color: "#5b9da5",
                    metalness: 0.55,
                    roughness: 0.24,
                    emissive: "#246a73",
                    emissiveIntensity: 1.35,
                });
                const capMaterial = new THREE.MeshStandardMaterial({
                    color: "#8baeb2",
                    metalness: 0.5,
                    roughness: 0.22,
                    emissive: "#285b62",
                    emissiveIntensity: 1.1,
                });

                const columns = 25;
                const rows = 13;
                for (let row = 0; row < rows; row += 1) {
                    for (let column = 0; column < columns; column += 1) {
                        const x = (column - (columns - 1) / 2) * 0.52;
                        const z = (row - (rows - 1) / 2) * 0.52;
                        const phase = column * 0.47 + row * 0.31;
                        const baseHeight = 0.65 + ((column * 7 + row * 11) % 9) * 0.27;

                        const body = new THREE.Mesh(
                            bodyGeometry,
                            bodyMaterials[(column + row) % bodyMaterials.length]
                        );
                        const accent = (column + row) % 4 === 0
                            ? new THREE.Mesh(accentGeometry, accentMaterial)
                            : null;
                        const cap = (column * 3 + row) % 5 === 0
                            ? new THREE.Mesh(capGeometry, capMaterial)
                            : null;

                        body.position.set(x, baseHeight / 2, z);
                        body.scale.y = baseHeight;
                        scene.add(body);

                        if (accent) {
                            accent.position.set(x + 0.045, baseHeight / 2, z - 0.045);
                            accent.scale.y = baseHeight;
                            scene.add(accent);
                        }

                        if (cap) {
                            cap.position.set(x, baseHeight + 0.035, z);
                            scene.add(cap);
                        }

                        bars.push({ body, accent, cap, baseHeight, phase });
                    }
                }

                const traceMaterial = new THREE.LineBasicMaterial({
                    color: "#39747b",
                    transparent: true,
                    opacity: 0.76,
                });
                const traceHighlight = new THREE.LineBasicMaterial({
                    color: "#75aeb3",
                    transparent: true,
                    opacity: 0.88,
                });

                function addTrace(points, highlighted = false) {
                    const geometry = new THREE.BufferGeometry().setFromPoints(
                        points.map(([x, z]) => new THREE.Vector3(x, 0.075, z))
                    );
                    const line = new THREE.Line(
                        geometry,
                        highlighted ? traceHighlight : traceMaterial
                    );
                    scene.add(line);
                }

                addTrace([[-7.2, -3.2], [-5.8, -3.2], [-5.8, -1.8], [-3.9, -1.8]]);
                addTrace([[-6.8, 2.8], [-4.8, 2.8], [-4.8, 1.5], [-2.8, 1.5]], true);
                addTrace([[7.1, -2.7], [5.4, -2.7], [5.4, -1.2], [3.8, -1.2]]);
                addTrace([[7.0, 2.6], [5.1, 2.6], [5.1, 1.2], [3.1, 1.2]], true);
                addTrace([[-7.0, 0], [-5.4, 0], [-5.4, 0.9], [-3.8, 0.9]]);
                addTrace([[7.0, 0.2], [5.7, 0.2], [5.7, -0.7], [4.0, -0.7]]);

                const nodeGeometry = new THREE.SphereGeometry(0.065, 10, 10);
                const nodeMaterial = new THREE.MeshStandardMaterial({
                    color: "#8bb7bb",
                    emissive: "#347e86",
                    emissiveIntensity: 1.5,
                    metalness: 0.35,
                    roughness: 0.25,
                });
                const nodePositions = [
                    [-5.8, -3.2], [-5.8, -1.8], [-4.8, 2.8], [-4.8, 1.5],
                    [5.4, -2.7], [5.4, -1.2], [5.1, 2.6], [5.1, 1.2],
                    [-5.4, 0], [-5.4, 0.9], [5.7, 0.2], [5.7, -0.7],
                ];
                nodePositions.forEach(([x, z]) => {
                    const node = new THREE.Mesh(nodeGeometry, nodeMaterial);
                    node.position.set(x, 0.105, z);
                    scene.add(node);
                });

                const pulseGeometry = new THREE.SphereGeometry(0.045, 8, 8);
                const pulseMaterial = new THREE.MeshBasicMaterial({ color: "#b3d0d1" });
                const pulses = Array.from({ length: 5 }, (_, index) => {
                    const pulse = new THREE.Mesh(pulseGeometry, pulseMaterial);
                    scene.add(pulse);
                    return { mesh: pulse, offset: index * 0.2 };
                });

                const startTime = performance.now();
                const resize = () => {
                    if (!renderer || !canvasRef.current) return;
                    const width = window.innerWidth;
                    const height = window.innerHeight;
                    camera.aspect = width / height;
                    camera.updateProjectionMatrix();
                    renderer.setSize(width, height);
                };

                if (typeof ResizeObserver !== "undefined") {
                    resizeObserver = new ResizeObserver(resize);
                    resizeObserver.observe(canvasRef.current.parentElement);
                } else {
                    resizeHandler = resize;
                    window.addEventListener("resize", resizeHandler);
                }

                function animate(now) {
                    if (cancelled) return;
                    const elapsed = now - startTime;
                    const progress = Math.min(elapsed / EXPERIENCE_DURATION, 1);
                    const eased = 1 - Math.pow(1 - progress, 3);

                    camera.position.lerpVectors(cameraStart, cameraEnd, eased);
                    camera.lookAt(0, 1.15, 0);

                    bars.forEach(({ body, accent, cap, baseHeight, phase }) => {
                        const wave = Math.sin(elapsed * 0.00115 + phase) * 0.28
                            + Math.sin(elapsed * 0.00053 + phase * 1.7) * 0.13;
                        const height = Math.max(0.48, baseHeight + wave);
                        body.scale.y = height;
                        body.position.y = height / 2;
                        if (accent) {
                            accent.scale.y = height;
                            accent.position.y = height / 2;
                        }
                        if (cap) cap.position.y = height + 0.035;
                    });

                    pulses.forEach(({ mesh, offset }) => {
                        const travel = ((elapsed * 0.00032 + offset) % 1) * 14 - 7;
                        mesh.position.set(travel, 0.13, -3.2);
                    });

                    renderer.render(scene, camera);
                    animationFrame = requestAnimationFrame(animate);
                }

                animationFrame = requestAnimationFrame(animate);
            } catch (error) {
                console.error("E-WORLD application return scene could not start:", error);
            }
        }

        startScene();

        return () => {
            cancelled = true;
            cancelAnimationFrame(animationFrame);
            resizeObserver?.disconnect();
            if (resizeHandler) window.removeEventListener("resize", resizeHandler);

            if (scene) {
                scene.traverse((object) => {
                    object.geometry?.dispose?.();
                    if (Array.isArray(object.material)) {
                        object.material.forEach((material) => material.dispose());
                    } else {
                        object.material?.dispose?.();
                    }
                });
            }

            renderer?.dispose();
        };
    }, []);

    return (
        <div className="application-return-scene">
            <canvas ref={canvasRef} aria-hidden="true" />
            <div className="application-return-vignette" />

            <div className="application-return-system-label">
                <span className="application-return-indicator" />
                E-WORLD / NETWORK ACTIVE
            </div>

            <div className="application-return-copy">
                <span className="application-return-eyebrow">
                    SYSTEM RECONNECTED
                </span>
                <h1>Your world is ready.</h1>
                <p>Re-enter a world of possibilities.</p>
            </div>

            <button
                className="application-return-enter"
                type="button"
                onClick={onComplete}
            >
                ENTER E-WORLD <span aria-hidden="true">↗</span>
            </button>

            <div className="application-return-progress" />
        </div>
    );
}

export default function ApplicationReturnExperience() {
    const [visible, setVisible] = useState(false);
    const triggeredRef = useRef(false);

    useEffect(() => {
        const evaluateReturn = () => {
            const now = Date.now();
            const previous = readLastActivity();

            if (
                previous > 0 &&
                now - previous >= RETURN_THRESHOLD &&
                !triggeredRef.current
            ) {
                triggeredRef.current = true;
                setVisible(true);
            }

            writeLastActivity(now);
        };

        // This runs on every application load, including before authentication.
        evaluateReturn();

        const handleVisibility = () => {
            if (document.visibilityState === "visible") evaluateReturn();
        };

        document.addEventListener("visibilitychange", handleVisibility);
        window.addEventListener("focus", evaluateReturn);
        window.addEventListener("pointerdown", evaluateReturn);
        window.addEventListener("keydown", evaluateReturn);
        window.addEventListener("touchstart", evaluateReturn);
        window.addEventListener("scroll", evaluateReturn, { passive: true });

        return () => {
            document.removeEventListener("visibilitychange", handleVisibility);
            window.removeEventListener("focus", evaluateReturn);
            window.removeEventListener("pointerdown", evaluateReturn);
            window.removeEventListener("keydown", evaluateReturn);
            window.removeEventListener("touchstart", evaluateReturn);
            window.removeEventListener("scroll", evaluateReturn);
        };
    }, []);

    useEffect(() => {
        if (!visible) return undefined;
        const timer = window.setTimeout(() => setVisible(false), EXPERIENCE_DURATION);
        return () => window.clearTimeout(timer);
    }, [visible]);

    if (!visible) return null;

    return <ApplicationReturnScene onComplete={() => setVisible(false)} />;
}
