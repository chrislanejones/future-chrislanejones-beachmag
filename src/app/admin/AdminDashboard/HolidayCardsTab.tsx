"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import {
  Briefcase,
  Copy,
  Edit2,
  ExternalLink,
  MailOpen,
  Mail,
  MessageCircle,
  Pin,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../../convex/_generated/api";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { Button } from "@/components/ui/button";
import {
  EmptyList,
  ListHeader,
  ListPanel,
  ListRow,
  Pager,
  PANEL,
  ROW_NOTE,
  SearchBox,
  TwoColumns,
} from "../components/panels";
import { usePager } from "../components/paging";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { KINDS, kindOf, searchCards, type Card, type CardKind } from "./holiday-cards";

const PAGE_SIZE = 20;
const ICON = "text-muted hover:text-ink"; // the row buttons, like the Redirects list in Settings

const linkFor = (code: string) => `https://christmas.chrislanejones.com/${code}`;
/** Your own look at it: the card doesn't count this one (src/link.ts there). */
const lookAt = (code: string) => `${linkFor(code)}?look`;
/** The text to paste into a message: the link sits on its own line so the preview shows. */
const wordsFor = (kind: (typeof KINDS)[number], name: string, code: string) =>
  `${kind.greeting}, ${name}!\n${linkFor(code)} <-- I built you a ${kind.gift} you can play with`;
