"use client";

import { useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Calendar, Edit2, Image as ImageIcon, MapPin, Plus, Save } from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { HOME_EVENTS, applyTitles, eventHref, eventTitle, findEvent, type HomeEvent } from "@/components/beachmag/events";
import { MediaDrawer } from "../components/MediaDrawer";
import { ErrorDisplay } from "../components/ErrorDisplay";
import { SuccessDisplay } from "../components/SuccessDisplay";
import { Button } from "@/components/ui/button";
import {
  DeleteButton,
  DETAIL_BODY,
  DetailHeader,
  DetailPanel,
  EmptyDetail,
  EmptyList,
  FilterTabs,
  ImageSlot,
  LIST,
  ListHeader,
  ListPanel,
  ListRow,
  OpenLink,
  ROW_NOTE,
  Select,
  Thumb,
  TwoColumns,
  usePane,
} from "../components/panels";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

import { currentEventQuarter, eventDate, eventQuarter, eventQuarterOptions, quarterLabel } from "./event-quarters";

const blank = { url: "", alt: "", caption: "", credit: "", stock: false };
const eventsByDate = [...HOME_EVENTS].sort((a, b) => b.start.localeCompare(a.start));

// Titles: the code holds each event's defaults; saving here overrides them on
// the live site. "Has its own title each time" is for a recurring meetup like
// AI Connect Jax, where every month's talk has a name. Off: one title only.
function EventTitleEditor({ event, saved }: { event: HomeEvent; saved: Doc<"eventTitles"> | null | undefined }) {
  const save = useSiteMutation(api.eventTitles.save);
  const reset = useSiteMutation(api.eventTitles.reset);
  const [recurring, setRecurring] = useState(!!event.series);
  const [series, setSeries] = useState(event.series ?? "");
  const [name, setName] = useState(event.name);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const nextSeries = recurring ? series.trim() : "";
  const dirty = nextSeries !== (event.series ?? "") || name.trim() !== event.name;

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true); setMessage(""); setError(null);
    try { await action(); setMessage(success); }
    catch (err) { setError(err instanceof Error ? err : new Error("Could not save. Please try again.")); }
    finally { setBusy(false); }
  }

  return <section aria-label="Event titles" className="space-y-4">
    <div><h3 className="text-base font-semibold text-ink">Titles</h3><p className="mt-1 text-sm text-muted">Saving publishes the new titles. The page address stays the same.</p></div>
    {message && <div role="status"><SuccessDisplay message={message} onDismiss={() => setMessage("")} compact /></div>}
    {error && <div role="alert"><ErrorDisplay error={error} onDismiss={() => setError(null)} compact /></div>}
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      void run(() => save({ eventSlug: event.slug, series: nextSeries, name }), "Titles saved to the event.");
    }}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-(--color-border) p-4">
          <div><Label htmlFor="event-recurring" className="text-sm font-medium text-ink">Has its own title each time</Label><p className="mt-1 text-xs text-muted">On for a recurring meetup like AI Connect Jax, where each month&apos;s talk has a name. Off for one-offs, and for repeats without one, like Cowork and Coffee.</p></div>
          <Switch id="event-recurring" checked={recurring} onCheckedChange={setRecurring} />
        </div>
        <div className={`grid grid-cols-1 gap-4 ${recurring ? "sm:grid-cols-2" : ""}`}>
          {recurring && <div className="space-y-2"><Label htmlFor="event-series" className="block text-sm font-medium text-ink">Recurring event name <span className="text-(--color-danger)">*</span></Label><Input id="event-series" required maxLength={80} placeholder="e.g. AI Connect Jax" value={series} onChange={(e) => setSeries(e.target.value)} /></div>}
          <div className="space-y-2"><Label htmlFor="event-name" className="block text-sm font-medium text-ink">{recurring ? "This time's title" : "Event title"} <span className="text-(--color-danger)">*</span></Label><Input id="event-name" required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} /></div>
        </div>
        <p className="text-xs text-muted">Browser tab and search: <span className="text-ink">{eventTitle({ series: nextSeries || undefined, name: name.trim() || "…" })}</span></p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" size="sm" disabled={!dirty || !name.trim() || (recurring && !series.trim())}><Save className="w-4 h-4" />{busy ? "Saving…" : "Save Titles"}</Button>
          {saved && <Button type="button" variant="secondary" size="sm" onClick={() => void run(async () => {
            await reset({ eventSlug: event.slug });
            const coded = findEvent(event.slug);
            setRecurring(!!coded?.series); setSeries(coded?.series ?? ""); setName(coded?.name ?? event.name);
          }, "Titles reset to the defaults.")}>Reset to Default</Button>}
        </div>
      </fieldset>
    </form>
  </section>;
}

