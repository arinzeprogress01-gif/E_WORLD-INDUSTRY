import { useEffect, useRef } from "react";

export default function OnboardingVisual() {
    const canvasRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        let frameId = 0;
        let renderer;
        let observer;
        let scene;
        let camera;
        let bars;
        let core;
        let rings = [];
        let reducedMotion = false;
        const resizeFallback = () => {
            if (!canvasRef.current || !renderer || !camera) return;
            const { clientWidth, clientHeight } = canvasRef.current;
            if (!clientWidth || !clientHeight) return;
            camera.aspect = clientWidth / clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(clientWidth, clientHeight, false);
        };

        async function initialize() {
            try {
                const THREE = await import("three");
                if (cancelled || !canvasRef.current) return;

                reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
                scene = new THREE.Scene();
                scene.fog = new THREE.FogExp2(0x071016, 0.055);

                camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
                camera.position.set(0, 3.4, 12.8);
                camera.lookAt(0, 1.2, 0);

                renderer = new THREE.WebGLRenderer({
                    canvas: canvasRef.current,
                    alpha: true,
                    antialias: true,
                    powerPreference: "high-performance",
                });
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
                renderer.setSize(canvasRef.current.clientWidth, canvasRef.current.clientHeight);
                renderer.outputColorSpace = THREE.SRGBColorSpace;
                renderer.toneMapping = THREE.ACESFilmicToneMapping;
                renderer.toneMappingExposure = 1.12;

                scene.add(new THREE.AmbientLight(0x9bb2bb, 1.15));
                const keyLight = new THREE.DirectionalLight(0xd8e7eb, 2.2);
                keyLight.position.set(-5, 9, 7);
                scene.add(keyLight);
                const cyanLight = new THREE.PointLight(0x46c5d4, 2.4, 18);
                cyanLight.position.set(0, 2.2, 2.5);
                scene.add(cyanLight);
                const rimLight = new THREE.PointLight(0x648ca5, 1.5, 20);
                rimLight.position.set(5, 1, -5);
                scene.add(rimLight);

                const floor = new THREE.GridHelper(22, 44, 0x28505a, 0x173039);
                floor.position.y = -0.02;
                floor.material.transparent = true;
                floor.material.opacity = 0.38;
                scene.add(floor);

                const barGeometry = new THREE.BoxGeometry(0.12, 1, 0.12);
                const barMaterial = new THREE.MeshStandardMaterial({
                    color: 0x263840,
                    metalness: 0.86,
                    roughness: 0.28,
                    emissive: 0x07191e,
                    emissiveIntensity: 0.9,
                });
                const barCount = 72;
                bars = new THREE.InstancedMesh(barGeometry, barMaterial, barCount);
                bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
                scene.add(bars);
                bars.userData.columns = Array.from({ length: barCount }, (_, index) => ({
                    x: ((index % 12) - 5.5) * 0.43,
                    z: (Math.floor(index / 12) - 2.5) * 0.54 - 0.8,
                    base: 0.55 + ((index * 17) % 11) * 0.13,
                    phase: index * 0.37,
                }));

                const accentMaterial = new THREE.MeshStandardMaterial({
                    color: 0x61d9e5,
                    emissive: 0x2cbdcf,
                    emissiveIntensity: 1.8,
                    metalness: 0.5,
                    roughness: 0.25,
                });
                const accents = new THREE.Group();
                for (let index = 0; index < 18; index += 1) {
                    const node = new THREE.Mesh(
                        new THREE.SphereGeometry(0.035, 10, 10),
                        accentMaterial
                    );
                    node.position.set(
                        ((index % 6) - 2.5) * 0.88,
                        0.25 + ((index * 7) % 5) * 0.55,
                        -1.2 - Math.floor(index / 6) * 1.25
                    );
                    accents.add(node);
                }
                scene.add(accents);

                core = new THREE.Group();
                core.position.set(0, 2.05, -0.5);
                const coreGeometry = new THREE.IcosahedronGeometry(0.88, 1);
                const coreMesh = new THREE.Mesh(
                    coreGeometry,
                    new THREE.MeshStandardMaterial({
                        color: 0x10232b,
                        metalness: 0.92,
                        roughness: 0.2,
                        emissive: 0x0b3942,
                        emissiveIntensity: 0.8,
                        flatShading: true,
                    })
                );
                core.add(coreMesh);
                const wire = new THREE.LineSegments(
                    new THREE.EdgesGeometry(coreGeometry),
                    new THREE.LineBasicMaterial({ color: 0x7bd9e2, transparent: true, opacity: 0.78 })
                );
                core.add(wire);

                const ringMaterial = new THREE.MeshBasicMaterial({
                    color: 0x4bbbc9,
                    transparent: true,
                    opacity: 0.55,
                });
                [1.25, 1.48, 1.72].forEach((radius, index) => {
                    const ring = new THREE.Mesh(
                        new THREE.TorusGeometry(radius, 0.009, 8, 120),
                        ringMaterial.clone()
                    );
                    ring.rotation.set(0.75 + index * 0.3, index * 0.5, 0.2);
                    core.add(ring);
                    rings.push(ring);
                });
                scene.add(core);

                const traceMaterial = new THREE.LineBasicMaterial({
                    color: 0x397b87,
                    transparent: true,
                    opacity: 0.42,
                });
                const traceGroup = new THREE.Group();
                for (let row = 0; row < 5; row += 1) {
                    const points = [
                        new THREE.Vector3(-3.8, 0.35 + row * 0.36, -2.7),
                        new THREE.Vector3(-2.5, 0.35 + row * 0.36, -2.7),
                        new THREE.Vector3(-2.05, 0.55 + row * 0.36, -2.7),
                        new THREE.Vector3(2.05, 0.55 + row * 0.36, -2.7),
                        new THREE.Vector3(2.5, 0.35 + row * 0.36, -2.7),
                        new THREE.Vector3(3.8, 0.35 + row * 0.36, -2.7),
                    ];
                    traceGroup.add(new THREE.Line(
                        new THREE.BufferGeometry().setFromPoints(points),
                        traceMaterial
                    ));
                }
                scene.add(traceGroup);

                const resize = () => {
                    if (!canvasRef.current || !renderer || !camera) return;
                    const { clientWidth, clientHeight } = canvasRef.current;
                    if (!clientWidth || !clientHeight) return;
                    camera.aspect = clientWidth / clientHeight;
                    camera.updateProjectionMatrix();
                    renderer.setSize(clientWidth, clientHeight, false);
                };
                if (typeof ResizeObserver !== "undefined") {
                    observer = new ResizeObserver(resize);
                    observer.observe(canvasRef.current);
                } else {
                    window.addEventListener("resize", resizeFallback);
                }
                resize();

                const clock = new THREE.Clock();
                const dummy = new THREE.Object3D();
                const render = () => {
                    if (cancelled) return;
                    const time = reducedMotion ? 0 : clock.getElapsedTime();
                    bars.userData.columns.forEach((column, index) => {
                        const wave = reducedMotion ? 0 : Math.sin(time * 1.05 + column.phase) * 0.24;
                        const height = Math.max(0.32, column.base + wave);
                        dummy.position.set(column.x, height / 2, column.z);
                        dummy.scale.set(1, height, 1);
                        dummy.updateMatrix();
                        bars.setMatrixAt(index, dummy.matrix);
                    });
                    bars.instanceMatrix.needsUpdate = true;
                    if (!reducedMotion) {
                        core.rotation.y = time * 0.13;
                        core.rotation.x = Math.sin(time * 0.18) * 0.08;
                        rings.forEach((ring, index) => {
                            ring.rotation.z += (index % 2 ? -1 : 1) * 0.0009;
                        });
                        cyanLight.intensity = 2.15 + Math.sin(time * 1.3) * 0.3;
                    }
                    renderer.render(scene, camera);
                    frameId = window.requestAnimationFrame(render);
                };
                render();
            } catch (error) {
                console.error("E-WORLD onboarding 3D scene could not start:", error);
            }
        }

        initialize();

        return () => {
            cancelled = true;
            window.cancelAnimationFrame(frameId);
            observer?.disconnect();
            window.removeEventListener("resize", resizeFallback);
            if (renderer) {
                renderer.dispose();
                renderer.forceContextLoss();
            }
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
        };
    }, []);

    return <canvas className="onboarding-visual-canvas" ref={canvasRef} aria-hidden="true" />;
}
