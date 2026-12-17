import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./i18n/index.js";
import "./index.css";

import { AuthProvider } from "./context/AuthContext.jsx";
import GlobalToaster from "./components/notifications/GlobalToaster.jsx";
import ApplicationReturnExperience from "./components/cosmic/ApplicationReturnExperience.jsx";
import App from "./App.jsx";
import { registerServiceWorker } from "./pwa/registerServiceWorker.js";

registerServiceWorker();

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <AuthProvider>
            <ApplicationReturnExperience />
            <App />
            <GlobalToaster />
        </AuthProvider>
    </StrictMode>
);