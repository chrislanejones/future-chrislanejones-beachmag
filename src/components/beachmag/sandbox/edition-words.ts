import type { Edition } from "@/lib/edition-script";
import type { CastleTool } from "./sandcastle-model";

/**
 * What the `flag` and `shell` pieces are called in each edition. The game keeps
 * those two code names, and its messages are written with the {tokens} below and
 * worded by `say` when they are shown, so a castle standing at midnight on
 * January 1 gets its new names along with its new pennants.
 */
type Words = {
  /** Toolbar and menu label, and the start of a sentence. */
  Flag: string;
  flag: string;
  flags: string;
  /** One word for the tool knob. */
  flagShort: string;
  Shell: string;
  "The shell": string;
  "the shell": string;
  shellShort: string;
};

const BEACH: Words = {
  Flag: "Flag", flag: "flag", flags: "flags", flagShort: "Flag",
  Shell: "Seashell", "The shell": "The seashell", "the shell": "the seashell", shellShort: "Seashell",
};

export const EDITION_WORDS: Record<Edition, Words> = {
  regular: BEACH,
  vice: BEACH,
  christmas: {
    Flag: "Candy cane", flag: "candy cane", flags: "candy canes", flagShort: "Candy cane",
    Shell: "Nativity", "The shell": "The Nativity", "the shell": "the Nativity", shellShort: "Nativity",
  },
  newyear: {
    Flag: "Gold pennant", flag: "gold pennant", flags: "gold pennants", flagShort: "Pennant",
    Shell: "2027 sand sculpture", "The shell": "The 2027 sand sculpture", "the shell": "the 2027 sand sculpture", shellShort: "2027",
  },
};

/** Words a message for the edition that's on: "All five {flags} are planted." */
export function say(edition: Edition, message: string) {
  const words: Record<string, string> = EDITION_WORDS[edition];
  return message.replace(/\{([^}]+)\}/g, (token, name: string) => words[name] ?? token);
}

/** The name on a tool, for the toolbar and the right-click menu. */
export function toolLabel(edition: Edition, tool: CastleTool, label: string) {
  return tool === "flag" ? EDITION_WORDS[edition].Flag : tool === "shell" ? EDITION_WORDS[edition].Shell : label;
}

/** The name on the tool knob, where there's room for one word. */
export function toolShort(edition: Edition, tool: CastleTool, short: string) {
  return tool === "flag" ? EDITION_WORDS[edition].flagShort : tool === "shell" ? EDITION_WORDS[edition].shellShort : short;
}
