import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canResize, pictureFraming, postPicture } from "./post-picture";

const post = { slug: "a-post", content: "<p>Words</p>" };

describe("postPicture", () => {
  it("takes the cover, then the cover art, then the first picture", () => {
    expect(postPicture({ ...post, coverImage: "/x.webp", content: '<img src="/y.webp">' })).toBe("/x.webp");
    const art = postPicture({ ...post, slug: "rust-borrow-checker-vs-garbage-collector" });
    expect(existsSync(`public${art}`)).toBe(true);
    expect(postPicture({ ...post, content: '<img class="a" src="/y.webp"><img src="/z.webp">' })).toBe("/y.webp");
  });
  it("finds pictures in single-quoted HTML and in Markdown, whichever is first", () => {
    const first = (content: string) => postPicture({ ...post, content });
    expect(first("<p>Hi</p><img src='/y.webp' alt=\"\">")).toBe("/y.webp");
    expect(first('Hi\n\n![A pier](/y.webp "Pier")\n\n<img src="/z.webp">')).toBe("/y.webp");
    expect(first('Hi\n\n<img src="/z.webp">\n\n![A pier](https://utfs.io/f/y)')).toBe("/z.webp");
    expect(first("Hi\n\n```md\n![no](/code.webp)\n```\n\n`![no](/code.webp)`\n\n![yes](/y.webp)")).toBe("/y.webp");
    expect(first("![no](javascript:alert) ![no](//x.com/a.png) ![no](data:image/png;base64,AA)")).toBeNull();
  });
  it("is null when there is nothing to show", () => {
    expect(postPicture(post)).toBeNull();
    expect(postPicture({ ...post, content: '<img src="data:image/png;base64,AA">' })).toBeNull();
  });
});

it("crops the painted covers to one panel and everything else to the middle", () => {
  expect(pictureFraming("/blog/covers/undo-snapshots-vs-operation-log.webp")).toMatchObject({ focus: "100% 50%", zoom: 1.07 });
  expect(pictureFraming("/blog/covers/beach-city-edition-home-strip.webp").zoom).toBeUndefined();
  expect(pictureFraming("https://utfs.io/f/x")).toEqual({ focus: "50% 50%", ratio: 1600 / 840 });
});

it("only resizes pictures next/image accepts", () => {
  expect(["/a.webp", "https://utfs.io/f/x", "https://abc.ufs.sh/f/x"].every(canResize)).toBe(true);
  expect(canResize("https://example.com/a.webp")).toBe(false);
});
