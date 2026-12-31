import { expect, test } from "vitest";
import { EDITION_SCRIPT, type EditionSwitch } from "./edition-script";

type Stored = Record<string, string>;

/** Runs the <head> script against a stand-in page and reports what it did. */
function run(now: string, search = "", stored: Stored = {}, blocked = false) {
  const session = new Map(Object.entries(stored));
  const classes = new Set<string>();
  const clock = { now };
  const FakeDate = class extends Date {
    constructor() { super(clock.now); }
  };
  const guard = () => { if (blocked) throw new Error("storage is blocked"); };
  const page: { beachEdition?: EditionSwitch } = {};
  new Function("document", "location", "sessionStorage", "Date", "window", EDITION_SCRIPT)(
    { documentElement: { classList: { toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)) } } },
    { search },
    {
      getItem: (key: string) => { guard(); return session.get(key) ?? null; },
      setItem: (key: string, value: string) => { guard(); session.set(key, value); },
      removeItem: (key: string) => { guard(); session.delete(key); },
    },
    FakeDate,
    page,
  );
  return { edition: () => [...classes].join("+") || "regular", stored: () => Object.fromEntries(session), at: (time: string) => { clock.now = time; page.beachEdition!.resolve(); }, page: page.beachEdition! };
}

test("Christmas hands off to New Year, and New Year to the regular beach, on Florida time", () => {
  expect(run("2026-12-01T04:59:59Z").edition()).toBe("regular");
  expect(run("2026-12-01T05:00:00Z").edition()).toBe("christmas");
  expect(run("2027-01-01T04:59:59Z").edition()).toBe("christmas");
  expect(run("2027-01-01T05:00:00Z").edition()).toBe("newyear");
  expect(run("2027-01-04T04:59:59Z").edition()).toBe("newyear");
  expect(run("2027-01-04T05:00:00Z").edition()).toBe("regular");
});

test("the 2027 art stays in 2027; Christmas comes back every December", () => {
  expect(run("2028-01-01T05:00:00Z").edition()).toBe("regular");
  expect(run("2028-01-02T12:00:00Z").edition()).toBe("regular");
  expect(run("2027-12-10T12:00:00Z").edition()).toBe("christmas");
});

test("an open tab follows the calendar across each boundary", () => {
  const tab = run("2027-01-01T04:59:59Z");
  tab.at("2027-01-01T05:00:00Z");
  expect(tab.edition()).toBe("newyear");
  tab.at("2027-01-04T05:00:00Z");
  expect(tab.edition()).toBe("regular");
});

test("a preview lasts the tab, on any date, until ?name=auto", () => {
  const summer = "2027-07-01T12:00:00Z";
  for (const name of ["christmas", "newyear", "vice"]) {
    const preview = run(summer, `?${name}=on`);
    expect(preview.edition()).toBe(name);
    expect(run(summer, "", preview.stored()).edition()).toBe(name);
    const reset = run(summer, `?${name}=auto`, preview.stored());
    expect(reset.edition()).toBe("regular");
    expect(reset.stored()).toEqual({});
  }
});

test("a new preview replaces the old one, and beats the calendar", () => {
  const swapped = run("2026-12-20T12:00:00Z", "?newyear=on", { christmas: "on" });
  expect(swapped.edition()).toBe("newyear");
  expect(swapped.stored()).toEqual({ newyear: "on" });
  expect(run("2027-01-02T12:00:00Z", "?christmas=on").edition()).toBe("christmas");
  expect(run("2027-01-02T12:00:00Z", "?vice=on", { newyear: "on" }).edition()).toBe("vice");
});

test("off hides that edition only", () => {
  const off = run("2026-12-31T12:00:00Z", "?christmas=off");
  expect(off.edition()).toBe("regular");
  off.at("2027-01-01T05:00:00Z");
  expect(off.edition()).toBe("newyear");
  expect(run("2027-01-02T12:00:00Z", "?newyear=off").edition()).toBe("regular");
  expect(run("2027-01-02T12:00:00Z", "?newyear=off", { christmas: "on" }).edition()).toBe("christmas");
});

test("auto goes back to the calendar even from another edition's preview", () => {
  expect(run("2027-01-02T12:00:00Z", "?newyear=auto", { christmas: "on" }).edition()).toBe("newyear");
});

test("previews work for the page view when storage is blocked", () => {
  const page = run("2027-07-01T12:00:00Z", "?newyear=on", {}, true);
  expect(page.edition()).toBe("newyear");
  page.page.set("newyear", "auto");
  page.page.resolve();
  expect(page.edition()).toBe("regular");
  expect(run("2027-01-02T12:00:00Z", "", {}, true).edition()).toBe("newyear");
});
