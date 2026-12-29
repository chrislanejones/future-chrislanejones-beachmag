// Is a contact message a sales pitch? A hit files it under Spam in the admin
// and sends no email. Nothing is thrown away, so a wrong guess can be undone.

const PITCHES = [
  /\bbacklinks?\b/i,
  /\bguest posts?\b/i,
  /\bdomain authority\b/i,
  /\b(first|top|1st) page (of|on|in) (google|search|bing)/i,
  /\b(ahead of|outrank|beat) (all )?(of )?(your |the )?competitors?\b/i,
  /\btargeted (visitors|traffic|leads)\b/i,
  /\b(rank|ranking|ranked) (your (site|website)|higher|#?1)\b/i,
  /\b(increase|boost|improve|grow) your (organic |website |search |google |seo )*(traffic|rankings?|visibility)\b/i,
  /\bfree (seo|website) (audit|report|analysis)\b/i,
];

/** Nobody reads the page and fills in the form in under three seconds. */
const TOO_FAST_MS = 3000;

export function looksLikeSpam(sent: { message: string; trap?: string; elapsedMs?: number }): boolean {
  if (sent.trap?.trim()) return true;
  if (sent.elapsedMs !== undefined && sent.elapsedMs < TOO_FAST_MS) return true;
  return PITCHES.some((pitch) => pitch.test(sent.message));
}
