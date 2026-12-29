import type { Doc } from "../../../../convex/_generated/dataModel";

export type Card = Doc<"christmasCards">;
export type CardKind = NonNullable<Card["kind"]>;

/** The left column. `gift` finishes "I built you a playable …" in the message. */
export const KINDS: { id: CardKind; label: string; greeting: string; gift: string }[] = [
  { id: "christmas", label: "Christmas Cards", greeting: "Merry Christmas", gift: "3D Christmas card" },
  { id: "holidays", label: "Happy Holidays Cards", greeting: "Happy Holidays", gift: "3D holiday card" },
];

/** Each kind of card is its own site. The codes are all in the one list. */
const HOME: Record<CardKind, string> = {
  christmas: "https://christmas.chrislanejones.com",
  holidays: "https://holiday.chrislanejones.com",
};
export const linkFor = (kind: CardKind, code: string) => `${HOME[kind]}/${code}`;

/** Cards made before there were kinds have none. They are Christmas cards. */
export const kindOf = (card: Pick<Card, "kind">): CardKind => card.kind ?? "christmas";

// "zoe" finds Zoë.
const plain = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** By name, or by the code at the end of the link. */
export function searchCards<T extends Pick<Card, "name" | "code">>(cards: T[], search: string): T[] {
  const wanted = plain(search);
  return cards.filter((card) => plain(card.name).includes(wanted) || card.code.includes(wanted));
}
