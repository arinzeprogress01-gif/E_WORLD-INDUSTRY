import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./i18n/index.js";
import "./index.css";

import { AuthProvider } from "./context/AuthContext.jsx";
import GlobalToaster from "./components/notifications/GlobalToaster.jsx";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <AuthProvider>
            <App />
            <GlobalToaster />
        </AuthProvider>
    </StrictMode>
);