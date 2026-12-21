import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { postImage, postTitle } from "./blog-seo";

const post = { title: "A post", slug: "a-post", content: "<p>Words</p>" };
const SITE = "https://www.chrislanejones.com";

describe("postImage", () => {
  it("uses the picked cover first", () => {
    expect(postImage({ ...post, coverImage: "/blog/covers/x.webp", content: '<img src="/y.webp">' })).toBe(`${SITE}/blog/covers/x.webp`);
    expect(postImage({ ...post, coverImage: "https://utfs.io/f/x" })).toBe("https://utfs.io/f/x");
  });
  it("uses cover art that ships with the site, and the file exists", () => {
    const image = postImage({ ...post, slug: "undo-snapshots-vs-operation-log" });
    expect(image).toBe(`${SITE}/blog/covers/undo-snapshots-vs-operation-log.webp`);
    expect(existsSync(`public${image.slice(SITE.length)}`)).toBe(true);
  });
  it("falls back to the first picture in the post, then the site image", () => {
    expect(postImage({ ...post, content: '<p><img class="wrap-right" src="/hero/a.webp" alt=""></p><img src="/b.webp">' })).toBe(`${SITE}/hero/a.webp`);
    expect(postImage({ ...post, content: '<img src="data:image/png;base64,AA">' })).toBe(`${SITE}/Professional-Photo-of-Chris-Lane-Jones.webp`);
    expect(postImage(post)).toBe(`${SITE}/Professional-Photo-of-Chris-Lane-Jones.webp`);
  });
});

describe("postTitle", () => {
  it("keeps the name on short titles and drops it from long ones", () => {
    expect(postTitle("Christmas on the Beach")).toBe("Christmas on the Beach");
    expect(postTitle("A Christmas Card That Checks Your Phone First")).toEqual({ absolute: "A Christmas Card That Checks Your Phone First" });
  });
});
