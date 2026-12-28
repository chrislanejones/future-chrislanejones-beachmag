# ADR-027: Each Christmas card gets a private link, made in the admin panel and kept in a Convex `christmasCards` table
Date: 2026-12-22   Status: draft; extended by [028](028-holiday-cards-and-a-link-for-everyone.md)

## Context
The 3D Christmas card is its own app (the private `christmas-card` repo, its own Vercel project) at
`christmas.chrislanejones.com`. Chris wants to send each person a link that puts their name on the
cover, without the name being in the link, and to make those links from `/admin`.

## Decision
Add a Convex table `christmasCards` { `code`, `name`, `updatedAt` }, indexed `by_code`. `code` is
eight random hex characters, made in the `create` mutation. The owner-only functions `list`,
`create`, `rename` and `remove` back a Christmas Cards tab in the admin panel. The card reads one name at a
time through the HTTP route `GET /christmas?code=…`, which answers `{ card: { name } }` or
`{ card: null }`. The lookup behind it is an internal query. Renaming keeps the code, so a link
already sent keeps working.

Since 12-23-2026 the card also says when it is opened, through `POST /christmas/opened?code=…`. The
first time is kept as `openedAt`, and the tab shows Opened or Not opened. The tab's own Open button adds
`?look`, which the card doesn't report. Anything more detailed is in Google Analytics, by the link's code.

## Consequences
+ Names are never in a link, in either repo, or in a list anyone but the owner can read.
+ Additive: one table, one route, nothing migrated.
- The card depends on this Convex deployment. If it can't be reached, the card opens without a name.
- The route has no rate limit. A guess has about a 1 in 40 million chance with 100 cards, and
  finds a name.

## Alternatives rejected
- Names in the link (`?to=Bob`). Anyone can change or read them.
- A list in the card's own repo. Every new person would need a code push and a deploy.

## Evidence
[Functions](../../convex/christmasCards.ts), [tests](../../convex/christmasCards.test.ts),
[route](../../convex/http.ts), [admin tab](../../src/app/admin/AdminDashboard/HolidayCardsTab.tsx),
[ADR-020](020-separate-frontend-and-backend-deployments.md): deploy Convex before the site.

Reversal cost: low. Drop the table, the route and the tab.

[Decision index](INDEX.md) · [Chapter 10](README.md)
