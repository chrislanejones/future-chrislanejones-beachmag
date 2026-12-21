import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE, PERSON, SITE_URL } from "./structured-data";

// What search results and shared links show for a blog post.

type Post = { title: string; slug: string; content: string; coverImage?: string };

/** Posts with finished art in public/blog/covers/ but no cover picked in the admin. */
const COVER_ART = new Set([
  "convex-setup-building-the-perfect-backend-for-your-portfolio",
  "react-three-fiber-the-future-of-web-animation",
  "rust-borrow-checker-vs-garbage-collector",
  "undo-snapshots-vs-operation-log",
]);

/** Social crawlers don't follow site-relative paths, so every image is absolute. */
function absolute(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** The post's share image: its cover, its cover art, the first picture in it, then the site's. */
export function postImage(post: Post): string {
  if (post.coverImage) return absolute(post.coverImage);
  if (COVER_ART.has(post.slug)) return absolute(`/blog/covers/${post.slug}.webp`);
  const first = post.content.match(/<img\b[^>]*?\ssrc="((?:https?:\/)?\/[^"]+)"/i)?.[1];
  return absolute(first ?? DEFAULT_OG_IMAGE);
}

/** Search results cut titles near 60 characters. A long one drops the "| Chris Lane Jones" the layout adds. */
export function postTitle(title: string): Metadata["title"] {
  return `${title} | ${PERSON.name}`.length > 60 ? { absolute: title } : title;
}
