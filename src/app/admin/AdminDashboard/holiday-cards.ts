import type { Doc } from "../../../../convex/_generated/dataModel";

export type Card = Doc<"christmasCards">;
export type CardKind = NonNullable<Card["kind"]>;

/** The left column. `gift` finishes "I built you a …" in the message. `site` is where that card lives. */
export const KINDS: { id: CardKind; label: string; greeting: string; gift: string; site: string }[] = [
  { id: "christmas", label: "Christmas Cards", greeting: "Merry Christmas", gift: "3D Christmas card", site: "https://christmas.chrislanejones.com" },
  { id: "holidays", label: "Happy Holidays Cards", greeting: "Happy Holidays", gift: "3D holiday card", site: "https://holiday.chrislanejones.com" },
];

/** The link to send: each kind of card is its own site. */
export const linkFor = (kind: CardKind, code: string) => `${KINDS.find((item) => item.id === kind)!.site}/${code}`;

/** Cards made before there were kinds have none. They are Christmas cards. */
export const kindOf = (card: Pick<Card, "kind">): CardKind => card.kind ?? "christmas";

// "zoe" finds Zoë.
const plain = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** By name, or by the code at the end of the link. */
export function searchCards<T extends Pick<Card, "name" | "code">>(cards: T[], search: string): T[] {
  const wanted = plain(search);
  return cards.filter((card) => plain(card.name).includes(wanted) || card.code.includes(wanted));
}
