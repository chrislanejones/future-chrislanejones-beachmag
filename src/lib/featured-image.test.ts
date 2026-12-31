import { expect, it } from "vitest";
import { outrankedMedia } from "./featured-image";

const rows = [
  { _id: "old", url: "/old.webp", assignedToType: "blogPost" },
  { _id: "picked", url: "/new.webp", assignedToType: "blogPost" },
  { _id: "audio", url: "/a.mp3", assignedToType: "document" },
];

it("unassigns the post's other pictures and leaves the picked one and documents", () => {
  expect(outrankedMedia(rows, "/new.webp")).toEqual(["old"]);
});
it("unassigns every picture when the featured image is removed", () => {
  expect(outrankedMedia(rows, "")).toEqual(["old", "picked"]);
});
