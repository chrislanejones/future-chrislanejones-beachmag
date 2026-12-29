// The content of /design-theory: the reasons behind the parts that
// /design-system lists. Colors and ratios are not typed here; the page reads
// them from data/design-system.ts, which a test checks against the stylesheets.

export type IdeaId =
  | "quiet" | "one-loud" | "neighbors" | "readable" | "not-color-alone"
  | "two-faces" | "thin-lines" | "short-lines"
  | "close" | "rules" | "crooked"
  | "pressable" | "targets" | "motion";

export type Idea = {
  id: IdeaId;
  /** The claim, as a sentence. */
  title: string;
  /** The idea's usual name, so a reader can look it up. */
  name: string;
  /** "Try it": something to do on this page or this site. */
  tryIt: string;
  why: string;
  here: string;
  rule: string;
};

export type Chapter = { id: string; title: string; note: string; ideas: readonly Idea[] };

export const CHAPTERS: readonly Chapter[] = [
  {
    id: "color",
    title: "Color",
    note: "Quiet, then loud",
    ideas: [
      {
        id: "quiet",
        title: "Most of the page should be quiet.",
        name: "60-30-10",
        tryIt: "Squint at this page until the words blur. You should see mostly paper, some ink, and a few spots of color.",
        why: "Decorators split a room 60-30-10: walls, furniture, throw pillows. It works on a screen too, because your eye needs somewhere to rest before it can notice anything.",
        here: "Paper is the walls. Ink is the furniture. Rust orange is the pillow.",
        rule: "Treat it as a rough split. Nobody is counting pixels.",
      },
      {
        id: "one-loud",
        title: "Only one color gets to be loud.",
        name: "The isolation effect",
        tryIt: "Look at the row of dots. You found the odd one before you decided to look for it.",
        why: "Hedwig von Restorff showed in 1933 that people remember the one item that doesn't match. It only works for one. If every pillow on the couch is the statement pillow, you own eleven pillows and no statement.",
        here: "The accent marks the last word of a headline, a small label or a ribbon, and not much else.",
        rule: "Before adding a second accent, take the first one off something.",
      },
      {
        id: "neighbors",
        title: "A color changes when its neighbor does.",
        name: "Simultaneous contrast",
        tryIt: "The two small squares are the same color. The one on dark paper looks lighter.",
        why: "Your eye judges a color against what's touching it. Josef Albers spent a whole book on this, Interaction of Color, in 1963.",
        here: "That's why the accent is rust on cream and peach after dark. Rust on the night paper sinks into it.",
        rule: "Pick colors in pairs: the color, and the paper it sits on.",
      },
      {
        id: "readable",
        title: "If you have to squint, it's wrong.",
        name: "Contrast ratio",
        tryIt: "Pick a square in the color chart at the top. It tells you how that color reads on both papers.",
        why: "Contrast is a number you can measure, from 1:1 (invisible) to 21:1 (black on white). Pretty doesn't count toward it.",
        here: "These are the pairs that carry the words on an inner page, measured from the real colors.",
        rule: "4.5:1 or better for normal text, 3:1 for large text. That's WCAG AA.",
      },
      {
        id: "not-color-alone",
        title: "Color never works alone.",
        name: "Use of color",
        tryIt: "Look at the two events with the color taken out. You can still tell which one is off.",
        why: "Some people can't tell red from green, and everybody loses color on a phone in the sun. A word or a shape still gets through.",
        here: "A canceled event gets a stamp that says so, along with the red.",
        rule: "Print it in gray. If the meaning is gone, add a word.",
      },
    ],
  },
  {
    id: "type",
    title: "Type",
    note: "Two voices",
    ideas: [
      {
        id: "two-faces",
        title: "Two typefaces, two jobs.",
        name: "Type pairing",
        tryIt: "Read the sample. One line gets you to stop, and the other gets read.",
        why: "Two faces that look nearly alike read as a mistake. Two that look nothing alike read as a decision.",
        here: "Bodoni Moda does the headlines. DM Sans does everything else.",
        rule: "A third typeface has to replace one of the two.",
      },
      {
        id: "thin-lines",
        title: "Thin lines need big letters.",
        name: "Stroke contrast",
        tryIt: "Same word, same font, two sizes. Watch the thin parts disappear in the small one.",
        why: "Bodoni is a fat line next to a hairline. At headline size that's the whole charm. At body size the hairlines fade and the letters start to break up.",
        here: "Bodoni stays in the headlines and captions. It never sets a paragraph.",
        rule: "If the thin strokes start to go, use DM Sans.",
      },
      {
        id: "short-lines",
        title: "Short lines are easier to read.",
        name: "Measure",
        tryIt: "Read both samples and notice how you find the start of the next line. On a phone they match, because the screen already keeps the lines short.",
        why: "At the end of a long line your eye has to fly all the way back and guess which row it was on. Robert Bringhurst's Elements of Typographic Style puts the comfortable range at 45 to 75 characters.",
        here: "A page intro stops near 36 characters, like a caption. A blog teaser stops near 60.",
        rule: "Set the width in characters, so it holds up when the type size changes.",
      },
    ],
  },
  {
    id: "layout",
    title: "Layout",
    note: "Where things sit",
    ideas: [
      {
        id: "close",
        title: "Things that sit together belong together.",
        name: "Proximity",
        tryIt: "Count the groups of dots. There are no boxes or labels, and you still got three.",
        why: "Your brain groups by distance before it reads a word. The Gestalt psychologists wrote that one down in the 1920s, and grocery stores have been using it ever since to put the salsa by the chips.",
        here: "The gap between columns of cards is 28px. The gap between rows is 35px. Inside a tile it's 12px.",
        rule: "Smaller gaps inside a group than around it.",
      },
      {
        id: "rules",
        title: "A heavier line is a bigger break.",
        name: "Visual hierarchy",
        tryIt: "Scroll fast. The thick lines tell you where a new section starts.",
        why: "Newspapers sorted this out a long time ago. You can find the sports section from across the room.",
        here: "A 1px line splits a list. A 5px line opens a section. A 7px line means the page is over.",
        rule: "Pick the line by the size of the break, not by what looks nice.",
      },
      {
        id: "crooked",
        title: "Crooked only works if the rest is straight.",
        name: "Breaking the grid",
        tryIt: "Look at the three cards. Then picture all three of them tilted.",
        why: "One crooked photo on a wall looks like somebody lives there. A whole wall of crooked photos looks like an earthquake.",
        here: "The ribbon leans 7 degrees, the polaroid 4, and the Let's meet link 3 the other way. The columns don't move.",
        rule: "Tilt things that could be taped to a page. Never tilt a paragraph.",
      },
    ],
  },
  {
    id: "hardware",
    title: "Hardware",
    note: "Buttons and motion",
    ideas: [
      {
        id: "pressable",
        title: "A button should look like you can press it.",
        name: "Affordance",
        tryIt: "Press the key. It goes down, because that's what keys do.",
        why: "Don Norman wrote about doors that need a sign telling you to push. If it needs a sign, the door is wrong. Flat text that turns out to be a button is the same door.",
        here: "Buttons that do something look like parts of the old radio on the front page.",
        rule: "If it does something, give it an edge. If it goes somewhere, give it an arrow.",
      },
      {
        id: "targets",
        title: "Big, close things are faster to hit.",
        name: "Fitts's law",
        tryIt: "Tap the big box, then the little one. On a phone you'll feel it right away.",
        why: "Paul Fitts worked it out in 1954: the time it takes to hit something goes up with distance and down with size. Thumbs didn't exist as a design problem yet, but the math held.",
        here: "Boxed links are at least 48px tall, which is about a thumb.",
        rule: "Aim for 44px or more on anything you tap.",
      },
      {
        id: "motion",
        title: "Motion should answer you.",
        name: "Feedback",
        tryIt: "Point at the card, or tap it. It moves because you did.",
        why: "Things that move by themselves pull your eye off the sentence you're reading. Something that moves when you touch it tells you it heard you.",
        here: "Most of the motion here waits for you: a key, the knob, the menu. With Reduce Motion on, the card sits still.",
        rule: "Keep it short, and make sure the page works without it.",
      },
    ],
  },
];

export const IDEA_COUNT = CHAPTERS.reduce((sum, chapter) => sum + chapter.ideas.length, 0);
