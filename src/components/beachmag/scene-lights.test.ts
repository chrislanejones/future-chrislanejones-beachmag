// @vitest-environment node
import { expect, test } from "vitest";
import { BANNER_SCENES } from "../coastal/scene-banner";
import { strands } from "./scene-lights";

test("every beach banner has a strand matched to its own camera", () => {
  expect(Object.keys(strands).sort()).toEqual(Object.keys(BANNER_SCENES).sort());
  for (const scene of Object.values(BANNER_SCENES)) {
    expect(scene.focus).toMatch(/^\d+% \d+%$/);
  }
});
