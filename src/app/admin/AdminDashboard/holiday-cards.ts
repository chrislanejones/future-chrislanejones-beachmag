import type { Doc } from "../../../../convex/_generated/dataModel";

export type Card = Doc<"christmasCards">;
export type CardKind = NonNullable<Card["kind"]>;

export const PAGE_SIZE = 20;

/** The left column. `gift` finishes "I built you a …" in the message. */
export const KINDS: { id: CardKind; label: string; greeting: string; gift: string }[] = [
  { id: "christmas", label: "Christmas Cards", greeting: "Merry Christmas", gift: "3D Christmas card" },
  { id: "holidays", label: "Happy Holidays Cards", greeting: "Happy Holidays", gift: "3D holiday card" },
];

/** Cards made before there were kinds have none. They are Christmas cards. */
export const kindOf = (card: Pick<Card, "kind">): CardKind => card.kind ?? "christmas";

// "zoe" finds Zoë.
const plain = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** By name, or by the code at the end of the link. */
export function searchCards<T extends Pick<Card, "name" | "code">>(cards: T[], search: string): T[] {
  const wanted = plain(search);
  return cards.filter((card) => plain(card.name).includes(wanted) || card.code.includes(wanted));
}

/** One page of the list. A page that no longer exists gives the last one. */
export function pageOf<T>(items: T[], page: number) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * PAGE_SIZE;
  return { pages, current, start, items: items.slice(start, start + PAGE_SIZE) };
}
