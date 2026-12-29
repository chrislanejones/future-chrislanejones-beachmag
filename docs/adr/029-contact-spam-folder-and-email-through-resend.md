# ADR-029: Contact messages are filed as spam, not refused, and real ones are emailed through Resend
Date: 2026-12-28   Status: draft

## Context
The contact forms get an SEO pitch every few days from a fresh address, so the rate limits (ADR-004)
never trip. Chris only sees a message when he opens the admin. On 10-24-2026 he chose a hidden box, a
timer and a spam flag over a captcha.

## Decision
`contactMessages.create` takes two optional signals from the form: `trap`, a box people can't see, and
`elapsedMs`. `convex/spam.ts` judges those and the wording. A hit saves the message with `spam: true`;
the admin lists it under Spam, where it can be moved back. A web address alone is not a hit, because
real clients send theirs.

A message that isn't spam schedules `contactEmail.send`, which posts to Resend's API with `fetch`, no
package. It needs `RESEND_API_KEY` and `CONTACT_NOTIFY_EMAIL` on the deployment. Without both, nothing
is sent and messages save as before.

## Consequences
+ Nothing is lost to a wrong guess, and a failed email loses nothing: the message is already saved.
- Resend sees the visitor's name, email, phone and message.
- The form sends arguments the old function refuses, so Convex must be deployed before the site (ADR-020).
- A bot that skips the form sends no signals; only the wording and the rate limits catch it.

## Alternatives rejected
- Refusing spam outright. A wrong guess would lose a client without anyone knowing.
- Turnstile or BotID. More work and a script on the page; still open if pitches keep coming.
- Sending through Gmail. It needs an account password or OAuth on the server.

## Evidence
[Rules](../../convex/spam.ts), [email](../../convex/contactEmail.ts), [tests](../../convex/spam.test.ts).

Reversal cost: low. Remove the two variables to stop email; ignore the `spam` field.

[Decision index](INDEX.md) · [Chapter 10](README.md)
