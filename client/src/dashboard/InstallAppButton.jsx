import { useEffect, useState } from "react";
import "./dashboard-tools.css";

export default function InstallAppButton() {
    const [installPrompt, setInstallPrompt] = useState(null);
    const [installed, setInstalled] = useState(false);

    useEffect(() => {
        const onBeforeInstall = (event) => {
            event.preventDefault();
            setInstallPrompt(event);
        };

        const onInstalled = () => {
            setInstalled(true);
            setInstallPrompt(null);
        };

        if (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone) {
            setInstalled(true);
        }

        window.addEventListener("beforeinstallprompt", onBeforeInstall);
        window.addEventListener("appinstalled", onInstalled);

        return () => {
            window.removeEventListener("beforeinstallprompt", onBeforeInstall);
            window.removeEventListener("appinstalled", onInstalled);
        };
    }, []);

    const install = async () => {
        if (!installPrompt) return;
        await installPrompt.prompt();
        await installPrompt.userChoice;
        setInstallPrompt(null);
    };

    if (installed || !installPrompt) return null;

    return (
        <button className="adaptive-install-button" type="button" onClick={install}>
            <span aria-hidden="true">↓</span> Install app
        </button>
    );
}
