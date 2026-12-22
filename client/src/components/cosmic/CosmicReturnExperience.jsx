
import { useEffect, useRef, useState } from "react";
import "./cosmic-return-experience.css";

const RETURN_THRESHOLD = 30 * 60 * 1000;
const EXPERIENCE_DURATION = 8500;

function getUserKey(user) {
    return user?.id || user?._id || user?.email || "current-user";
}

function getStorage(key, storage) {
    try {
        return storage.getItem(key);
    } catch {
        return null;
    }
}

function setStorage(key, value, storage) {
    try {
        storage.setItem(key, value);
    } catch {
        // Storage may be unavailable in private browsing.
    }
}

function createEarthTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1024;

    const context = canvas.getContext("2d");

    const ocean = context.createLinearGradient(0, 0, 0, 1024);
    ocean.addColorStop(0, "#102d54");
    ocean.addColorStop(0.5, "#07508a");
    ocean.addColorStop(1, "#071d42");

    context.fillStyle = ocean;
    context.fillRect(0, 0, canvas.width, canvas.height);

    const continents = [
        [[160, 170], [300, 100], [470, 130], [520, 260], [440, 350], [360, 430], [240, 360], [180, 270]],
        [[420, 440], [510, 480], [560, 650], [500, 820], [420, 760], [390, 590]],
        [[800, 130], [950, 100], [1100, 180], [1050, 300], [930, 340], [820, 260]],
        [[880, 340], [1030, 350], [1080, 520], [1000, 720], [920, 680], [850, 500]],
        [[1200, 160], [1430, 110], [1640, 180], [1770, 300], [1650, 390], [1480, 350], [1350, 430], [1220, 330]],
        [[1450, 480], [1600, 440], [1700, 580], [1600, 760], [1480, 700]],
    ];

    continents.forEach((points, index) => {
        context.beginPath();
        points.forEach(([x, y], pointIndex) => {
            if (pointIndex === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
        });
        context.closePath();

        context.fillStyle = index % 2 === 0 ? "#397c58" : "#598b62";
        context.fill();

        context.strokeStyle = "rgba(174, 205, 143, 0.3)";
        context.lineWidth = 12;
        context.stroke();
    });

    // Polar ice caps.
    context.fillStyle = "rgba(210, 231, 246, 0.8)";
    context.fillRect(0, 0, canvas.width, 35);
    context.fillRect(0, 990, canvas.width, 34);

    // Subtle cloud bands.
    for (let i = 0; i < 65; i += 1) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const width = 30 + Math.random() * 150;

        context.beginPath();
        context.ellipse(x, y, width, 5 + Math.random() * 12, 0, 0, Math.PI * 2);
        context.fillStyle = `rgba(230, 241, 255, ${0.025 + Math.random() * 0.07})`;
        context.fill();
    }

    return canvas;
}

function CosmicScene({ onComplete }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        let animationFrame;
        let renderer;
        let resizeObserver;

        async function startScene() {
            try {
                const THREE = await import("three");

                if (cancelled || !canvasRef.current) return;

                const scene = new THREE.Scene();
                scene.background = new THREE.Color("#02040d");

                const camera = new THREE.PerspectiveCamera(
                    45,
                    window.innerWidth / window.innerHeight,
                    0.1,
                    1000
                );

                camera.position.set(0, 0, 8);

                renderer = new THREE.WebGLRenderer({
                    canvas: canvasRef.current,
                    alpha: false,
                    antialias: true,
                    powerPreference: "high-performance",
                });

                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
                renderer.setSize(window.innerWidth, window.innerHeight);
                renderer.outputColorSpace = THREE.SRGBColorSpace;

                // Deep-space stars.
                const starPositions = new Float32Array(4500 * 3);

                for (let i = 0; i < starPositions.length; i += 3) {
                    starPositions[i] = (Math.random() - 0.5) * 180;
                    starPositions[i + 1] = (Math.random() - 0.5) * 110;
                    starPositions[i + 2] = (Math.random() - 0.5) * 150 - 20;
                }

                const starGeometry = new THREE.BufferGeometry();
                starGeometry.setAttribute(
                    "position",
                    new THREE.BufferAttribute(starPositions, 3)
                );

                const stars = new THREE.Points(
                    starGeometry,
                    new THREE.PointsMaterial({
                        color: "#dceaff",
                        size: 0.16,
                        transparent: true,
                        opacity: 0.9,
                        sizeAttenuation: true,
                    })
                );

                scene.add(stars);

                // Real 3D Earth sphere with a generated surface texture.
                const earthTexture = new THREE.CanvasTexture(createEarthTexture());
                earthTexture.colorSpace = THREE.SRGBColorSpace;

                const earth = new THREE.Mesh(
                    new THREE.SphereGeometry(1.65, 96, 96),
                    new THREE.MeshPhongMaterial({
                        map: earthTexture,
                        shininess: 22,
                        specular: new THREE.Color("#315a85"),
                    })
                );

                scene.add(earth);

                // Atmospheric halo surrounding the Earth.
                const atmosphere = new THREE.Mesh(
                    new THREE.SphereGeometry(1.78, 96, 96),
                    new THREE.MeshBasicMaterial({
                        color: "#369bff",
                        transparent: true,
                        opacity: 0.17,
                        side: THREE.BackSide,
                    })
                );

                scene.add(atmosphere);

                // Lighting.
                scene.add(new THREE.AmbientLight("#9bbce8", 1.1));

                const sunlight = new THREE.DirectionalLight("#fff1d5", 2.5);
                sunlight.position.set(-4, 3, 5);
                scene.add(sunlight);

                const startTime = performance.now();

                function animate(now) {
                    if (cancelled) return;

                    const elapsed = now - startTime;
                    const progress = Math.min(elapsed / EXPERIENCE_DURATION, 1);

                    // Smooth cinematic approach.
                    const eased = 1 - Math.pow(1 - progress, 3);

                    camera.position.z = 8 - eased * 5.1;
                    camera.position.x = Math.sin(progress * Math.PI) * 0.35;
                    camera.lookAt(0, 0, 0);

                    earth.rotation.y = elapsed * 0.00012;
                    earth.rotation.x = -0.08;

                    stars.rotation.y = elapsed * 0.000008;

                    renderer.render(scene, camera);

                    if (progress < 1) {
                        animationFrame = requestAnimationFrame(animate);
                    }
                }

                resizeObserver = new ResizeObserver(() => {
                    if (!renderer || !canvasRef.current) return;

                    const width = window.innerWidth;
                    const height = window.innerHeight;

                    camera.aspect = width / height;
                    camera.updateProjectionMatrix();
                    renderer.setSize(width, height);
                });

                resizeObserver.observe(canvasRef.current);

                animationFrame = requestAnimationFrame(animate);
            } catch (error) {
                console.error("Cosmic return scene could not start:", error);
            }
        }

        startScene();

        return () => {
            cancelled = true;
            cancelAnimationFrame(animationFrame);
            resizeObserver?.disconnect();

            if (renderer) {
                renderer.dispose();
            }
        };
    }, []);

    return (
        <div className="cosmic-return-scene">
            <canvas ref={canvasRef} aria-hidden="true" />

            <div className="cosmic-return-copy">
                <span className="cosmic-return-eyebrow">
                    YOUR WORLD IS WAITING
                </span>

                <h1>Welcome back to E-WORLD.</h1>

                <p>A universe of possibilities. One world for everyone.</p>
            </div>

            <button
                className="cosmic-return-skip"
                type="button"
                onClick={onComplete}
            >
                Enter E-WORLD <span>→</span>
            </button>
        </div>
    );
}

