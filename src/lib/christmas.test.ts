import { expect, test } from "vitest";
import { CHRISTMAS_SCRIPT } from "./christmas";

function run(now: string, search = "", stored?: string) {
  let active = false;
  const clock = class extends Date {
    constructor() { super(now); }
  };
  const storage = {
    getItem: () => stored,
    setItem: (_key: string, value: string) => { stored = value; },
    removeItem: () => { stored = undefined; },
  };
  const classList = { toggle: (name: string, on: boolean) => { active = name === "christmas" && on; } };
  new Function("document", "location", "sessionStorage", "Date", CHRISTMAS_SCRIPT)(
    { documentElement: { classList } }, { search }, storage, clock,
  );
  return { active, stored };
}

test("Christmas runs December 1 through 25 in Florida, whatever the UTC date", () => {
  expect(run("2026-12-01T04:59:59Z").active).toBe(false);
  expect(run("2026-12-01T05:00:00Z").active).toBe(true);
  expect(run("2026-12-26T04:59:59Z").active).toBe(true);
  expect(run("2026-12-26T05:00:00Z").active).toBe(false);
  expect(run("2026-12-31T23:00:00Z").active).toBe(false);
});

test("preview overrides persist in the tab until reset", () => {
  const summer = "2027-07-01T12:00:00Z";
  const preview = run(summer, "?christmas=on");
  expect(preview).toEqual({ active: true, stored: "on" });
  expect(run(summer, "", preview.stored).active).toBe(true);
  expect(run(summer, "?christmas=auto", preview.stored)).toEqual({ active: false, stored: undefined });
  expect(run("2026-12-25T12:00:00Z", "?christmas=off")).toEqual({ active: false, stored: "off" });
});
