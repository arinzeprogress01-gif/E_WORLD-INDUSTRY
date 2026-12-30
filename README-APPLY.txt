E-WORLD changes-only integration overlay

Extract this ZIP into the E-WORLD repository root, preserving paths. It contains only files added or replaced by this integration patch; it is not a copy of the project.

Included changes:
- Replaces the generic non-social/non-chat world placeholder with DomainWorldWorkspace. Each registered world receives a domain-specific record workflow, validated URL/date inputs, world-specific fields, live record listing, member search, permissioned sharing, and direct connected-world transitions.
- Extends the Nexus object-type contract so the backend accepts the actual domain types used by world workspaces. Schema and Mongoose model share one canonical allow-list.
- Adds the WorldSwitchRail compatibility adapter used by SafeSignWorld, delegating to the existing WorldNexusControl rather than duplicating navigation.
- Adds SafeSign's six-operation frontend workspace, localized labels, separate API client, authenticated history storage, and history routes alongside the existing trust-credential routes.
- Passes VITE_SAFESIGN_API_URL through the GitHub Actions Docker build.

Apply:
1. Extract into the repository root.
2. Confirm client/Dockerfile accepts ARG/ENV VITE_SAFESIGN_API_URL (the inspected current Dockerfile already does).
3. Set GitHub Actions variable VITE_SAFESIGN_API_URL to the deployed SafeSign service origin.
4. Run the verification commands in VERIFY-WINDOWS.cmd.

The SafeSign scanner API is a separately deployed service. Its URL is public configuration, not a secret. Do not place credentials or MongoDB connection strings in VITE_* variables.
