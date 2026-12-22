"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import {
  Copy,
  ExternalLink,
  Gift,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type Card = Doc<"christmasCards">;

const linkFor = (code: string) => `https://christmas.chrislanejones.com/${code}`;
const wordsFor = (card: Card) =>
  `Merry Christmas, ${card.name}! Here is your card: ${linkFor(card.code)}`;
const why = (error: unknown) =>
  error instanceof ConvexError ? String(error.data) : "That did not save. Try again.";

async function copy(code: string, done: string) {
  try {
    await navigator.clipboard.writeText(linkFor(code));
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
      await copy(code, "Link made and copied");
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
      <form
        onSubmit={add}
        className="bg-(--color-panel) border border-(--color-border) rounded-2xl p-6"
      >
        <label htmlFor="christmas-name" className="block font-semibold text-ink">
          Who is the card for?
        </label>
        <p id="christmas-name-help" className="text-sm text-muted mt-1 mb-3">
          The cover will say &ldquo;Merry Christmas, {name.trim() || "Bob"}&rdquo;. Each person gets
          their own link.
        </p>
        <div className="flex flex-wrap gap-2">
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
          <Button type="submit" variant="primary" className="gap-2" disabled={busy || !name.trim()}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            {busy ? "Making…" : "Make their link"}
          </Button>
        </div>
      </form>

      <section className="bg-(--color-panel) border border-(--color-border) rounded-2xl p-6">
        <h2 className="font-semibold text-ink mb-3">
          Cards{cards ? ` (${cards.length})` : ""}
        </h2>
        {cards === undefined && <p className="text-sm text-muted">Loading…</p>}
        {cards?.length === 0 && (
          <div className="py-10 text-center text-muted">
            <Gift className="w-10 h-10 mx-auto opacity-40 mb-3" aria-hidden="true" />
            <p className="text-sm">No cards yet. Type a name above to make the first link.</p>
          </div>
        )}
        <ul className="divide-y divide-(--color-border)">
          {cards?.map((card) => (
            <li key={card._id} className="flex flex-wrap items-center gap-3 py-3">
              {editing?.card._id === card._id ? (
                <form onSubmit={saveName} className="flex flex-1 flex-wrap gap-2">
                  <Input
                    autoFocus
                    aria-label={`New name for ${card.name}`}
                    className="flex-1 min-w-40"
                    value={editing.name}
                    maxLength={40}
                    onChange={(e) => setEditing({ card, name: e.target.value })}
                    onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={!editing.name.trim()}>
                    Save
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </form>
              ) : (
                <>
                  <div className="flex-1 min-w-48">
                    <p className="font-medium text-ink">{card.name}</p>
                    <p className="text-xs text-muted font-mono break-all">{linkFor(card.code)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="gap-2"
                      aria-label={`Copy the link for ${card.name}`}
                      onClick={() => copy(card.code, "Link copied")}
                    >
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      Copy
                    </Button>
                    <Button asChild variant="secondary" size="icon-sm">
                      <a href={`sms:?&body=${encodeURIComponent(wordsFor(card))}`} aria-label={`Text the link to ${card.name}`} title="Text it">
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button asChild variant="secondary" size="icon-sm">
                      <a
                        href={`mailto:?subject=${encodeURIComponent("Merry Christmas")}&body=${encodeURIComponent(wordsFor(card))}`}
                        aria-label={`Email the link to ${card.name}`}
                        title="Email it"
                      >
                        <Mail className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button asChild variant="secondary" size="icon-sm">
                      <a href={linkFor(card.code)} target="_blank" rel="noopener noreferrer" aria-label={`Open the card for ${card.name}`} title="Open it">
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button variant="secondary" size="icon-sm" aria-label={`Change the name ${card.name}`} title="Change the name" onClick={() => setEditing({ card, name: card.name })}>
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </Button>
                    <Button variant="secondary" size="icon-sm" aria-label={`Remove ${card.name}`} title="Remove" onClick={() => setRemoving(card)}>
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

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
