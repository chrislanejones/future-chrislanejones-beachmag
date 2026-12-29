import { v } from "convex/values";
import { internalAction } from "./_generated/server";

/** Both have to be set on the deployment; without them no email is sent. */
export const canEmail = () => Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_NOTIFY_EMAIL);

// Tells the owner about a new contact message (ADR-029). The message is already
// saved, so a failed email loses nothing: it is in the admin's Messages tab.
export const send = internalAction({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    message: v.string(),
    source: v.string(),
  },
  returns: v.null(),
  handler: async (_ctx, args) => {
    if (!canEmail()) return null;
    const answer = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Resend's own sender: it may write to the account's owner without a domain set up.
        from: "Website contact form <onboarding@resend.dev>",
        to: [process.env.CONTACT_NOTIFY_EMAIL],
        reply_to: args.email,
        subject: `New message from ${args.name.replace(/\s+/g, " ").slice(0, 80)}`,
        text: [
          args.message,
          "",
          "--",
          `Name: ${args.name}`,
          `Email: ${args.email}`,
          ...(args.phone ? [`Phone: ${args.phone}`] : []),
          `Sent from: ${args.source}`,
        ].join("\n"),
      }),
    });
    // Only the status: the body could repeat the visitor's details in the logs.
    if (!answer.ok) throw new Error(`Contact email not sent: Resend answered ${answer.status}`);
    return null;
  },
});
