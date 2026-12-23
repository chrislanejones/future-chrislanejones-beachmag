"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import {
  Copy,
  Edit2,
  ExternalLink,
  Gift,
  MailOpen,
  Mail,
  MessageCircle,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const ICON = "text-muted hover:text-ink"; // the row buttons, like the Redirects list in Settings

type Card = Doc<"christmasCards">;

const linkFor = (code: string) => `https://christmas.chrislanejones.com/${code}`;
/** Your own look at it: the card doesn't count this one (src/link.ts there). */
const lookAt = (code: string) => `${linkFor(code)}?look`;
/** The text to paste into a message: the link sits on its own line so the preview shows. */
const wordsFor = (name: string, code: string) =>
  `Merry Christmas, ${name}!\n${linkFor(code)} <-- I built you a 3D Christmas card you can play with`;
const why = (error: unknown) =>
  error instanceof ConvexError ? String(error.data) : "That did not save. Try again.";

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("The browser did not allow copying. Open the link and copy it from there.");
  }
}

export default function ChristmasCardsTab() {
  const cards = useQuery(api.christmasCards.list);
  const create = useMutation(api.christmasCards.create);
  const rename = useMutation(api.christmasCards.rename);
  const remove = useMutation(api.christmasCards.remove);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ card: Card; name: string } | null>(null);
  const [removing, setRemoving] = useState<Card | null>(null);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const code = await create({ name });
      setName("");
      await copy(wordsFor(name.trim(), code), "Card made. The message is copied");
    } catch (error) {
      toast.error(why(error));
    } finally {
      setBusy(false);
    }
  };

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    try {
      await rename({ id: editing.card._id, name: editing.name });
      setEditing(null);
      toast.success("Name changed. The link is the same.");
    } catch (error) {
      toast.error(why(error));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="bg-(--color-panel) border border-(--color-border) rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-accent/10 rounded-lg">
            <Gift className="w-5 h-5 text-accent" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">Christmas Cards{cards ? ` (${cards.length})` : ""}</h2>
            <p className="text-sm text-muted">Each person gets their own private link</p>
          </div>
        </div>

        <form
          onSubmit={add}
          className="mb-6 p-4 bg-(--color-muted-accent) rounded-xl border border-(--color-border) space-y-2"
        >
          <label htmlFor="christmas-name" className="block text-xs font-medium text-muted uppercase tracking-wide">
            Who is the card for?
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="christmas-name"
              aria-describedby="christmas-name-help"
              className="flex-1 min-w-48"
              value={name}
              maxLength={40}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
              placeholder="Bob and Sue"
            />
            <Button type="submit" variant="primary" size="sm" className="gap-2" disabled={busy || !name.trim()}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              {busy ? "Making…" : "Add Card"}
            </Button>
          </div>
          <p id="christmas-name-help" className="text-xs text-muted">
            The cover will say &ldquo;Merry Christmas, {name.trim() || "Bob"}&rdquo;. The message and link are copied for you to paste.
          </p>
        </form>

        {cards === undefined && <p role="status" className="text-sm text-muted">Loading…</p>}
        {cards?.length === 0 && (
          <p className="text-sm text-muted text-center py-8">No cards yet. Type a name above to make the first link.</p>
        )}
        <ul className="space-y-2">
          {cards?.map((card) => (
            <li
              key={card._id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 rounded-xl bg-(--color-muted-accent) border border-(--color-border)"
            >
              {editing?.card._id === card._id ? (
                <form onSubmit={saveName} className="flex flex-1 flex-wrap items-center gap-2">
                  <Input
                    autoFocus
                    aria-label={`New name for ${card.name}`}
                    className="flex-1 min-w-40"
                    value={editing.name}
                    maxLength={40}
                    onChange={(e) => setEditing({ card, name: e.target.value })}
                    onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                  />
                  <Button variant="secondary" size="sm" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" className="gap-2" disabled={!editing.name.trim()}>
                    <Save className="w-4 h-4" aria-hidden="true" />
                    Save
                  </Button>
                </form>
              ) : (
                <>
                  <p className="flex-1 min-w-32 text-sm font-medium text-ink break-words">{card.name}</p>
                  <span className={`flex items-center gap-1.5 text-xs ${card.openedAt ? "font-medium text-ink" : "text-muted"}`}>
                    {card.openedAt ? (
                      <MailOpen className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    ) : (
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {card.openedAt ? "Opened" : "Not opened"}
                  </span>
                  <code className="text-sm font-mono text-muted">/{card.code}</code>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon-sm" className={ICON} aria-label={`Copy the link for ${card.name}`} title="Copy the link" onClick={() => copy(linkFor(card.code), "Link copied")}>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" className={ICON} aria-label={`Copy the message for ${card.name}`} title="Copy the message to text" onClick={() => copy(wordsFor(card.name, card.code), "Message copied")}>
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                    <Button asChild variant="ghost" size="icon-sm" className={ICON}>
                      <a
                        href={`mailto:?subject=${encodeURIComponent("Merry Christmas")}&body=${encodeURIComponent(wordsFor(card.name, card.code))}`}
                        aria-label={`Email the link to ${card.name}`}
                        title="Email it"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button asChild variant="ghost" size="icon-sm" className={ICON}>
                      <a href={lookAt(card.code)} target="_blank" rel="noopener noreferrer" aria-label={`Open the card for ${card.name}`} title="Open it (not counted)">
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button variant="ghost" size="icon-sm" className={ICON} aria-label={`Change the name ${card.name}`} title="Change the name" onClick={() => setEditing({ card, name: card.name })}>
                      <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted hover:text-(--color-danger) hover:bg-(--color-danger)/10"
                      aria-label={`Remove ${card.name}`}
                      title="Remove"
                      onClick={() => setRemoving(card)}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>

      {removing && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setRemoving(null)}
          title={`Remove ${removing.name}?`}
          description="Their link stops opening the card. This cannot be undone."
          confirmLabel="Remove"
          onConfirm={async () => {
            try {
              await remove({ id: removing._id });
              setRemoving(null);
            } catch (error) {
              toast.error(why(error));
            }
          }}
        />
      )}
    </div>
  );
}