export default function CosmicReturnExperience({ user }) {
    const [visible, setVisible] = useState(false);
    const userKey = getUserKey(user);

    useEffect(() => {
        const lastActiveKey = `eworld:last-active:${userKey}`;
        const handledKey = `eworld:entry-handled:${userKey}`;

        let finished = false;
        let experienceTimer;
        let initialVisibilityTimer;

        const finish = () => {
            if (finished) return;

            finished = true;
            window.clearTimeout(experienceTimer);
            window.clearTimeout(initialVisibilityTimer);
            setVisible(false);
        };

        const updateActivity = () => {
            setStorage(lastActiveKey, String(Date.now()), localStorage);
        };

        const checkReturn = () => {
            if (document.visibilityState !== "visible") return;

            const previous = Number(getStorage(lastActiveKey, localStorage));
            const elapsed = previous ? Date.now() - previous : 0;

            if (elapsed >= RETURN_THRESHOLD && !finished) {
                setVisible(true);
                experienceTimer = window.setTimeout(finish, EXPERIENCE_DURATION);
            }

            updateActivity();
        };

        const alreadyHandled = getStorage(handledKey, sessionStorage) === "1";

        if (!alreadyHandled) {
            const previous = Number(getStorage(lastActiveKey, localStorage));
            const elapsed = previous ? Date.now() - previous : 0;

            setStorage(handledKey, "1", sessionStorage);

            if (previous && elapsed >= RETURN_THRESHOLD) {
                initialVisibilityTimer = window.setTimeout(() => {
                    if (finished) return;
                    setVisible(true);
                    experienceTimer = window.setTimeout(finish, EXPERIENCE_DURATION);
                }, 0);
            }
        }

        updateActivity();

        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                checkReturn();
            }
        };

        const onActivity = () => {
            if (document.visibilityState !== "visible") return;

            const previous = Number(getStorage(lastActiveKey, localStorage));
            const elapsed = previous ? Date.now() - previous : 0;

            if (elapsed >= RETURN_THRESHOLD && !finished) {
                setVisible(true);
                experienceTimer = window.setTimeout(finish, EXPERIENCE_DURATION);
            }

            updateActivity();
        };

        document.addEventListener("visibilitychange", onVisibilityChange);
        window.addEventListener("focus", onActivity);
        window.addEventListener("pointerdown", onActivity);
        window.addEventListener("keydown", onActivity);
        window.addEventListener("touchstart", onActivity);

        return () => {
            window.clearTimeout(experienceTimer);
            window.clearTimeout(initialVisibilityTimer);
            document.removeEventListener("visibilitychange", onVisibilityChange);
            window.removeEventListener("focus", onActivity);
            window.removeEventListener("pointerdown", onActivity);
            window.removeEventListener("keydown", onActivity);
            window.removeEventListener("touchstart", onActivity);
        };
    }, [userKey]);

    if (!visible) return null;

    return <CosmicScene onComplete={() => setVisible(false)} />;
}
