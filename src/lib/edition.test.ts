import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NEW_YEAR_START } from "./edition-script";

// useEdition's subscribe, without rendering React.
let subscribe: (onChange: () => void) => () => void;
vi.mock("react", () => ({ useSyncExternalStore: (s: typeof subscribe) => { subscribe = s; } }));

const start = Date.parse(NEW_YEAR_START);

beforeEach(() => {
  vi.useFakeTimers({ now: start - 1 });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("doesn't miss midnight when the hour turns during a check", async () => {
  let worn = "christmas";
  let first = true;
  const resolve = () => {
    worn = Date.now() >= start ? "newyear" : "christmas";
    // The clock passes midnight just after the first check has read it.
    if (first) vi.setSystemTime(start);
    first = false;
    return worn;
  };
  const events = { addEventListener() {}, removeEventListener() {} };
  vi.stubGlobal("document", { ...events, hidden: false, documentElement: { classList: { contains: (name: string) => name === worn } } });
  vi.stubGlobal("window", { ...events, beachEdition: { resolve, preview: () => null } });

  const { onNewYearMidnight, useEdition } = await import("./edition");
  const play = vi.fn();
  onNewYearMidnight(play);
  useEdition();
  const stop = subscribe(() => {});
  vi.advanceTimersByTime(1000);
  stop();

  expect(worn).toBe("newyear");
  expect(play).toHaveBeenCalledTimes(1);
});
