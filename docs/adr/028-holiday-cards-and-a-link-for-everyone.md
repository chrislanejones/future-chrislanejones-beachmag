# ADR-028: Holiday cards come in kinds, and each kind has one public link for everyone
Date: 2026-12-28   Status: draft

## Context
The Christmas Cards tab (ADR-027) had one kind of card and one long list. Chris wants Happy Holidays
cards too, and one link that isn't for a person: "Merry Christmas, everyone", for the blog and the
Projects page.

## Decision
Keep the `christmasCards` table and add two optional fields: `kind` (`christmas` or `holidays`;
missing means `christmas`) and `everyone` (the public link), with an index `by_everyone`.
`createEveryone` makes one link per kind and returns the same one if asked again. That link can't be
renamed or removed, and `list` leaves it out; `listEveryone` returns it.

`GET /christmas?code=…` answers a Christmas card exactly as before. A Happy Holidays card adds
`kind: "holidays"`, for the card app to pick its design.

The tab is called Holiday Cards: kinds on the left, that kind's people on the right, 20 to a page,
with a search. Search and pages run in the browser, over the 500 newest people. Its address is still
`/admin?tab=christmas`.

## Consequences
+ Additive: links already sent keep working, and nothing is migrated.
- The table, the route and the domain still say Christmas.
- Until the card app reads `kind`, a Happy Holidays link opens the Christmas card.

## Alternatives rejected
- A new `holidayCards` table. It needs a migration, and the card app gains nothing.
- Kinds Chris can add in the admin. Each one needs a design in the card app first.

## Evidence
[Functions](../../convex/christmasCards.ts), [tests](../../convex/christmasCards.test.ts),
[admin tab](../../src/app/admin/AdminDashboard/HolidayCardsTab.tsx),
[ADR-020](020-separate-frontend-and-backend-deployments.md): deploy Convex before the site.

Reversal cost: low. Ignore the two fields.

[Decision index](INDEX.md) · [Chapter 10](README.md)
