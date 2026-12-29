"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Plus,
  Upload,
  LayoutGrid,
  List,
  ChevronRight,
  ImageIcon,
  FileText,
  Home,
  Pencil,
} from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import type { Id, Doc } from "../../../../convex/_generated/dataModel";
import { ErrorDisplay } from "../components/ErrorDisplay";
import { SuccessDisplay } from "../components/SuccessDisplay";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DeleteButton,
  DetailPanel,
  FilterTabs,
  LIST,
  ListHeader,
  ListPanel,
  ListRow,
  ROW_NOTE,
  SearchBox,
  TwoColumns,
  usePane,
} from "../components/panels";
import { ConfirmDialog, Modal } from "@/components/ui/dialog";
import Image from "next/image";
import { MediaDrawer } from "../components/MediaDrawer";
import { useUploadThing } from "@/utils/uploadthing";
import { eventShelves, libraryEntry, uniquePictures, type EventPicture } from "./event-media";
import { eventDate } from "./event-quarters";

// Derived from the Convex schema (SSOT) instead of hand-rolled shapes.
type MediaFile = Doc<"media">;

// PDFs and Word files sit under the Documents shelf and draw as a file card.
const isDocument = (file: MediaFile) => file.assignedToType === "document";
const extensionOf = (filename: string) => (filename.split(".").pop() || "file").toUpperCase();

/** A card in the library: a library row, or an event's picture that has none yet. */
type LibraryItem = { key: string; url: string; alt: string; name: string; note: string; media?: MediaFile };

type GalleryItem = Doc<"homeGallery">;