/** The card's entry on /projects. Edit it in the Projects tab once it is there. */
const PROJECT = {
  title: "3D Christmas Card",
  description:
    "A 3D Christmas card you open and play with in the browser. Friends and family each get a private link that puts their name on the cover. This one is for everyone.",
  category: "app" as const,
  features: [
    "A name on the cover, looked up when the card opens",
    "Random codes in the links, so nobody's name is in one",
    "An admin panel that makes the links and shows which cards have been opened",
  ],
  featured: false,
};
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
  const everyone = useQuery(api.christmasCards.listEveryone);
  const projects = useQuery(api.projects.getAll);
  const createEveryone = useMutation(api.christmasCards.createEveryone);
  const createProject = useSiteMutation(api.projects.create);
  const create = useMutation(api.christmasCards.create);
  const rename = useMutation(api.christmasCards.rename);
  const remove = useMutation(api.christmasCards.remove);
  const [kindId, setKindId] = useState<CardKind>("christmas");
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ card: Card; name: string } | null>(null);
  const [removing, setRemoving] = useState<Card | null>(null);

  const kind = KINDS.find((item) => item.id === kindId)!;
  const inKind = cards?.filter((card) => kindOf(card) === kindId);
  const found = searchCards(inKind ?? [], search);
  const shown = usePager(found, PAGE_SIZE, `${kindId} ${search}`);
  const pinned = everyone?.find((card) => kindOf(card) === kindId);
  const onProjects = projects?.some((project) => pinned && project.customUrl === linkFor(pinned.code));

  const pickKind = (id: CardKind) => {
    setKindId(id);
    setSearch("");
    setEditing(null);
  };

  const makePinned = async () => {
    setBusy(true);
    try {
      await copy(linkFor(await createEveryone({ kind: kindId })), "Link made and copied");
    } catch (error) {
      toast.error(why(error));
    } finally {
      setBusy(false);
    }
  };

  const addProject = async (code: string) => {
    setBusy(true);
    try {
      await createProject({ ...PROJECT, customUrl: linkFor(code) });
      toast.success("On the Projects page. Add a picture in the Projects tab.");
    } catch (error) {
      toast.error(why(error));
    } finally {
      setBusy(false);
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const code = await create({ name, kind: kindId });
      setName("");
      setSearch("");
      shown.setPage(1); // where the new card is
      await copy(wordsFor(kind, name.trim(), code), "Card made. The message is copied");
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
    <TwoColumns className="lg:items-start">
      <ListPanel label="Kinds of cards">
        <ListHeader title="Cards" />
        <div className="space-y-2">
          {KINDS.map((item) => (
            <ListRow key={item.id} selected={item.id === kindId} onSelect={() => pickKind(item.id)}>
              <span className="flex-1">{item.label}</span>
              <span className={ROW_NOTE}>{cards?.filter((card) => kindOf(card) === item.id).length ?? ""}</span>
            </ListRow>
          ))}
        </div>
      </ListPanel>

      <section aria-label={kind.label} className={`${PANEL} lg:col-span-2 min-w-0 p-4`}>
        <h2 className="text-lg font-bold text-ink">{kind.label}</h2>
        <p className="text-sm text-muted mb-4">Each person gets their own private link</p>

        <form
          onSubmit={add}
          className="mb-4 p-4 bg-(--color-muted-accent) rounded-xl border border-(--color-border) space-y-2"
        >
          <label htmlFor="card-name" className="block text-xs font-medium text-muted uppercase tracking-wide">
            Who is this card for?
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="card-name"
              aria-describedby="card-name-help"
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
          <p id="card-name-help" className="text-xs text-muted">
            The cover will say &ldquo;{kind.greeting}, {name.trim() || "Bob"}&rdquo;. The message and link are copied for you to paste.
          </p>
        </form>

        <SearchBox label="Search by name or link code" value={search} onChange={setSearch} />

        {/* Stays put: search and pages only move the people below it. */}
        {everyone && (
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 p-3 rounded-xl bg-(--color-panel) border-2 border-(--color-accent)">
            <Pin className="w-4 h-4 text-(--color-accent) shrink-0" aria-hidden="true" />
            <div className="flex-1 min-w-40">
              <p className="text-sm font-medium text-ink">{kind.greeting}, everyone</p>
              <p className="text-xs text-muted">The public link, for the blog and the site</p>
            </div>
            {pinned ? (
              <>
                <code className="text-sm font-mono text-muted">/{pinned.code}</code>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon-sm" className={ICON} aria-label="Copy the link for everyone" title="Copy the link" onClick={() => copy(linkFor(pinned.code), "Link copied")}>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                  <Button asChild variant="ghost" size="icon-sm" className={ICON}>
                    <a href={lookAt(pinned.code)} target="_blank" rel="noopener noreferrer" aria-label="Open the card for everyone" title="Open it (not counted)">
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
                {kindId === "christmas" && projects && !onProjects && (
                  <Button variant="secondary" size="sm" className="gap-2" disabled={busy} onClick={() => addProject(pinned.code)}>
                    <Briefcase className="w-4 h-4" aria-hidden="true" />
                    Add to Projects page
                  </Button>
                )}
              </>
            ) : (
              <Button variant="secondary" size="sm" className="gap-2" disabled={busy} onClick={makePinned}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Make the link
              </Button>
            )}
          </div>
        )}

        {cards === undefined && <p role="status" className="text-sm text-muted">Loading…</p>}
        {inKind && found.length === 0 && (
          <EmptyList>
            {inKind.length ? `Nobody matches “${search.trim()}”.` : "No cards yet. Type a name above to make the first link."}
          </EmptyList>
        )}
        <ul className="space-y-2">
          {shown.items.map((card) => (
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
                      <MailOpen className="w-3.5 h-3.5 text-(--color-accent)" aria-hidden="true" />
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
                    <Button variant="ghost" size="icon-sm" className={ICON} aria-label={`Copy the message for ${card.name}`} title="Copy the message to text" onClick={() => copy(wordsFor(kind, card.name, card.code), "Message copied")}>
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                    <Button asChild variant="ghost" size="icon-sm" className={ICON}>
                      <a
                        href={`mailto:?subject=${encodeURIComponent(kind.greeting)}&body=${encodeURIComponent(wordsFor(kind, card.name, card.code))}`}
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

        <Pager label="Pages of cards" pager={shown} />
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
    </TwoColumns>
  );
}
