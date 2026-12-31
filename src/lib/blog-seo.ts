import type { Metadata } from "next";
import { postPicture } from "./post-picture";
import { DEFAULT_OG_IMAGE, PERSON, SITE_URL } from "./structured-data";

// What search results and shared links show for a blog post.

type Post = { slug: string; content: string; coverImage?: string };

/** Social crawlers don't follow site-relative paths, so every image is absolute. */
function absolute(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** The post's share image: its cover, its cover art, the first picture in it, then the site's. */
export function postImage(post: Post): string {
  return absolute(postPicture(post) ?? DEFAULT_OG_IMAGE);
}

/** Search results cut titles near 60 characters. A long one drops the "| Chris Lane Jones" the layout adds. */
export function postTitle(title: string): Metadata["title"] {
  return `${title} | ${PERSON.name}`.length > 60 ? { absolute: title } : title;
}
