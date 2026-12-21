
import { useEffect, useRef, useState } from "react";

import "./AuthGateway.css";

import { useAuth } from "../../context/useAuth.js";

import {
    verifyEmail,
    requestPasswordReset,
    resetPassword,
} from "../../api/auth.api.js";

import { toast } from "../notifications/notificationStore.js";
import { TERMS_VERSION, PRIVACY_POLICY_VERSION } from "../../legal/legal-versions.js";

function getInitialMode() {
    const path = window.location.pathname;

    if (path === "/verify-email") return "verify";
    if (path === "/reset-password") return "reset";

    return "login";
}

function AuthField({
    label,
    name,
    type = "text",
    value,
    onChange,
    placeholder,
    autoComplete,
}) {
    return (
        <label className="auth-field">
            <span>{label}</span>
            <input
                name={name}
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                autoComplete={autoComplete}
                required
            />
        </label>
    );
}

async function runWithToast(operation, messages) {
    const toastId = toast.loading(messages.loading);

    try {
        const result = await operation();

        toast.dismiss(toastId);
        toast.success(messages.success);

        return result;
    } catch (error) {
        toast.dismiss(toastId);

        toast.error(
            error.message || messages.error
        );

        throw error;
    }
}

export default function AuthGateway({ initialMode, onClose }) {
    const { login, register } = useAuth();

    const [mode, setMode] = useState(
        () => initialMode || getInitialMode()
    );

    const [values, setValues] = useState({
        email: "",
        username: "",
        displayName: "",
        password: "",
        confirmPassword: "",
    });

    const [acceptedPolicies, setAcceptedPolicies] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [verificationStatus, setVerificationStatus] =
        useState("checking");

    const verificationStarted = useRef(false);

    const token = new URLSearchParams(
        window.location.search
    ).get("token");

    const updateField = (event) => {
        const { name, value } = event.target;

        setValues((current) => ({
            ...current,
            [name]: value,
        }));

        setError("");
    };

    const changeMode = (nextMode) => {
        setMode(nextMode);
        setError("");
        setNotice("");
        setAcceptedPolicies(false);

        setValues((current) => ({
            ...current,
            password: "",
            confirmPassword: "",
        }));
    };

    useEffect(() => {
        if (mode !== "verify" || verificationStarted.current) {
            return;
        }

        verificationStarted.current = true;

        async function confirmEmail() {
            if (!token) {
                setVerificationStatus("failed");
                setError(
                    "The verification link is missing its token."
                );
                return;
            }

            try {
                await verifyEmail(token);

                setVerificationStatus("success");

                setNotice(
                    "Your email has been verified. You can now log in."
                );

                toast.success("Email verified successfully.");
            } catch (verificationError) {
                setVerificationStatus("failed");

                const message =
                    verificationError.message ||
                    "Email verification failed. The link may have expired or already been used.";

                setError(message);
                toast.error(message);
            }
        }

        confirmEmail();
    }, [mode, token]);

    const handleLogin = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
        await runWithToast(
            () =>
                login({
                    email: values.email,
                    password: values.password,
                }),
            {
                loading: "Signing you into E-WORLD...",
                success: "Welcome back to E-WORLD.",
                error: "Login failed. Please try again.",
            }
        );

        onClose?.();
    } catch {
        // The global toaster displays the request error.
    } finally {
        setLoading(false);
    }
};

    const handleRegister = async (event) => {
        event.preventDefault();

        setLoading(true);
        setError("");

        if (values.password !== values.confirmPassword) {
            setError("Your passwords do not match.");
            setLoading(false);
            return;
        }

        try {
            await runWithToast(
                () =>
                    register({
                        email: values.email,
                        username: values.username,
                        displayName: values.displayName,
                        password: values.password,
                        confirmPassword: values.confirmPassword,
                        legalAcceptance: {
                            accepted: acceptedPolicies,
                            termsVersion: TERMS_VERSION,
                            privacyVersion: PRIVACY_POLICY_VERSION,
                        },
                    }),
                {
                    loading: "Creating your E-WORLD account...",
                    success: "Your account has been created.",
                    error: "Registration failed. Please check your details.",
                }
            );

            setNotice(
                "Your account has been created. Check your email for the verification link before logging in."
            );

            setMode("registered");
        } catch {
            // The global toaster displays the request error.
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async (event) => {
        event.preventDefault();

        setLoading(true);
        setError("");

        try {
            await runWithToast(
                () => requestPasswordReset(values.email),
                {
                    loading: "Processing your recovery request...",
                    success: "Recovery request processed.",
                    error: "Unable to process your request. Please try again.",
                }
            );

            setNotice(
                "If an account exists with that email, password recovery instructions will be sent."
            );
        } catch {
            // The global toaster displays the request error.
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (event) => {
        event.preventDefault();

        setLoading(true);
        setError("");

        if (values.password !== values.confirmPassword) {
            setError("Your passwords do not match.");
            setLoading(false);
            return;
        }

        if (!token) {
            setError(
                "The password reset link is missing its token."
            );
            setLoading(false);
            return;
        }

        try {
            await runWithToast(
                () =>
                    resetPassword({
                        token,
                        password: values.password,
                        confirmPassword: values.confirmPassword,
                    }),
                {
                    loading: "Updating your password...",
                    success: "Your password has been updated.",
                    error: "Password reset failed. The link may have expired.",
                }
            );

            setNotice(
                "Your password has been updated. You can now log in with your new password."
            );

            setMode("reset-success");
        } catch {
            // The global toaster displays the request error.
        } finally {
            setLoading(false);
        }
    };

    return (
        <main
            className={`auth-world ${
                onClose ? "auth-world-overlay" : ""
            }`}
        >
            <div className="auth-ambient auth-ambient-one" />
            <div className="auth-ambient auth-ambient-two" />

            <section className="auth-panel">
                {onClose && (
                    <button
                        className="auth-close-button"
                        type="button"
                        onClick={onClose}
                        aria-label="Close authentication"
                    >
                        ×
                    </button>
                )}

                <div className="auth-brand">
                    <span className="auth-brand-mark">E</span>
                    <span>E-WORLD</span>
                </div>

                <div className="auth-eyebrow">
                    YOUR WORLD. YOUR POSSIBILITIES.
                </div>

                {mode === "login" && (
                    <>
                        <h1>Welcome back.</h1>

                        <p className="auth-description">
                            Enter your account and continue exploring your world.
                        </p>

                        <form onSubmit={handleLogin}>
                            <AuthField
                                label="Email address"
                                name="email"
                                type="email"
                                value={values.email}
                                onChange={updateField}
                                placeholder="you@example.com"
                                autoComplete="email"
                            />

                            <AuthField
                                label="Password"
                                name="password"
                                type="password"
                                value={values.password}
                                onChange={updateField}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                            />

                            <button
                                className="auth-submit"
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Signing in..."
                                    : "Enter E-WORLD"}
                            </button>
                        </form>

                        <button
                            className="auth-forgot auth-text-button"
                            onClick={() => changeMode("forgot")}
                            type="button"
                        >
                            Forgot your password?
                        </button>

                        <div className="auth-switch">
                            New to E-WORLD?

                            <button
                                className="auth-text-button"
                                onClick={() => changeMode("register")}
                                type="button"
                            >
                                Create an account
                            </button>
                        </div>
                    </>
                )}

                {mode === "register" && (
                    <>
                        <h1>Create your world.</h1>

                        <p className="auth-description">
                            Start with your identity. Your personal experience
                            comes next.
                        </p>

                        <form onSubmit={handleRegister}>
                            <AuthField
                                label="Display name"
                                name="displayName"
                                value={values.displayName}
                                onChange={updateField}
                                placeholder="How should we call you?"
                                autoComplete="name"
                            />

                            <AuthField
                                label="Username"
                                name="username"
                                value={values.username}
                                onChange={updateField}
                                placeholder="Choose a username"
                                autoComplete="username"
                            />

                            <AuthField
                                label="Email address"
                                name="email"
                                type="email"
                                value={values.email}
                                onChange={updateField}
                                placeholder="you@example.com"
                                autoComplete="email"
                            />

                            <AuthField
                                label="Password"
                                name="password"
                                type="password"
                                value={values.password}
                                onChange={updateField}
                                placeholder="Create a password"
                                autoComplete="new-password"
                            />

                            <AuthField
                                label="Confirm password"
                                name="confirmPassword"
                                type="password"
                                value={values.confirmPassword}
                                onChange={updateField}
                                placeholder="Enter your password again"
                                autoComplete="new-password"
                            />

                            <label className="auth-legal-acceptance">
                                <input
                                    type="checkbox"
                                    checked={acceptedPolicies}
                                    onChange={(event) => {
                                        setAcceptedPolicies(event.target.checked);
                                        setError("");
                                    }}
                                    required
                                />
                                <span>
                                    I have read and agree to the E-WORLD{" "}
                                    <a href="/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a>
                                    {" "}and{" "}
                                    <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
                                </span>
                            </label>

                            <button
                                className="auth-submit"
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Creating account..."
                                    : "Create account"}
                            </button>
                        </form>

                        <div className="auth-switch">
                            Already have an account?

                            <button
                                className="auth-text-button"
                                onClick={() => changeMode("login")}
                                type="button"
                            >
                                Log in
                            </button>
                        </div>
                    </>
                )}

                {mode === "forgot" && (
                    <>
                        <h1>Recover your account.</h1>

                        <p className="auth-description">
                            Enter your account email. If it exists, we'll send
                            instructions to reset your password.
                        </p>

                        <form onSubmit={handleForgotPassword}>
                            <AuthField
                                label="Email address"
                                name="email"
                                type="email"
                                value={values.email}
                                onChange={updateField}
                                placeholder="you@example.com"
                                autoComplete="email"
                            />

                            <button
                                className="auth-submit"
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Sending..."
                                    : "Send recovery instructions"}
                            </button>
                        </form>

                        <button
                            className="auth-back auth-text-button"
                            onClick={() => changeMode("login")}
                            type="button"
                        >
                            Back to login
                        </button>
                    </>
                )}

                {mode === "reset" && (
                    <>
                        <h1>Choose a new password.</h1>

                        <p className="auth-description">
                            Set a new password for your E-WORLD account.
                        </p>

                        <form onSubmit={handleResetPassword}>
                            <AuthField
                                label="New password"
                                name="password"
                                type="password"
                                value={values.password}
                                onChange={updateField}
                                placeholder="Enter your new password"
                                autoComplete="new-password"
                            />

                            <AuthField
                                label="Confirm new password"
                                name="confirmPassword"
                                type="password"
                                value={values.confirmPassword}
                                onChange={updateField}
                                placeholder="Enter it again"
                                autoComplete="new-password"
                            />

                            <button
                                className="auth-submit"
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Updating..."
                                    : "Update password"}
                            </button>
                        </form>
                    </>
                )}

                {mode === "verify" && (
                    <>
                        <h1>
                            {verificationStatus === "checking"
                                ? "Verifying your email..."
                                : verificationStatus === "success"
                                    ? "Email verified."
                                    : "Verification unsuccessful."}
                        </h1>

                        <p className="auth-description">
                            {verificationStatus === "checking"
                                ? "Please wait while we confirm your email address."
                                : verificationStatus === "success"
                                    ? notice
                                    : error}
                        </p>

                        {verificationStatus !== "checking" && (
                            <button
                                className="auth-submit"
                                onClick={() => changeMode("login")}
                                type="button"
                            >
                                Continue to login
                            </button>
                        )}
                    </>
                )}

                {mode === "registered" && (
                    <>
                        <h1>One more step.</h1>

                        <p className="auth-description">
                            {notice}
                        </p>

                        <button
                            className="auth-submit"
                            onClick={() => changeMode("login")}
                            type="button"
                        >
                            Go to login
                        </button>
                    </>
                )}

                {mode === "reset-success" && (
                    <>
                        <h1>Password updated.</h1>

                        <p className="auth-description">
                            {notice}
                        </p>

                        <button
                            className="auth-submit"
                            onClick={() => changeMode("login")}
                            type="button"
                        >
                            Continue to login
                        </button>
                    </>
                )}

                {error && mode !== "verify" && (
                    <p
                        className="auth-error auth-message"
                        role="alert"
                    >
                        {error}
                    </p>
                )}

                {notice && mode === "forgot" && (
                    <p
                        className="auth-message auth-success"
                        role="status"
                    >
                        {notice}
                    </p>
                )}

                <div className="auth-footer">
                    A universe of possibilities.
                    <span> E-WORLD © 2026</span>
                </div>
            </section>
        </main>
    );
}
