import { expect, test } from "vitest";
import { HUMAN_QUESTIONS, isHumanAnswer } from "./human-check";

test("every listed answer passes, and a blank never does", () => {
  HUMAN_QUESTIONS.forEach(({ answers }, i) => {
    for (const answer of answers) expect(isHumanAnswer(i, answer)).toBe(true);
    expect(isHumanAnswer(i, "  ")).toBe(false);
  });
});

test.each([
  [0, " 8 ", true],
  [0, "Eight!", true],
  [0, "35", false],
  [1, "You’re hired", true],
  [1, "you're", true],
  [1, "Your hired", false],
  [2, "No.", true],
  [2, "yes", false],
  [3, "They're", true],
  [3, "their", false],
])("question %i, “%s” → %s", (question, answer, passes) => {
  expect(isHumanAnswer(question, answer)).toBe(passes);
});
