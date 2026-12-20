# E-WORLD — E-Socials Phase 1

This package adds the first authenticated, database-backed E-Socials foundation inside the existing E-WORLD world navigation.

## Included

- Separate `SocialProfile` data; it does not alter the onboarding `Profile` or the shared `User` identity.
- Authenticated social feed with cursor pagination and rate-limited write/search endpoints.
- Text post creation with `public` and `followers` visibility.
- Following and unfollowing members.
- Reactions (like, love, celebrate, support) and threaded comment references.
- Member search by username/display name.
- Social profile bio editing.
- E-Socials frontend with feed, discovery, profile, reactions, comments and community-world navigation.
- Integration tests using the existing isolated `GreenGigAfrica` test database helper.

## Important scope boundaries

- E-Socials reuses the existing access-token session. It introduces no social login, refresh token, or alternate identity system.
- Accounts in the `Under 13` age group are blocked from the social feed, publishing and following. Teen accounts are restricted to followers-only publishing. This is an initial protective baseline, not a substitute for a complete child-safety, moderation, reporting, blocking and legal compliance system.
- This first release supports text posts only. It does not claim photo/video upload, short-video hosting, live streaming, direct messages, or production-grade moderation. Those require dedicated media storage/processing and safety systems before being enabled.
- Follow relationships are immediate in this foundation. Private-account follow requests, blocks, mutes and detailed audience controls are not yet implemented.
- The frontend currently contains English copy; it must be connected to the existing translation namespaces before the multilingual release is considered complete.

## Installation into the existing project

Copy the contents of `server/src` into the matching folders under your existing `server/src`, and copy `server/tests/social.integration.test.js` into `server/tests`.

Copy the contents of `client/src` into the matching folders under your existing `client/src`.

The supplied `server/src/app.js` and `client/src/dashboard/AdaptiveDashboard.jsx` are complete replacement files. Keep backups of your current files before replacing them.

No new npm packages are required.

## Verify on Windows CMD

From `C:\Users\HomePC\Desktop\E-World\server`:

```cmd
node --check src\modules\social\social.models.js
node --check src\modules\social\social.validator.js
node --check src\modules\social\social.service.js
node --check src\controllers\social.controller.js
node --check src\routes\social.routes.js
node --check src\app.js
node --check tests\social.integration.test.js
node --test tests\social.integration.test.js
```

From `C:\Users\HomePC\Desktop\E-World\client`:

```cmd
node --check src\api\social.api.js
npm run build
```

The integration test uses the existing `MONGODB_TEST_URI` guard and refuses to run against the main database when configured correctly. Confirm that `MONGODB_TEST_URI` points to `GreenGigAfrica` and `MONGODB_URI` does not.

## API surface

All endpoints require the existing authenticated E-WORLD access token:

- `GET /api/social/profile/me`
- `PATCH /api/social/profile/me`
- `GET /api/social/feed?cursor=...`
- `POST /api/social/posts`
- `POST /api/social/posts/:postId/reactions`
- `GET /api/social/posts/:postId/comments`
- `POST /api/social/posts/:postId/comments`
- `GET /api/social/people?q=...`
- `POST /api/social/follows`
- `DELETE /api/social/follows/:userId`

All mutations also require the existing trusted-origin protection.
