import "./AuthEntryActions.css";

export default function AuthEntryActions({ onSignIn, onSignUp }) {
    return (
        <div className="auth-entry-actions" aria-label="Account access">
            <button
                className="auth-entry-signin"
                type="button"
                onClick={onSignIn}
            >
                Sign in
            </button>

            <button
                className="auth-entry-signup"
                type="button"
                onClick={onSignUp}
            >
                Create your world <span aria-hidden="true">↗</span>
            </button>
        </div>
    );
}