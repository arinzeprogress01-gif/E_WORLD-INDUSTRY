# E-WORLD: GHCR images + Render deployment

This pack is for the existing monorepo. It does not change the application source, MongoDB data, current Vercel frontend, or current Render API. The GitHub Actions workflow builds two independent `linux/amd64` images and publishes them to GHCR.

## Image names

- `ghcr.io/arinzeprogress01-gif/eworld-server:latest`
- `ghcr.io/arinzeprogress01-gif/eworld-client:latest`

Each workflow run also publishes an immutable commit-SHA tag. Use the SHA tag for a deliberate rollback or pinned deployment.

## 1. Add the files to the repository

Copy the contents of this pack into the matching paths at the root of `E_WORLD-INDUSTRY`:

- `client/Dockerfile`
- `client/nginx.conf`
- `client/.dockerignore`
- `server/Dockerfile`
- `server/.dockerignore`
- `.github/workflows/publish-ghcr.yml`

Commit and push to `main`. A GitHub Actions run should start automatically. You can also run it manually from **GitHub → Actions → Build and publish E-WORLD images → Run workflow**.

The workflow uses the repository-scoped `GITHUB_TOKEN`; no personal access token is needed to publish images from Actions. Ensure Actions are enabled and the workflow has permission to write packages.

## 2. GHCR package access for Render

If the packages are private, create a GitHub classic personal access token with **read:packages** only. Add the registry credentials when creating each Render image-backed service:

- Registry: `ghcr.io`
- Username: your GitHub username (`arinzeprogress01-gif`)
- Password: the token (never commit it or put it in this pack)

Keep the packages private unless you deliberately choose public image access.

## 3. Create the new Render API service

Create a **new** Render Web Service using **Existing Image**:

- Image: `ghcr.io/arinzeprogress01-gif/eworld-server:latest`
- Registry credentials: the GHCR credentials above, if private
- Health check path: `/api/health/ready`
- Runtime: image-backed Docker service

Set these environment variables from the existing production service's configuration. Do not copy values into GitHub or this document:

- `NODE_ENV=production`
- `MONGODB_URI` = the same production database URI currently used by the live API
- `ACCESS_TOKEN_SECRET` = the same existing signing secret, to preserve token compatibility during transition
- `ACCESS_TOKEN_TTL` = existing production value (or `15m` if that is the current setting)
- `REFRESH_TOKEN_TTL_DAYS` = existing production value (or `30` if that is the current setting)
- `CLIENT_URL` = comma-separated exact origins allowed to call this API. During parallel testing, include the existing Vercel origin and the new Render frontend origin once known.
- `EMAIL_PROVIDER` and the existing provider credentials (`SANDBOX_HOST`, `SANDBOX_PORT`, `SANDBOX_USERNAME`, `SANDBOX_PASSWORD`, `EMAIL_FROM`) exactly as used by the live service. If using Resend, set the existing `RESEND_API_KEY` instead.

Render supplies `PORT`; the server already binds to `0.0.0.0` and reads that variable. Do not create a new database or rotate the signing secret as part of this parallel deployment. Preserve any other production environment variables required by the current app.

After creation, wait for `/api/health/ready` to return HTTP 200 and inspect the service logs before proceeding.

## 4. Create the new Render frontend service

Create a second **new** Render Web Service using **Existing Image**:

- Image: `ghcr.io/arinzeprogress01-gif/eworld-client:latest`
- Registry credentials: the GHCR credentials above, if private
- Port: `10000`
- Health check path: `/healthz`

The frontend image serves the Vite build through Nginx on port 10000. It calls the API URL baked into the build; it does not depend on Docker Compose networking or a private `server` hostname.

Initially, if no GitHub repository variable is set, the existing `api-client.js` fallback points to the current live API (`https://e-world-industry.onrender.com`). This is intentional for a safe first frontend smoke test. Once the new API service is healthy, set the GitHub repository variable:

- `VITE_API_BASE_URL` = the new API service's public Render URL, with no trailing slash

Then rerun the workflow and deploy the newly built frontend image. The new API's `CLIENT_URL` must include the new frontend's exact `https://...onrender.com` origin.

## 5. Automatic Render redeploys after image publication

Render image-backed services do not automatically redeploy just because GHCR's `latest` tag moved. In each new Render service, create a deploy hook and add these GitHub Actions repository secrets:

- `RENDER_SERVER_DEPLOY_HOOK`
- `RENDER_CLIENT_DEPLOY_HOOK`
- `RENDER_SERVER_HEALTHCHECK_URL` = `https://<new-api-service>.onrender.com/api/health/ready`

The workflow triggers the API hook first, waits for the readiness URL to return HTTP 200, and only then triggers the frontend hook. If the API does not become ready within six minutes, the workflow stops before triggering the frontend deployment. Configure all three values to enable this guarded sequence. If you do not configure the hooks, deploy the images manually in the same order and verify API readiness before deploying the frontend.

## 6. Parallel verification before switching traffic

Keep the existing services running. Verify the new services independently:

1. Frontend `/healthz` returns `ok` and the site loads.
2. API `/api/health` and `/api/health/ready` return healthy responses.
3. API logs confirm connection to the existing MongoDB database.
4. Test registration and email delivery without creating duplicate production accounts unnecessarily; use a designated test account and follow the existing legal acceptance flow.
5. Test login, email verification, refresh-cookie flow, logout, profile read/update, social feed, media upload, and browser CORS/cookie behavior.
6. Confirm that the new API uses the existing production signing secret and database before testing authenticated sessions.

Only after all checks pass should the frontend's API base URL be considered switched. Do not delete or suspend the old Vercel/Render services until the new pair has completed a full verification cycle.

## Important notes

- Do not deploy the old `docker-compose.yml` pack to Render. Render runs these as two separate services; Compose is not the deployment orchestrator here.
- Never put MongoDB URIs, access-token secrets, SMTP passwords, Cloudinary secrets, or Render deploy hooks in source files or Docker build arguments.
- MongoDB Atlas network access must allow the new Render service to connect. Use an appropriately scoped access policy; do not casually open the database to every IP.
- The frontend API URL is a Vite build-time setting. Changing a Render runtime environment variable alone will not rewrite the already-built JavaScript bundle; rebuild and republish the frontend image after changing `VITE_API_BASE_URL`.
