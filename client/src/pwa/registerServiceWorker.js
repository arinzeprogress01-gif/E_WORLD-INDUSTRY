export function registerServiceWorker() {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

    window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js", { scope: "/" })
            .catch((error) => {
                console.warn("E-WORLD offline support could not be enabled:", error);
            });
    }, { once: true });
}