/** A group in the library list that opens and closes. */
const Shelf = ({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) => (
  <details open={open} className="group/shelf">
    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-muted hover:text-ink focus-ring">
      <ChevronRight className="w-4 h-4 transition-transform group-open/shelf:rotate-90" aria-hidden="true" />
      {title}
    </summary>
    <div className="space-y-2 pl-2">{children}</div>
  </details>
);

const MediaTabEnhanced = () => {
  const router = useRouter();
  const organizedMedia = useQuery(api.media.getOrganized);
  const eventTitles = useQuery(api.eventTitles.list);
  const [adding, setAdding] = useState<string | null>(null);
  const deleteMediaMutation = useSiteMutation(api.media.deleteMedia);
  const updateMedia = useSiteMutation(api.media.update);
  const createMedia = useSiteMutation(api.media.create);
  const [documentBusy, setDocumentBusy] = useState(false);
  const { startUpload: startDocumentUpload } = useUploadThing("documentUploader");
  const { startUpload: startAudioUpload } = useUploadThing("audioUploader");

  // The Documents shelf takes PDFs and Word files straight into the library.
  const uploadDocument = async (file: File) => {
    setDocumentBusy(true);
    setError(null);
    try {
      const upload = file.type.startsWith("audio/") ? startAudioUpload : startDocumentUpload;
      const uploaded = (await upload([file]))?.[0];
      if (!uploaded) throw new Error("Upload failed");
      await createMedia({ url: uploaded.url, filename: uploaded.name, size: uploaded.size, mimeType: uploaded.type || file.type, assignedToType: "document", assignedToTitle: "Document" });
      setSuccess(`${uploaded.name} added to Documents`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to upload document"));
    } finally {
      setDocumentBusy(false);
    }
  };

  // Home Gallery
  const galleryItems = useQuery(api.homeGallery.getAll) as
    | GalleryItem[]
    | undefined;
  const setGalleryPosition = useSiteMutation(api.homeGallery.setPosition);
  const removeGalleryPosition = useSiteMutation(api.homeGallery.removePosition);
  const updateGalleryMetadata = useSiteMutation(api.homeGallery.updateMetadata);

  // Phones start on the images; the button above them goes to the library list.
  const pane = usePane(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedView, setSelectedView] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [error, setError] = useState<Error | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Gallery management state
  const [selectedGallerySlot, setSelectedGallerySlot] = useState<number | null>(
    null
  );
  const [isMediaDrawerOpen, setIsMediaDrawerOpen] = useState(false);
  const [editingGallerySlot, setEditingGallerySlot] = useState<number | null>(
    null
  );
  const [galleryAltText, setGalleryAltText] = useState("");
  const [galleryDescription, setGalleryDescription] = useState("");

  // Image metadata editing state
  const [editingImageId, setEditingImageId] = useState<Id<"media"> | null>(
    null
  );
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [editImageAlt, setEditImageAlt] = useState("");
  const [editImageFilename, setEditImageFilename] = useState("");

  const handleDeleteImage = async (mediaId: Id<"media">) => {
    try {
      await deleteMediaMutation({ id: mediaId });
      setSuccess("Image deleted successfully");
      setDeleteConfirm(null);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to delete image")
      );
    }
  };

  const handleEditImage = (image: MediaFile) => {
    setEditingImageId(image._id);
    setEditImageAlt(image.altText || "");
    setEditImageFilename(image.filename);
    setIsEditDrawerOpen(true);
  };

  const handleSaveImageMetadata = async () => {
    if (!editingImageId) return;
    try {
      await updateMedia({
        id: editingImageId,
        altText: editImageAlt,
        filename: editImageFilename,
      });
      setSuccess("Image metadata updated");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to update image")
      );
    }
    setIsEditDrawerOpen(false);
    setEditingImageId(null);
  };

  // Gallery handlers
  const handleGallerySlotClick = (position: number) => {
    setSelectedGallerySlot(position);
    setIsMediaDrawerOpen(true);
  };

  const handleGalleryImageSelect = async (imageUrl: string) => {
    if (selectedGallerySlot === null) {
      setIsMediaDrawerOpen(false);
      return;
    }
    try {
      await setGalleryPosition({
        position: selectedGallerySlot,
        url: imageUrl,
        alt: `Gallery image ${selectedGallerySlot}`,
        description: undefined,
      });
      setSuccess(
        `Image added to slot ${selectedGallerySlot === 1 ? "Featured" : selectedGallerySlot}`
      );
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to set gallery image")
      );
    }
    setSelectedGallerySlot(null);
    setIsMediaDrawerOpen(false);
  };

  const handleRemoveGalleryImage = async (position: number) => {
    try {
      await removeGalleryPosition({ position });
      setSuccess("Image removed from gallery");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to remove gallery image")
      );
    }
  };

  const handleEditGalleryMetadata = (position: number) => {
    const item = galleryItems?.find((i) => i.position === position);
    if (item) {
      setEditingGallerySlot(position);
      setGalleryAltText(item.alt);
      setGalleryDescription(item.description || "");
    }
  };

  const handleSaveGalleryMetadata = async () => {
    if (editingGallerySlot === null) return;
    try {
      await updateGalleryMetadata({
        position: editingGallerySlot,
        alt: galleryAltText,
        description: galleryDescription || undefined,
      });
      setSuccess("Gallery metadata updated");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to update metadata")
      );
    }
    setEditingGallerySlot(null);
  };

  const getGalleryItemByPosition = (
    position: number
  ): GalleryItem | undefined => {
    return galleryItems?.find((item) => item.position === position);
  };

  if (!organizedMedia) {
    return <Spinner label="Loading media..." />;
  }

  const library: MediaFile[] = [
    ...organizedMedia.pages.flatMap((p) => p.images),
    ...organizedMedia.blogPosts.flatMap((p) => p.images),
    ...organizedMedia.unassigned,
  ];
  // Undefined until the Convex update with event photos is deployed: no Events
  // shelf then, rather than one that's missing pictures.
  const eventPhotos = organizedMedia.eventPhotos as typeof organizedMedia.eventPhotos | undefined;
  const events = eventPhotos ? eventShelves(eventPhotos, library, eventTitles) : [];
  const eventPictures = uniquePictures(events);
  const eventsUsing = (url: string) => events.filter((event) => event.pictures.some((picture) => picture.url === url));
  const unassigned = organizedMedia.unassigned.filter((media) => !eventPictures.some((picture) => picture.url === media.url));

  const noteFor = (url: string, assignedTo?: string) => {
    const [first, ...more] = eventsUsing(url);
    const event = first && `${first.title}${more.length ? ` + ${more.length} more` : ""}`;
    return [assignedTo, event].filter(Boolean).join(" · ") || "Unassigned";
  };
  const fromMedia = (media: MediaFile): LibraryItem => ({
    key: media._id, url: media.url, alt: media.altText || "", name: media.filename, note: noteFor(media.url, media.assignedToTitle), media,
  });
  const fromPicture = (picture: EventPicture<MediaFile>): LibraryItem => picture.media
    ? { ...fromMedia(picture.media), key: picture.key }
    : { key: picture.key, url: picture.url, alt: picture.alt, name: libraryEntry(picture).filename, note: noteFor(picture.url) };
  const newestFirst = (files: MediaFile[]) => [...files].sort((a, b) => b.uploadedAt - a.uploadedAt).map(fromMedia);
  const notInLibrary = eventPictures.filter((picture) => !picture.media);

  const selectedEvent = events.find((event) => selectedView === `event-${event.slug}`);
  const getCurrentImages = (): LibraryItem[] => {
    if (selectedView === "all") return [...newestFirst(library), ...notInLibrary.map(fromPicture)];
    if (selectedView === "unassigned") return newestFirst(unassigned);
    if (selectedView === "documents") return newestFirst(organizedMedia.documents);
    if (selectedView === "events") return eventPictures.map(fromPicture);
    if (selectedEvent) return selectedEvent.pictures.map(fromPicture);
    const page = organizedMedia.pages.find((p) => selectedView === `page-${p.id}`);
    const post = organizedMedia.blogPosts.find((p) => selectedView === `post-${p.id}`);
    return newestFirst(page?.images ?? post?.images ?? []);
  };

  const query = searchQuery.toLowerCase();
  const filteredImages = getCurrentImages().filter((item) =>
    [item.name, item.alt, item.note].some((text) => text.toLowerCase().includes(query))
  );

  const addToLibrary = async (item: LibraryItem) => {
    setAdding(item.url);
    setError(null);
    try {
      await createMedia(libraryEntry(item));
      setSuccess(`${item.name} added to the library`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to add the picture to the library"));
    } finally {
      setAdding(null);
    }
  };

  // The buttons on a card, the same in the grid and the list.
  const itemActions = (item: LibraryItem, className?: string) => {
    const { media } = item;
    return media ? (
      <>
        <Button variant="secondary" size="sm" className={className} aria-label={`Edit ${item.name}`} onClick={() => handleEditImage(media)}>
          Edit
        </Button>
        <DeleteButton label={`Delete ${item.name}`} onClick={() => setDeleteConfirm(media._id)} />
      </>
    ) : (
      <Button variant="secondary" size="sm" className={className} disabled={adding !== null} aria-label={`Add ${item.name} to the library`} onClick={() => void addToLibrary(item)}>
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        {adding === item.url ? "Adding..." : "Add to Library"}
      </Button>
    );
  };

  const deleting = library.find((media) => media._id === deleteConfirm);
  const deletingEvents = deleting ? eventsUsing(deleting.url).length : 0;

  const shelfRow = (id: string, label: string, count: number | string, icon?: ReactNode, detail?: string) => (
    <ListRow
      key={id}
      selected={selectedView === id}
      onSelect={() => {
        setSelectedView(id);
        pane.open();
      }}
    >
      {icon}
      <span className="flex-1 min-w-0">
        <span className="block truncate" title={label}>{label}</span>
        {detail && <span className={`${ROW_NOTE} block truncate`}>{detail}</span>}
      </span>
      <span className={ROW_NOTE}>{count}</span>
    </ListRow>
  );

  const totalImages = library.length + notInLibrary.length;

  return (
    <div className="flex flex-col gap-4 lg:h-full">
      {/* Status Messages */}
      {error && <ErrorDisplay error={error} onDismiss={() => setError(null)} />}
      {success && (
        <SuccessDisplay message={success} onDismiss={() => setSuccess(null)} />
      )}

      {/* Header Actions */}
      <div className="flex flex-wrap items-center gap-3 lg:gap-4">
        <div className="flex items-center gap-2 text-ink font-medium">
          <ImageIcon className="w-5 h-5 text-(--color-accent)" aria-hidden="true" />
          <span>{totalImages} images</span>
        </div>
        <FilterTabs
          label="Show images as"
          className="mb-0"
          options={[
            { id: "grid", label: "Grid", icon: LayoutGrid },
            { id: "list", label: "List", icon: List },
          ]}
          value={viewMode}
          onChange={setViewMode}
        />
        <SearchBox
          label="Search images"
          className="mb-0 flex-1 basis-60"
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value);
            pane.open();
          }}
        />

        <div className="max-sm:w-full">
          {selectedView === "documents" ? (
            <>
              <input
                type="file"
                id="document-upload"
                className="sr-only"
                accept=".pdf,.docx,.mp3,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,audio/mpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadDocument(file);
                  e.target.value = "";
                }}
              />
              <Button variant="primary" className="w-full sm:w-auto" disabled={documentBusy} onClick={() => document.getElementById("document-upload")?.click()}>
                <Upload className="w-4 h-4" aria-hidden="true" />
                {documentBusy ? "Uploading..." : "Upload Document"}
              </Button>
            </>
          ) : selectedEvent || selectedView === "events" ? (
            // Event photos need a description, so they're added on the event.
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              onClick={() => router.push(`/admin?tab=events${selectedEvent ? `&event=${selectedEvent.slug}` : ""}`)}
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              {selectedEvent ? "Edit Event Photos" : "Open Events"}
            </Button>
          ) : (
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            onClick={() => {
              setSelectedGallerySlot(null);
              setIsMediaDrawerOpen(true);
            }}
          >
            <Upload className="w-4 h-4" />
            Upload Images
          </Button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <TwoColumns pane={pane} className="flex-1 lg:min-h-0 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <ListPanel label="Library">
          <ListHeader title="Library" />
          <div className={LIST}>
            {shelfRow("all", "All Images", totalImages)}
            {shelfRow("unassigned", "Unassigned", unassigned.length)}
            {shelfRow("documents", "Documents", organizedMedia.documents.length)}
            {organizedMedia.pages.length > 0 && (
              <Shelf title="Pages">
                {organizedMedia.pages.map((page) => shelfRow(`page-${page.id}`, page.title, page.images.length))}
              </Shelf>
            )}
            {organizedMedia.blogPosts.length > 0 && (
              <Shelf title="Blog Posts">
                {organizedMedia.blogPosts.map((post) => shelfRow(`post-${post.id}`, post.title, post.images.length))}
              </Shelf>
            )}
            {events.length > 0 && (
              <Shelf title="Events" open>
                {shelfRow("events", "All Event Photos", eventPictures.length)}
                {events.map((event) => shelfRow(`event-${event.slug}`, event.title, event.pictures.length, undefined, eventDate(event.start)))}
              </Shelf>
            )}
            <Shelf title="Galleries" open>
              {shelfRow(
                "home-gallery",
                "Home Page Gallery",
                `${galleryItems?.length || 0}/6`,
                <Home className="w-4 h-4 shrink-0" aria-hidden="true" />,
              )}
            </Shelf>
          </div>
        </ListPanel>

        {/* Main panel: the home gallery's six slots, or the selected library view. */}
        <DetailPanel label="Images" back="Library" className="lg:col-span-1 bg-transparent border-0 rounded-none lg:overflow-auto">
          {selectedView === "home-gallery" ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((position) => {
                const item = getGalleryItemByPosition(position);
                return (
                  <div key={position}>
                    <p className="text-xs text-muted mb-2">
                      {position === 1 ? "Featured Image" : `Slot ${position}`}
                    </p>
                    <button
                      onClick={() => handleGallerySlotClick(position)}
                      className={`relative w-full aspect-square rounded-xl overflow-hidden transition focus-ring ${
                        item
                          ? "bg-(--color-muted-accent)"
                          : "bg-(--color-muted-accent) border-2 border-dashed border-(--color-border) hover:border-(--color-accent)"
                      }`}
                    >
                      {item ? (
                        <>
                          <Image
                            src={item.url}
                            alt={item.alt}
                            fill
                            className="object-cover"
                            sizes="(max-width: 1024px) 50vw, 300px"
                          />
                          <span className="absolute bottom-2 left-2 rounded-lg border border-(--color-border) bg-(--color-panel) px-2 py-1 text-xs font-medium text-ink">
                            Replace
                          </span>
                        </>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-muted">
                          <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                          <span className="text-xs">Add image</span>
                        </div>
                      )}
                    </button>
                    {item && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-muted line-clamp-2" title={item.alt}>
                          {item.alt || "No alt text"}
                        </p>
                        <div className="flex items-center">
                          <Button
                            variant="secondary"
                            size="sm"
                          onClick={() => handleEditGalleryMetadata(position)}
                          aria-label={`Edit details for ${position === 1 ? "the featured image" : `slot ${position}`}`}
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          Edit details
                        </Button>
                          <DeleteButton
                            label={`Remove ${position === 1 ? "the featured image" : `the image in slot ${position}`}`}
                            onClick={() => handleRemoveGalleryImage(position)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : filteredImages.length === 0 ? (
            <div className="h-full min-h-48 flex flex-col items-center justify-center text-muted">
              <ImageIcon className="w-8 h-8 mb-2" aria-hidden="true" />
              <p className="text-sm">
                {searchQuery ? `No images match "${searchQuery}".` : "No images here yet."}
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <ul className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" aria-label="Images">
              {filteredImages.map((item) => (
                <li key={item.key} className="bg-(--color-panel) border border-(--color-border) rounded-xl overflow-hidden">
                  <div className="relative aspect-square bg-(--color-muted-accent)">
                    {item.media && isDocument(item.media) ? (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted hover:text-ink" aria-label={`Open ${item.name}`}>
                        <FileText className="w-12 h-12" aria-hidden="true" />
                        <span className="text-xs font-semibold tracking-wider">{extensionOf(item.name)}</span>
                      </a>
                    ) : (
                      <Image src={item.url} alt={item.alt} fill className="object-cover" sizes="240px" />
                    )}
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="text-sm font-medium text-ink truncate" title={item.name}>{item.name}</p>
                    <p className="text-xs text-muted truncate" title={item.note}>{item.note}</p>
                    <div className="flex gap-2 pt-1">{itemActions(item, "flex-1")}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-(--color-border) bg-(--color-panel) border border-(--color-border) rounded-xl" aria-label="Images">
              {filteredImages.map((item) => (
                <li key={item.key} className="flex flex-wrap items-center gap-3 p-3">
                  <div className="relative size-12 shrink-0 rounded-lg overflow-hidden bg-(--color-muted-accent)">
                    {item.media && isDocument(item.media) ? (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="absolute inset-0 flex items-center justify-center text-muted hover:text-ink" aria-label={`Open ${item.name}`}>
                        <FileText className="w-6 h-6" aria-hidden="true" />
                      </a>
                    ) : (
                      <Image src={item.url} alt={item.alt} fill className="object-cover" sizes="48px" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="text-sm font-medium text-ink truncate" title={item.name}>{item.name}</p>
                    <p className="text-xs text-muted truncate" title={item.note}>
                      {item.note}
                      {item.media?.size ? ` · ${Math.round(item.media.size / 1024)} KB` : ""}
                    </p>
                  </div>
                  {itemActions(item)}
                </li>
              ))}
            </ul>
          )}
        </DetailPanel>
      </TwoColumns>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleteConfirm(null)}
          title="Delete Image?"
          description={deletingEvents
            ? `This removes the image from the media library. It stays on ${deletingEvents === 1 ? "its event page" : `the ${deletingEvents} event pages that use it`}; remove it there from the Events tab.`
            : undefined}
          onConfirm={() => handleDeleteImage(deleteConfirm as Id<"media">)}
        />
      )}

      {/* Edit Gallery Slot Metadata Modal */}
      <Modal
        open={editingGallerySlot !== null}
        onOpenChange={(open) => !open && setEditingGallerySlot(null)}
        title={editingGallerySlot === 1 ? "Featured Image Details" : `Slot ${editingGallerySlot} Details`}
        className="max-w-sm"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="gallery-alt" className="block mb-2 text-sm font-medium text-ink">
              Alt Text
            </label>
            <Input
              id="gallery-alt"
              type="text"
              value={galleryAltText}
              onChange={(e) => setGalleryAltText(e.target.value)}
              placeholder="Describe the image for screen readers..."
            />
          </div>
          <div>
            <label htmlFor="gallery-description" className="block mb-2 text-sm font-medium text-ink">
              Caption
            </label>
            <Textarea
              id="gallery-description"
              value={galleryDescription}
              onChange={(e) => setGalleryDescription(e.target.value)}
              rows={3}
              placeholder="Shown under the photo in the gallery..."
            />
          </div>
        </div>
        <div className="flex gap-2 mt-6">
          <Button onClick={handleSaveGalleryMetadata} variant="primary" className="flex-1" disabled={!galleryAltText.trim()}>
            Save
          </Button>
          <Button onClick={() => setEditingGallerySlot(null)} variant="secondary" className="flex-1">
            Cancel
          </Button>
        </div>
      </Modal>

      {/* Edit Image Metadata Modal */}
      <Modal
        open={isEditDrawerOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsEditDrawerOpen(false);
            setEditingImageId(null);
          }
        }}
        title="Edit Image Metadata"
        className="max-w-sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block mb-2 text-sm font-medium text-ink">
              Alt Text
            </label>
            <Input
              type="text"
              value={editImageAlt}
              onChange={(e) => setEditImageAlt(e.target.value)}
              placeholder="Describe the image..."
            />
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-ink">
              Filename
            </label>
            <Input
              type="text"
              value={editImageFilename}
              onChange={(e) => setEditImageFilename(e.target.value)}
              placeholder="Image filename..."
            />
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <Button
            onClick={handleSaveImageMetadata}
            variant="primary"
            className="flex-1"
          >
            Save
          </Button>
          <Button
            onClick={() => {
              setIsEditDrawerOpen(false);
              setEditingImageId(null);
            }}
            variant="secondary"
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </Modal>

      {/* Media Drawer for Gallery Image Selection */}
      <MediaDrawer
        isOpen={isMediaDrawerOpen}
        onClose={() => {
          setIsMediaDrawerOpen(false);
          setSelectedGallerySlot(null);
        }}
        onSelect={handleGalleryImageSelect}
        title={
          selectedGallerySlot === null
            ? "Upload to Media Library"
            : `Select Image for ${selectedGallerySlot === 1 ? "Featured Slot" : `Slot ${selectedGallerySlot}`}`
        }
        description="Choose an image from your media library or upload a new one"
      />
    </div>
  );
};

export default MediaTabEnhanced;
