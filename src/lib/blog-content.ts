// src/lib/blog-content.ts
// Post bodies are stored as HTML or Markdown. The server renders them into
// the page (so crawlers and AI tools see the text), the client mounts known
// widgets into that DOM, and the admin preview/editor shows the same output.
// Every path goes through sanitizePostHtml, so stored or pasted HTML can't run
// scripts, event handlers, or javascript: links anywhere on the site.
//
// sanitize-html parses with htmlparser2 and needs no DOM, so the same
// allowlist runs on the server, in the browser, and in Vercel functions
// (jsdom-based sanitizers broke there; see ADR-008).
import sanitizeHtml from "sanitize-html";
import { marked } from "marked";

const GLOBAL_ATTRIBUTES = ["class", "title", "lang", "dir", "role", "aria-*", "data-*"];

export const POST_POLICY: sanitizeHtml.IOptions = {
  // Content tags only. Active or layout-hijacking content (script, style,
  // iframe, object, embed, forms, link, meta, base, svg) is never allowed.
  allowedTags: [
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "div", "span",
    "section", "article", "aside", "header", "footer",
    "a", "img", "figure", "figcaption", "picture", "source", "video", "audio", "track",
    "ul", "ol", "li", "dl", "dt", "dd", "blockquote", "pre", "code", "kbd", "samp", "var",
    "em", "strong", "b", "i", "u", "s", "del", "ins", "mark", "sub", "sup", "small",
    "abbr", "cite", "q", "time", "details", "summary",
    "table", "caption", "colgroup", "col", "thead", "tbody", "tfoot", "tr", "th", "td",
  ],
  // No style, no event handlers, and no id/name (they can clobber globals).
  // data-* keeps widget markers like data-stepper.
  allowedAttributes: {
    "*": GLOBAL_ATTRIBUTES,
    a: ["href", "target", "rel"],
    img: ["src", "srcset", "sizes", "alt", "width", "height", "loading", "decoding"],
    source: ["src", "srcset", "sizes", "type", "media"],
    video: ["src", "poster", "controls", "width", "height", "loop", "muted", "playsinline", "preload"],
    audio: ["src", "controls", "loop", "muted", "preload"],
    track: ["src", "kind", "srclang", "label", "default"],
    ol: ["start", "reversed", "type"],
    li: ["value"],
    th: ["colspan", "rowspan", "scope", "headers"],
    td: ["colspan", "rowspan", "headers"],
    col: ["span"],
    colgroup: ["span"],
    time: ["datetime"],
    details: ["open"],
    blockquote: ["cite"],
    q: ["cite"],
    del: ["cite", "datetime"],
    ins: ["cite", "datetime"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowProtocolRelative: false,
  // Dropped along with everything inside them, not just unwrapped.
  nonTextTags: ["script", "style", "textarea", "option", "noscript", "iframe", "object", "embed", "template", "title", "xmp", "noembed", "noframes", "svg", "math"],
  transformTags: {
    // A link that opens a new tab never gets a handle back to this page.
    a: (tagName, attribs) => {
      if (attribs.target !== "_blank") return { tagName, attribs };
      const rel = new Set((attribs.rel ?? "").split(/\s+/).filter(Boolean));
      rel.add("noopener");
      rel.add("noreferrer");
      return { tagName, attribs: { ...attribs, rel: [...rel].join(" ") } };
    },
  },
};

export function sanitizePostHtml(html: string): string {
  return sanitizeHtml(html, POST_POLICY);
}

/** A button for a post, on its own line; "" if the link isn't a web address or a page here. */
export function postButtonHtml(label: string, url: string): string {
  const href = url.trim();
  if (!/^(https?:\/\/[^/\s]|\/(?!\/))/i.test(href)) return "";
  const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return sanitizePostHtml(`<p><a class="radio-key" href="${escape(href)}">${escape(label.trim())}</a></p>`);
}

/**
 * Puts a button in a post's source after the paragraph the caret is in, so it
 * never splits one. With no caret (0) it goes last: a Markdown post that began
 * with a tag would be read as HTML.
 */
export function insertPostButton(content: string, caret: number, button: string): string {
  const isHtml = /^\s*<[a-z]/i.test(content);
  const rest = content.slice(caret);
  const end = isHtml
    ? rest.match(/<\/(?:p|h[1-6]|ul|ol|blockquote|pre|table|figure|div)>/i)
    : rest.match(/\n\s*\n/);
  const at = caret && end ? caret + end.index! + (isHtml ? end[0].length : 0) : content.length;
  return [content.slice(0, at).trimEnd(), button, content.slice(at).trimStart()].filter(Boolean).join("\n\n");
}

export function renderPostHtml(content: string | undefined): string {
  if (!content) return "";
  const trimmed = content.trim();
  // HTML posts pass through; anything else is Markdown. Marked does not
  // sanitize, so both branches go through the same allowlist.
  const html = /^<[a-z][\s\S]*>/i.test(trimmed) ? trimmed : (marked.parse(trimmed) as string);
  return sanitizePostHtml(html);
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", nbsp: " " };

/**
 * Gives every h2 in rendered post HTML a `section-N` id (keeping one it
 * already has) and lists them, for the article's "In this edition" index.
 * Runs on sanitized output, so the ids are the only thing it adds.
 */
export function withSectionIds(html: string): { html: string; sections: { id: string; label: string }[] } {
  const sections: { id: string; label: string }[] = [];
  const out = html.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (_match, attrs: string | undefined, inner: string) => {
    const existing = attrs?.match(/\sid="([^"]+)"/)?.[1];
    const id = existing ?? `section-${sections.length + 1}`;
    const label = inner
      .replace(/<[^>]+>/g, "")
      .replace(/&(#x27|#39|amp|lt|gt|quot|nbsp);/g, (_e, name: string) => ENTITIES[name])
      .trim();
    sections.push({ id, label });
    return existing ? `<h2${attrs}>${inner}</h2>` : `<h2${attrs ?? ""} id="${id}">${inner}</h2>`;
  });
  return { html: out, sections };
}
