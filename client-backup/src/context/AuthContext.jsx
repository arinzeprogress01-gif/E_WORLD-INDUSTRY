
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import { AuthContext } from "./auth-context.js";

import {
    clearAccessToken,
    setAccessToken,
} from "../api/api-client.js";

import {
    registerAccount,
    loginAccount,
    refreshSession,
    logoutAccount,
} from "../api/auth.api.js";

import {
    getMyProfile,
    updateMyProfile,
    completeOnboarding,
    skipOnboarding,
} from "../api/profile.api.js";

let restorationPromise = null;

function restoreSessionOnce() {
    if (!restorationPromise) {
        restorationPromise = refreshSession().finally(() => {
            restorationPromise = null;
        });
    }

    return restorationPromise;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [status, setStatus] = useState("loading");
    const [authError, setAuthError] = useState(null);

    const loadProfile = useCallback(async () => {
        const result = await getMyProfile();
        setProfile(result);
        return result;
    }, []);

    useEffect(() => {
        let mounted = true;

        async function restoreAuthentication() {
            try {
                const session = await restoreSessionOnce();

                if (!mounted) return;

                setAccessToken(session.accessToken);
                setUser(session.user);

                try {
                    const restoredProfile = await getMyProfile();

                    if (!mounted) return;

                    setProfile(restoredProfile);
                    setAuthError(null);
                    setStatus("authenticated");
                } catch (error) {
                    if (!mounted) return;

                    setProfile(null);
                    setAuthError(error);
                    setStatus("profile_error");
                }
            } catch {
                if (!mounted) return;

                clearAccessToken();
                setUser(null);
                setProfile(null);
                setAuthError(null);
                setStatus("unauthenticated");
            }
        }

        restoreAuthentication();

        return () => {
            mounted = false;
        };
    }, []);

    const register = useCallback(async (input) => {
        setAuthError(null);
        return registerAccount(input);
    }, []);

    const login = useCallback(async (input) => {
        setAuthError(null);

        const session = await loginAccount(input);

        setAccessToken(session.accessToken);
        setUser(session.user);
        setProfile(null);

        try {
            const loadedProfile = await loadProfile();

            setProfile(loadedProfile);
            setAuthError(null);
            setStatus("authenticated");

            return session.user;
        } catch (error) {
            setProfile(null);
            setAuthError(error);
            setStatus("profile_error");

            throw error;
        }
    }, [loadProfile]);

    const logout = useCallback(async () => {
        setAuthError(null);

        try {
            await logoutAccount();
        } finally {
            clearAccessToken();
            setUser(null);
            setProfile(null);
            setStatus("unauthenticated");
        }
    }, []);

    const refreshProfile = useCallback(async () => {
        setStatus("loading");
        setAuthError(null);

        try {
            const refreshedProfile = await loadProfile();

            setAuthError(null);
            setStatus("authenticated");

            return refreshedProfile;
        } catch (error) {
            setProfile(null);
            setAuthError(error);
            setStatus("profile_error");

            throw error;
        }
    }, [loadProfile]);

    const updateProfile = useCallback(async (input) => {
        const updated = await updateMyProfile(input);
        setProfile(updated);
        return updated;
    }, []);

    const finishOnboarding = useCallback(async () => {
        const updated = await completeOnboarding();
        setProfile(updated);
        return updated;
    }, []);

    const skipUserOnboarding = useCallback(async () => {
        const updated = await skipOnboarding();
        setProfile(updated);
        return updated;
    }, []);

    const value = useMemo(() => ({
        user,
        profile,
        status,
        authError,
        isLoading: status === "loading",
        isAuthenticated: status === "authenticated",
        register,
        login,
        logout,
        refreshProfile,
        updateProfile,
        finishOnboarding,
        skipUserOnboarding,
    }), [
        user,
        profile,
        status,
        authError,
        register,
        login,
        logout,
        refreshProfile,
        updateProfile,
        finishOnboarding,
        skipUserOnboarding,
    ]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
