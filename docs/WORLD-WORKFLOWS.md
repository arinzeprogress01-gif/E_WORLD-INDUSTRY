# E-WORLD world workspace integration

## What this patch changes

The authenticated dashboard already routes E-Socials, E-WORLD Chats, SafeSign and the 3D universe through dedicated experiences. This patch changes the remaining registered destinations from the generic record screen to a domain-aware workspace.

Each world now has its own field set and object type:

| World | Workspace record | Domain fields |
|---|---|---|
| Discover | Project | Category, region |
| Entertainment | Event | Date, venue/link, capacity |
| News | Reporting project | Source URL, story type, region |
| Sports | Event | Date, venue, competition |
| Community | Project/mission | Region, target date, impact |
| Learning | Credential/learning path | Level, duration, skills |
| Finance | Transaction record | Amount, currency, reference |
| Opportunities | Opportunity | Type, location, deadline, requirements |
| Marketplace | Product | Price, currency, stock, delivery |
| Business | Business profile/service | Industry, location, contact, website |
| Agriculture | Agricultural service | Farm/service type, location, capacity, season |
| Calendar | Event | Date, venue, attendees |
| Marketing | Campaign | Audience, channels, budget, goal |
| Technology | Project | Discipline, stage, project URL, collaborators |

Records use the authenticated Nexus object API, inherit the existing owner/visibility model, and can be shared with selected E-WORLD members as view or edit access. A record can also be handed to a connected world; the destination object stores `sourceObjectId` and source-world context so the cross-world relationship is explicit rather than only a navigation link.

## Shared navigation

The existing `WorldNexusControl` remains the single world directory control used inside a workspace. `WorldSwitchRail.jsx` is a compatibility adapter for SafeSign's earlier component contract; it delegates to the same Nexus control and does not create another navigation registry. The 3D universe and its orbiting world selection remain the home navigation experience.

## SafeSign

SafeSign retains its six scanner actions through the separately deployed scanner API. E-WORLD stores authenticated per-user history in MongoDB. History input is redacted: link credentials, query strings and fragments are removed; Sign Guard history retains calldata selector and byte count rather than the full calldata. The SafeSign scanner API remains a separate service; the E-WORLD backend does not proxy scanner requests in this patch.

## Boundaries

This workspace layer makes publishing, discovery, access sharing and cross-world handoff operational on the existing Nexus API. It does not claim external news feeds, sports scores, course hosting/video delivery, payment processing, crypto signing/broadcast, job-board syndication, or third-party CRM integrations are live. Those require provider contracts and dedicated services. The Crypto world remains review/record-only; no transaction is signed or broadcast.
