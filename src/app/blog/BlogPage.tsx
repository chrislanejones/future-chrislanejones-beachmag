"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { canResize, pictureFraming, postPicture } from "@/lib/post-picture";
import type { Doc } from "../../../convex/_generated/dataModel";

// Dates a person reads are MM-DD-YYYY; posts are stamped in UTC.
const readableDate = (time: number) => {
  const date = new Date(time);
  return [date.getUTCMonth() + 1, date.getUTCDate()].map((n) => String(n).padStart(2, "0")).join("-") + "-" + date.getUTCFullYear();
};

/** The square beside each post. A post without a picture gets the page's own beach. */
function EntryPhoto({ post }: { post: Doc<"blogPosts"> }) {
  const src = postPicture(post) ?? "/banners/blog-day.webp";
  const { focus, ratio, zoom = 1 } = pictureFraming(src);
  return (
    // The title is the link people and screen readers use; this one is for the mouse.
    <Link className="journal-photo" href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden="true">
      {/* Asks for the whole picture's width, not the 170px square cut from it. */}
      <Image src={src} alt="" fill sizes={`${Math.ceil(170 * ratio * zoom)}px`} unoptimized={!canResize(src)} style={{ objectPosition: focus, transform: `scale(${zoom})`, transformOrigin: focus }} />
    </Link>
  );
}

// "Off the deep end.": the journal, latest first, with a search. The list
// is server-rendered; the search only narrows it.
export default function BlogPage({ posts }: { posts: Doc<"blogPosts">[] }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const filtered = posts.filter((post) =>
    [post.title, post.excerpt, ...(post.tags ?? [])].join(" ").toLowerCase().includes(query),
  );
  const years = posts.map((post) => new Date(post.createdAt).getUTCFullYear());
  const span = years.length ? `${Math.min(...years)}-${Math.max(...years)}` : "";
  return (
    <>
      <div className="section-rule">
        <p>THE JOURNAL / LATEST FIRST</p>
        <p>{span}</p>
      </div>
      <div className="journal-search">
        <label>
          FIND A STORY
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the journal…" aria-controls="journal-results" />
        </label>
        <p role="status" aria-live="polite">{filtered.length} of {posts.length} articles</p>
      </div>
      <div id="journal-results">
        {filtered.length ? (
          filtered.map((post) => (
            <article className="journal-entry" key={post._id}>
              <EntryPhoto post={post} />
              <div className="journal-title">
                <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
                <time dateTime={new Date(post.createdAt).toISOString()}>{readableDate(post.createdAt)}</time>
              </div>
              <div className="journal-teaser">
                <p>{post.excerpt}</p>
                <Link className="read-link" href={`/blog/${post.slug}`}>
                  Read article<span className="sr-only">: {post.title}</span> <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </article>
          ))
        ) : (
          <div className="no-articles">
            <h2>{posts.length ? "No matching articles." : "No articles yet."}</h2>
            <p>{posts.length ? "Try another title or topic." : "New writing will appear here."}</p>
            {search && <button type="button" className="clear-search" onClick={() => setSearch("")}>Clear search</button>}
          </div>
        )}
      </div>
    </>
  );
}