function EventPhotoEditor({ event, saved }: { event: HomeEvent; saved: Doc<"eventTitles"> | null | undefined }) {
  const photos = useQuery(api.eventPhotos.list, { eventSlug: event.slug });
  const mainPhoto = photos?.[0];
  const additionalPhotos = photos?.slice(1) ?? [];
  const save = useSiteMutation(api.eventPhotos.save);
  const remove = useSiteMutation(api.eventPhotos.remove);
  const move = useSiteMutation(api.eventPhotos.move);
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<Doc<"eventPhotos">["_id"]>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const [removing, setRemoving] = useState<Doc<"eventPhotos">["_id"]>();
  const editingMain = editing ? editing === mainPhoto?._id : !mainPhoto;
  const photoLabel = editingMain ? "Main Photo" : "Additional Photo";
  const reset = () => { setDraft(blank); setEditing(undefined); setEditorOpen(false); };
  const addPhoto = () => { reset(); setEditorOpen(true); setMessage(""); setError(null); };

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true); setMessage(""); setError(null);
    try { await action(); setMessage(success); }
    catch (err) { setError(err instanceof Error ? err : new Error("Could not save. Please try again.")); }
    finally { setBusy(false); }
  }

  const renderPhoto = (photo: Doc<"eventPhotos">, index: number) => (<div key={photo._id} className="flex flex-wrap items-center gap-4 rounded-xl border border-(--color-border) p-4">
          <div className="relative h-24 w-28 shrink-0 rounded-lg overflow-hidden bg-(--color-muted-accent)"><Image src={photo.url} alt={photo.alt} fill sizes="112px" className="object-contain p-1" /></div>
          <div className="min-w-0 flex-1"><p className="text-sm font-medium text-ink break-words">{photo.caption || photo.alt}</p><p className="mt-1 text-xs text-muted">{[photo.stock ? "Stock image" : "", photo.credit].filter(Boolean).join(" · ")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => { setEditing(photo._id); setEditorOpen(true); setDraft({ url: photo.url, alt: photo.alt, caption: photo.caption, credit: photo.credit, stock: photo.stock }); setMessage(""); setError(null); }} aria-label={index === 0 ? "Edit Main Photo" : `Edit additional photo ${index}`}><Edit2 className="w-4 h-4" />Edit</Button>
              {index > 0 && <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void run(async () => {
                for (let step = 0; step < index; step++) await move({ id: photo._id, direction: "up" });
              }, "Main photo updated.")}>Make Main Photo</Button>}
              {index > 0 && <Button type="button" variant="secondary" size="icon-sm" aria-label={`Move additional photo ${index} earlier`} disabled={busy || index === 1} onClick={() => void run(() => move({ id: photo._id, direction: "up" }), "Gallery order updated.")}><ArrowUp className="w-4 h-4" /></Button>}
              {index > 0 && <Button type="button" variant="secondary" size="icon-sm" aria-label={`Move additional photo ${index} later`} disabled={busy || index === (photos?.length ?? 0) - 1} onClick={() => void run(() => move({ id: photo._id, direction: "down" }), "Gallery order updated.")}><ArrowDown className="w-4 h-4" /></Button>}
              <DeleteButton label={`Remove photo ${index + 1}`} onClick={() => setRemoving(photo._id)} />
            </div>
          </div>
        </div>);

  return <DetailPanel label="Event details" back="All events">
    <DetailHeader
      title={event.name}
      note={<>
        {event.series && <span className="block text-xs font-semibold uppercase tracking-wide text-(--color-accent)">{event.series}</span>}
        <span className="flex items-start gap-1"><MapPin className="w-3 h-3 mt-1 shrink-0" aria-hidden="true" />{event.venue ?? "Location to be announced"}</span>
        <span className="block text-xs">{eventDate(event.start)}</span>
      </>}
    >
      {editorOpen ? <>
        <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={reset}>Cancel</Button>
        <Button type="submit" form="event-photo-form" variant="primary" size="sm" disabled={busy || !draft.url}><Save className="w-4 h-4" />{busy ? "Saving…" : "Save"}</Button>
      </> : <Button type="button" variant="primary" size="sm" disabled={busy || photos === undefined} onClick={addPhoto}><Plus className="w-4 h-4" />{mainPhoto ? "Add Gallery Photo" : "Add Main Photo"}</Button>}
      <OpenLink href={eventHref(event)} label="View event page" />
    </DetailHeader>
    <div className={DETAIL_BODY}>
      {/* Wait for saved titles, so the form starts from what's live. */}
      {saved === undefined ? <p role="status" className="text-sm text-muted">Loading titles…</p> : <EventTitleEditor event={event} saved={saved} />}
      {message && <div role="status"><SuccessDisplay message={message} onDismiss={() => setMessage("")} compact /></div>}
      {error && <div role="alert"><ErrorDisplay error={error} onDismiss={() => setError(null)} compact /></div>}
      {editorOpen && <form id="event-photo-form" onSubmit={(e) => {
        e.preventDefault();
        void run(async () => { await save({ ...draft, id: editing, eventSlug: event.slug }); reset(); }, "Photo saved to the event page.");
      }}>
        <fieldset disabled={busy} className="min-w-0 space-y-5">
          <div><h3 className="text-base font-semibold text-ink">{`${editing ? "Edit" : "New"} ${photoLabel}`}</h3><p className="mt-1 text-sm text-muted">{editingMain ? "The main photo appears in the event page header. Saving publishes it." : "Add photos before or after the event. Saving publishes them in its gallery."}</p></div>
          <div className="space-y-2">
            <Label className="block text-sm font-medium text-ink">{photoLabel}</Label>
            <ImageSlot src={draft.url} alt={draft.alt || "Selected photo preview"} empty="Select a photo from the media library" onPick={() => setDrawer(true)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2"><Label htmlFor="event-photo-alt" className="block text-sm font-medium text-ink">Image Description <span className="text-(--color-danger)">*</span></Label><Input id="event-photo-alt" required maxLength={500} placeholder="Describe the image for screen readers" value={draft.alt} onChange={(e) => setDraft({ ...draft, alt: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="event-photo-credit" className="block text-sm font-medium text-ink">Photographer / Source Credit</Label><Input id="event-photo-credit" maxLength={500} placeholder="e.g. Jane Smith / Unsplash" value={draft.credit} onChange={(e) => setDraft({ ...draft, credit: e.target.value })} /></div>
          </div>
          <div className="space-y-2"><Label htmlFor="event-photo-caption" className="block text-sm font-medium text-ink">Caption</Label><Textarea id="event-photo-caption" rows={3} maxLength={2000} placeholder="A little context for this photo" value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} /></div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-(--color-border) p-4"><div><Label htmlFor="event-photo-stock" className="text-sm font-medium text-ink">Stock Image</Label><p className="mt-1 text-xs text-muted">Show a stock-image label alongside the credit.</p></div><Switch id="event-photo-stock" checked={draft.stock} onCheckedChange={(stock) => setDraft({ ...draft, stock })} /></div>
        </fieldset>
      </form>}
      <section aria-label="Main Photo" className="border-t border-(--color-border) pt-6 space-y-4">
        <h3 className="text-base font-semibold text-ink">Main Photo</h3>
        <p className="text-sm text-muted">Shown in the event page header.</p>
        {photos === undefined ? <p role="status">Loading photos…</p> : mainPhoto ? renderPhoto(mainPhoto, 0) : <div className="py-8 text-center text-muted">
          <ImageIcon className="w-10 h-10 mx-auto mb-3 opacity-40" /><p>No main photo yet.</p>
          {!editorOpen && <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={addPhoto}>Add Main Photo</Button>}
        </div>}
      </section>
      <section aria-label="Photo Gallery (Additional Photos)" className="border-t border-(--color-border) pt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-semibold text-ink">Photo Gallery (Additional Photos)</h3><span className="text-xs text-muted">{photos ? `${additionalPhotos.length} ${additionalPhotos.length === 1 ? "photo" : "photos"}` : "Loading…"}</span></div>
        <p className="text-sm text-muted">The popup gallery shows up to 5 photos: the main photo plus 4 additional photos. Move photos earlier to choose which appear.</p>
        {photos !== undefined && !additionalPhotos.length && <p className="text-sm text-muted">No additional photos yet.</p>}
        {additionalPhotos.map((photo, index) => renderPhoto(photo, index + 1))}
        {mainPhoto && !editorOpen && <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={addPhoto}><Plus className="w-4 h-4" />Add Gallery Photo</Button>}
      </section>
    </div>
    <ConfirmDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(undefined)} title="Remove Event Photo?" description={removing === mainPhoto?._id && additionalPhotos.length ? "The next gallery photo will become the main photo. The original file stays in your media library." : "This removes the photo from this event. The original file stays in your media library."} confirmLabel="Remove Photo" onConfirm={async () => {
      if (!removing) return;
      await run(async () => { await remove({ id: removing }); if (editing === removing) reset(); setRemoving(undefined); }, "Photo removed from this event.");
    }} />
    <MediaDrawer isOpen={drawer} onClose={() => setDrawer(false)} onSelect={(url) => { setDraft({ ...draft, url }); setDrawer(false); }} title="Select Event Photo" description="Choose an image from your media library or upload a new one, including stock images." />
  </DetailPanel>;
}

