// The one picture that stands for a blog post: beside it on /blog, in the
// polaroid on its own page, and (blog-seo.ts) when its link is shared.

type Post = { slug: string; content: string; coverImage?: string };

/** Posts with finished art in public/blog/covers/ but no cover picked in the admin. */
const COVER_ART = new Set([
  "convex-setup-building-the-perfect-backend-for-your-portfolio",
  "react-three-fiber-the-future-of-web-animation",
  "rust-borrow-checker-vs-garbage-collector",
  "undo-snapshots-vs-operation-log",
]);

/** The post's cover, its cover art, or the first picture in it. Null when it has none. */
export function postPicture(post: Post): string | null {
  if (post.coverImage) return post.coverImage;
  if (COVER_ART.has(post.slug)) return `/blog/covers/${post.slug}.webp`;
  return firstPicture(post.content);
}

/** Posts are HTML or Markdown (blog-content.ts); a Markdown one can hold both kinds of image. */
function firstPicture(content: string): string | null {
  const html = /<img\b[^>]*?\ssrc=(["'])((?:https:\/\/|\/(?!\/)).+?)\1/i;
  if (/^\s*<[a-z]/i.test(content)) return content.match(html)?.[2] ?? null;
  const words = content.replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, ""); // code samples aren't pictures
  const inHtml = words.match(html);
  const inMarkdown = words.match(/!\[[^\]]*\]\(\s*<?((?:https:\/\/|\/(?!\/))[^\s)>]+)/i);
  if (inHtml && inMarkdown) return inHtml.index! < inMarkdown.index! ? inHtml[2] : inMarkdown[1];
  return inHtml?.[2] ?? inMarkdown?.[1] ?? null;
}

type Framing = {
  /** Where the square crop on /blog looks, as an object-position. */
  focus: string;
  /** Zooms the square in toward `focus`, to leave out something at the edge. */
  zoom?: number;
  /** The picture's own shape, for the polaroid. */
  ratio: number;
};

const SHARE_CARD = 1600 / 840;
const WIDE: Record<string, Framing> = {
  "/blog/covers/beach-city-edition-home-strip.webp": { focus: "92% 50%", ratio: 2360 / 840 },
  "/blog/christmas/christmas-night.webp": { focus: "25% 50%", ratio: 1254 / 610 },
  "/blog/beach-town/radio-desktop-tablet-mobile-wide.webp": { focus: "100% 0%", zoom: 1.42, ratio: 2000 / 644 },
};

/** How to crop a picture. The painted covers are two panels side by side; the right one is the punch line. */
export function pictureFraming(src: string): Framing {
  if (WIDE[src]) return WIDE[src];
  // The zoom steps past the line between the panels.
  if (src.startsWith("/blog/covers/")) return { focus: "100% 50%", zoom: 1.07, ratio: SHARE_CARD };
  return { focus: "50% 50%", ratio: SHARE_CARD };
}

/** next/image only resizes files from this site and UploadThing (next.config.mjs), and throws on any other host. */
export function canResize(src: string): boolean {
  return src.startsWith("/") || /^https:\/\/(utfs\.io|([a-z0-9-]+\.)?ufs\.sh)\/f\//i.test(src);
}
