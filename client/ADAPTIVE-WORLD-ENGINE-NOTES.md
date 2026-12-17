# E-WORLD Adaptive World Engine — integration notes

## What changed
- Added `src/dashboard/profile-intelligence.js`, a pure profile-to-world intelligence layer. It derives member archetypes, experience mode, ranked world priorities, and profile signals from the existing authenticated profile fields (`interests`, `goals`, `experienceStyle`, `ageGroup`, `avatar`). It does not add or assume backend fields.
- Added `src/dashboard/AdaptiveDashboard.jsx`, the authenticated member dashboard. It includes a responsive world navigation rail, profile-aware welcome identity, personalized world network, world gateway focus, profile signal panel, world search, account menu, and a dynamically imported Three.js cosmic field with a graceful non-WebGL fallback.
- Added `src/dashboard/adaptive-dashboard.css` for the new immersive responsive dashboard.
- Updated `src/App.jsx`: authenticated users with onboarding status `completed` or `skipped` now enter `AdaptiveDashboard`; incomplete users remain in the existing `OnboardingExperience`.

## Deliberate boundaries
- Existing public preview screens, district previews, and Living Space are not repurposed as the dashboard.
- Existing authentication, session restoration, profile API, onboarding screens, and return animation are preserved.
- Worldstream cards currently communicate the intended dashboard modules and profile intelligence. They are not represented as live news, exchange, social, or community integrations. Those require real provider/backend services and should be connected as separate next phases.
- The first world-ranking engine uses the existing profile fields and a conservative keyword taxonomy. It is intentionally isolated so its scoring model can evolve without changing the dashboard UI.

## Validation
- `node --check src/dashboard/profile-intelligence.js` passes.
- A full Vite build could not be run in this packaging environment because `npm ci` repeatedly timed out before installing Vite. Run `npm ci --no-audit --no-fund --maxsockets=1` and `npm run build` locally before merging.