export default function EventsTab() {
  // Media Manager links here with ?event=<slug> to open that event.
  const linked = findEvent(useSearchParams().get("event") ?? "");
  const linkedQuarter = linked && eventQuarter(linked.start);
  const pane = usePane(!!linked);
  const [currentQuarter] = useState(() => currentEventQuarter(new Date()));
  const [period, setPeriod] = useState<"current" | "other">(linked && linkedQuarter !== currentQuarter ? "other" : "current");
  const [otherQuarter, setOtherQuarter] = useState(linkedQuarter !== undefined && linkedQuarter !== currentQuarter ? linkedQuarter : currentQuarter - 1);
  const [slug, setSlug] = useState(linked?.slug);
  const selectedQuarter = period === "current" ? currentQuarter : otherQuarter;
  const titleRows = useQuery(api.eventTitles.list);
  const visibleEvents = applyTitles(eventsByDate, titleRows).filter((item) => eventQuarter(item.start) === selectedQuarter);
  const event = visibleEvents.find((item) => item.slug === slug) ?? visibleEvents[0];
  const changePeriod = (value: "current" | "other") => { setPeriod(value); setSlug(undefined); };
  return <TwoColumns pane={pane} className="lg:h-full">
    <ListPanel label="Event list">
      <ListHeader title="Events"><span className="text-xs text-muted">{visibleEvents.length} of {HOME_EVENTS.length} events</span></ListHeader>
      <p className="text-xs text-muted mb-3">Sorted by date, most recent first</p>
      <FilterTabs
        label="Event quarter"
        options={[{ id: "current", label: "Current quarter" }, { id: "other", label: "Other quarters" }]}
        value={period}
        onChange={changePeriod}
      />
      {period === "other" ? <div className="mb-3">
        <Label htmlFor="event-quarter" className="block mb-2 text-sm text-ink">Choose quarter</Label>
        <Select id="event-quarter" value={otherQuarter} onChange={(e) => { setOtherQuarter(Number(e.target.value)); setSlug(undefined); }}>
          {eventQuarterOptions(currentQuarter).filter((quarter) => quarter !== currentQuarter).map((quarter) => <option key={quarter} value={quarter}>{quarterLabel(quarter)}</option>)}
        </Select>
      </div> : <p className="text-xs text-muted mb-3">{quarterLabel(currentQuarter)}</p>}
      <div className={LIST}>
        {!visibleEvents.length && <EmptyList>No events in {quarterLabel(selectedQuarter)}.</EmptyList>}
        {visibleEvents.map((item) => <ListRow key={item.slug} selected={event?.slug === item.slug} onSelect={() => { setSlug(item.slug); pane.open(); }}>
          <Thumb icon={Calendar} />
          <span className="min-w-0 flex-1">
            {item.series && <span className="block text-[11px] font-semibold uppercase tracking-wide truncate text-(--color-accent) group-data-selected/row:text-current">{item.series}</span>}
            <span className="block font-medium truncate" title={item.name}>{item.name}</span>
            <span className={`${ROW_NOTE} block truncate`}>{eventDate(item.start)}</span>
          </span>
        </ListRow>)}
      </div>
    </ListPanel>
    {event
      ? <EventPhotoEditor key={event.slug} event={event} saved={titleRows === undefined ? undefined : titleRows.find((row) => row.eventSlug === event.slug) ?? null} />
      : <DetailPanel label="Event details" back="All events"><EmptyDetail icon={Calendar}>Choose another quarter to manage event photos.</EmptyDetail></DetailPanel>}
  </TwoColumns>;
}
