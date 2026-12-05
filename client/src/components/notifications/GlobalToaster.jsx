
import { useEffect, useState } from "react";
import {
    subscribe,
    getNotifications,
    toast,
} from "./notificationStore.js";
import "./GlobalToaster.css";

import { createPortal } from "react-dom";

const notificationIcons = {
    success: "✓",
    error: "×",
    warning: "!",
    info: "i",
    loading: "",
};

export default function GlobalToaster() {
    const [notifications, setNotifications] = useState(
        getNotifications
    );

    useEffect(() => {
        return subscribe(() => {
            setNotifications([...getNotifications()]);
        });
    }, []);

    return createPortal(
        <div className="ew-toast-region" aria-label="Notifications">
            <div
            className="ew-toast-region"
            aria-label="Notifications"
        >
            {notifications.map((item) => (
                <article
                    key={item.id}
                    className={`ew-toast ew-toast-${item.type} ${item.exiting ? "ew-toast-exiting" : ""
                        }`}
                    role={item.type === "error" ? "alert" : "status"}
                    aria-live={item.type === "error" ? "assertive" : "polite"}
                >
                    <div className="ew-toast-accent" />

                    <div className="ew-toast-icon">
                        {item.type === "loading" ? (
                            <span className="ew-toast-spinner" />
                        ) : (
                            notificationIcons[item.type]
                        )}
                    </div>

                    <div className="ew-toast-content">
                        {item.title && (
                            <strong className="ew-toast-title">
                                {item.title}
                            </strong>
                        )}

                        <p className="ew-toast-message">
                            {item.message}
                        </p>

                        {item.action && (
                            <button
                                type="button"
                                className="ew-toast-action"
                                onClick={() => {
                                    try {
                                        item.action.onClick?.();
                                    } finally {
                                        toast.dismiss(item.id);
                                    }
                                }}
                            >
                                {item.action.label}
                                <span aria-hidden="true"> →</span>
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        className="ew-toast-close"
                        aria-label="Dismiss notification"
                        onClick={() => toast.dismiss(item.id)}
                    >
                        ×
                    </button>

                    {item.duration > 0 && (
                        <span
                            className="ew-toast-progress"
                            style={{
                                "--ew-toast-duration": `${item.duration}ms`,
                            }}
                        />
                    )}
                </article>
            ))}
        </div>
        </div>,
        document.body
    );
}
