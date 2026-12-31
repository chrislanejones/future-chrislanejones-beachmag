"use client";
import React, { useState, useRef } from "react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import { Doc } from "../../../../convex/_generated/dataModel";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import {
  Check,
  Upload,
  Loader2,
  Info,
  FileText,
  Type,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ErrorDisplay } from "./ErrorDisplay";
import { SearchBox } from "./panels";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUploadThing } from "@/utils/uploadthing";

// Derived from the Convex schema (SSOT) instead of a hand-rolled shape.
type MediaItem = Doc<"media">;

interface MediaDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (imageUrl: string, mimeType?: string) => void;
  title?: string;
  description?: string;
}

export const MediaDrawer: React.FC<MediaDrawerProps> = ({
  isOpen,
  onClose,
  onSelect,
  title = "Select Image",
  description = "Choose an image from your media library",
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<Error | null>(null);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allMedia = useQuery(api.media.getAll) ?? [];
  const createMedia = useSiteMutation(api.media.create);
  const updateMedia = useSiteMutation(api.media.update);
  const deleteMedia = useSiteMutation(api.media.deleteMedia);

  // Auto-select during render instead of in an effect: setting the selection
  // makes the condition false on the very next pass, so this converges without
  // the extra render (and the flash of nothing selected) an effect would cost.
  if (isOpen && allMedia.length > 0 && !selectedItem) {
    setSelectedItem(allMedia[0]);
  }

  const { startUpload } = useUploadThing("mediaUploader", {
    onClientUploadComplete: async (res) => {
      try {
        if (res && res[0]) {
          const file = {
            url: res[0].url,
            filename: res[0].name || "Uploaded image",
            size: res[0].size,
            mimeType: res[0].type,
          };
          const _id = await createMedia(file);
          // Select the new picture, so Use This Image is the next step.
          const now = Date.now();
          setSelectedItem({ ...file, _id, _creationTime: now, uploadedAt: now, updatedAt: now });
          setSearchQuery("");
        }
      } catch (err) {
        console.error("Failed to save uploaded media:", err);
        setUploadError(new Error("The picture uploaded, but it wasn't saved to your library. Please upload it again."));
      } finally {
        setIsUploading(false);
      }
    },
    onUploadError: (err: Error) => {
      console.error("Upload error:", err);
      setUploadError(new Error(`The picture didn't upload. ${err.message}`));
      setIsUploading(false);
    },
  });

  const filteredMedia = allMedia.filter((media: MediaItem) => {
    // The drawer picks images; documents live under the Media Manager's Documents shelf.
    if (media.assignedToType === "document") return false;
    const query = searchQuery.toLowerCase();
    return (
      media.filename.toLowerCase().includes(query) ||
      media.altText?.toLowerCase().includes(query)
    );
  });

  const handleUpdateMetadata = async (
    field: "filename" | "altText",
    value: string
  ) => {
    if (!selectedItem) return;
    setSelectedItem({ ...selectedItem, [field]: value });
    try {
      await updateMedia({ id: selectedItem._id, [field]: value });
    } catch (err) {
      console.error(err);
    }
  };

  const formatSize = (bytes?: number) =>
    bytes ? `${(bytes / 1024).toFixed(1)} KB` : "0 KB";
  const getFormat = (mime?: string) =>
    mime ? mime.split("/")[1].toUpperCase() : "IMG";

  return (
    <Drawer open={isOpen} onOpenChange={onClose}>
      <DrawerContent className="h-[90vh] flex flex-col border-t border-(--color-border) bg-(--color-panel)">
        <DrawerHeader className="px-4 py-4 lg:px-6 lg:py-5 border-b border-(--color-border)">
          <DrawerTitle className="text-xl font-bold tracking-tight">
            {title}
          </DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          {/* SIDEBAR: 1/4 Width */}
          <aside className="max-lg:contents lg:w-1/4 flex flex-col border-r border-(--color-border) px-6 py-6 overflow-y-auto shrink-0">
            <div className="space-y-6 lg:flex-1 max-lg:p-4 max-lg:border-b max-lg:border-(--color-border)">
              <div className="flex flex-col gap-3">
                <SearchBox label="Search library" className="mb-0" value={searchQuery} onChange={setSearchQuery} />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="primary"
                  className="w-full gap-2"
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  Upload Photo
                </Button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files?.length) {
                      setIsUploading(true);
                      setUploadError(null);
                      startUpload(Array.from(files));
                    }
                    // So picking the same file again after a failure still counts.
                    e.target.value = "";
                  }}
                  className="hidden"
                  accept="image/*"
                />
                {uploadError && <div role="alert"><ErrorDisplay error={uploadError} onDismiss={() => setUploadError(null)} compact /></div>}
              </div>

              {selectedItem && (
                <div className="space-y-6 max-lg:hidden">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="s-title"
                        className="flex items-center gap-2 text-xs font-semibold uppercase text-muted"
                      >
                        <FileText className="w-3 h-3" /> Title
                      </Label>
                      <Input
                        id="s-title"
                        value={selectedItem.filename}
                        onChange={(e) =>
                          handleUpdateMetadata("filename", e.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="s-alt"
                        className="flex items-center gap-2 text-xs font-semibold uppercase text-muted"
                      >
                        <Type className="w-3 h-3" /> Alt Tag
                      </Label>
                      <Input
                        id="s-alt"
                        placeholder="Describe image..."
                        value={selectedItem.altText || ""}
                        onChange={(e) =>
                          handleUpdateMetadata("altText", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-(--color-muted-accent) rounded-xl space-y-2 border border-(--color-border)">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted flex items-center gap-2">
                      <Info className="w-3 h-3" /> Meta Information
                    </h4>
                    <div className="grid grid-cols-2 gap-y-1 text-xs">
                      <span className="text-muted">Format:</span>
                      <span className="text-ink text-right font-medium">
                        {getFormat(selectedItem.mimeType)}
                      </span>
                      <span className="text-muted">File Size:</span>
                      <span className="text-ink text-right font-medium">
                        {formatSize(selectedItem.size)}
                      </span>
                      <span className="text-muted">Uploaded:</span>
                      <span className="text-ink text-right font-medium">
                        {new Date(selectedItem.uploadedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {selectedItem && (
              <div className="border-t border-(--color-border) space-y-2 max-lg:order-last max-lg:p-4 lg:pt-6 lg:mt-6 lg:space-y-3 lg:px-1 lg:pb-1">
                <Button
                  onClick={() => onSelect(selectedItem.url, selectedItem.mimeType)}
                  variant="neutral"
                  className="w-full shadow-glow"
                >
                  Use This Image
                </Button>
                <Button
                  onClick={() => setConfirmDelete(true)}
                  variant="danger"
                  className="w-full"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Permanently
                </Button>
                <ConfirmDialog
                  open={confirmDelete}
                  onOpenChange={setConfirmDelete}
                  title="Delete permanently?"
                  description="This removes the image from the media library. This action cannot be undone."
                  onConfirm={async () => {
                    try {
                      await deleteMedia({ id: selectedItem._id });
                      setConfirmDelete(false);
                      setSelectedItem(null);
                    } catch (err) {
                      console.error("Failed to delete media:", err);
                    }
                  }}
                />
              </div>
            )}
          </aside>

          {/* PHOTO GRID: 3/4 Width */}
          <div className="flex-1 overflow-y-auto p-4 lg:py-6 lg:px-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 lg:gap-6">
              {filteredMedia.map((media: MediaItem) => (
                <button
                  key={media._id}
                  onClick={() => setSelectedItem(media)}
                  onDoubleClick={() => onSelect(media.url, media.mimeType)}
                  className={`group relative aspect-square rounded-xl transition-all duration-200 bg-(--color-muted-accent) ${
                    selectedItem?._id === media._id
                      ? "ring-4 ring-inset ring-(--color-accent)"
                      : "hover:ring-2 hover:ring-inset hover:ring-(--color-accent)/40"
                  }`}
                >
                  <Image
                    src={media.url}
                    alt={media.altText || media.filename}
                    fill
                    className="object-contain rounded-xl p-2"
                    sizes="200px"
                  />
                  {selectedItem?._id === media._id && (
                    <div className="absolute inset-0 flex items-center justify-center bg-(--color-accent)/10 rounded-xl">
                      <div className="p-2 bg-(--color-accent) rounded-full shadow-xl">
                        <Check className="w-5 h-5 text-(--color-on-accent)" />
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
