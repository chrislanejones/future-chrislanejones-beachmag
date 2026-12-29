// The "are you a person?" question on the contact form. It runs in the browser
// and only stops bots that fill in the form; the server's own limits are in
// convex/contactMessages.ts.
export const HUMAN_QUESTIONS = [
  {
    ask: "There are five pillows on the couch. My wife goes to HomeGoods and comes home with three more. How many pillows are on the couch now?",
    answers: ["8", "eight", "8 pillows", "eight pillows"],
  },
  { ask: "Which one gets you the job: “Your hired” or “You’re hired”?", answers: ["youre", "youre hired"] },
  { ask: "A shark asks for your password. Do you give it to him, yes or no?", answers: ["no", "nope", "never"] },
  { ask: "There, their or they’re: “___ going to the beach.”", answers: ["theyre", "theyre going to the beach"] },
  { ask: "Is the ocean wet or dry?", answers: ["wet"] },
] as const;

/** Case, spaces, apostrophes and end punctuation don't matter. */
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’‘`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const isHumanAnswer = (question: number, answer: string) =>
  (HUMAN_QUESTIONS[question].answers as readonly string[]).includes(plain(answer));
