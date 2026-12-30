# Windows verification commands

Run from the extracted E-WORLD project root. Use Node 24 and npm 11 as in the existing local setup.

## Install dependencies

```cmd
cd /d C:\Users\HomePC\Desktop\E-World\server
npm ci

cd /d C:\Users\HomePC\Desktop\E-World\client
npm ci
```

## Backend syntax and test suite

```cmd
cd /d C:\Users\HomePC\Desktop\E-World\server
for /R src %f in (*.js) do @node --check "%f"
npm test
```

## Frontend tests, lint and production build

```cmd
cd /d C:\Users\HomePC\Desktop\E-World\client
node --test tests\profile-intelligence.test.js tests\world-registry.test.js
npm run lint
npm run build
```

## New endpoint smoke checks

After setting the existing server environment variables, connecting MongoDB, and starting the backend, authenticate two active, email-verified accounts and verify:

1. Account A creates a direct chat with Account B.
2. Both accounts can read the same persisted conversation and messages.
3. Account B's reply is visible to Account A after the polling refresh.
4. A member can edit/delete only their own messages and react to messages in a conversation they belong to.
5. Group member addition is rejected for non-admin members and accepted for an owner/admin.
6. Read receipts and typing state are visible only to conversation members.
7. A private Nexus object is inaccessible to another account until explicitly shared.
8. A shared Nexus object grants only its selected view/edit permission.
9. A trust claim remains pending until an allowlisted issuer reviews it; only the issuing trusted issuer can revoke the verified record.

Do not deploy until the complete build/test suite passes and required external credentials are configured.
