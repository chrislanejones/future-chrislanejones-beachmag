"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Images, Trash2, Upload } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { Button } from "@/components/ui/button";
import { canResize, pictureFraming, postPicture } from "@/lib/post-picture";
import { useUploadThing } from "@/utils/uploadthing";
import { ErrorDisplay } from "./ErrorDisplay";
import { MediaDrawer } from "./MediaDrawer";

const MAX_MB = 8; // mediaUploader's limit in api/uploadthing/core.ts

// next/image won't serve an SVG from UploadThing, and link previews don't show them.
const SVG = "image/svg+xml";
const NO_SVG = "SVG images don't work here. Use a JPG, PNG or WebP.";

/**
 * A blog post's featured image. An upload goes to UploadThing and into the media
 * library; the form's Save puts its URL on the post. Give it a `key` per post, so
 * an upload that finishes after you switch posts can't land on the wrong one.
 */
export function FeaturedImageField({ post, isEditing, onChange, onBusyChange }: {
  post: { slug: string; content: string; coverImage: string };
  isEditing: boolean;
  onChange: (url: string) => void;
  /** True while a file uploads, so the form can hold Save and Cancel. */
  onBusyChange?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);
  const createMedia = useSiteMutation(api.media.create);
  const { startUpload } = useUploadThing("mediaUploader", {
    onUploadError: (err: Error) => setError(new Error(`The image didn't upload. ${err.message}`)),
  });

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);

  const change = (url: string) => {
    setError(null);
    onChange(url);
  };

  const upload = async (file: File) => {
    setError(null);
    if (file.type === SVG) {
      setError(new Error(NO_SVG));
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(new Error(`That image is over ${MAX_MB} MB. Save a smaller copy and try again.`));
      return;
    }
    setBusy(true);
    try {
      const uploaded = (await startUpload([file]))?.[0];
      if (!uploaded) return; // onUploadError has said why
      await createMedia({ url: uploaded.url, filename: uploaded.name, size: uploaded.size, mimeType: uploaded.type || file.type });
      if (mounted.current) change(uploaded.url);
    } catch (err) {
      console.error("Featured image upload failed:", err);
      setError(new Error("The image wasn't saved to your library. Please upload it again."));
    } finally {
      setBusy(false);
    }
  };

  const picked = Boolean(post.coverImage);
  const src = postPicture(post);
  const framing = src ? pictureFraming(src) : null;

  return (
    <div role="group" aria-labelledby="featured-image-label">
      <p id="featured-image-label" className="mb-2 text-sm font-medium text-ink">Featured image</p>
      <p className="text-xs text-muted mb-2">Shows beside the post on /blog, at the top of its page, and when the link is shared. About 1600 × 840 fits best, up to {MAX_MB} MB.</p>
      {src && framing ? (
        <div className="flex flex-wrap items-end gap-4 rounded-xl bg-(--color-muted-accent) p-3">
          <figure>
            <div className="relative h-32 max-w-full overflow-hidden rounded-md" style={{ aspectRatio: framing.ratio }}>
              <Image src={src} alt="" fill sizes="400px" unoptimized={!canResize(src)} className="object-cover" />
            </div>
            <figcaption className="mt-1 text-xs text-muted">Post page</figcaption>
          </figure>
          <figure>
            <div className="relative size-32 overflow-hidden rounded-md">
              <Image src={src} alt="" fill sizes="400px" unoptimized={!canResize(src)} className="object-cover"
                style={{ objectPosition: framing.focus, transform: `scale(${framing.zoom ?? 1})`, transformOrigin: framing.focus }} />
            </div>
            <figcaption className="mt-1 text-xs text-muted">Blog list</figcaption>
          </figure>
        </div>
      ) : null}
      {!picked && (
        <p className="mt-2 text-sm text-muted">
          {src ? "None picked, so the site uses the picture above." : "No image yet, so the site shows the boat."}
        </p>
      )}
      {isEditing && (
        <div className="flex flex-wrap gap-2 mt-2">
          <input
            ref={input}
            type="file"
            className="hidden"
            accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
            aria-label="Featured image file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = ""; // so the same file can be picked again after a failure
            }}
          />
          <Button variant="primary" size="sm" disabled={busy} onClick={() => input.current?.click()}>
            <Upload className="w-4 h-4" aria-hidden="true" />
            {busy ? "Uploading..." : picked ? "Replace image" : "Upload image"}
          </Button>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => setLibraryOpen(true)}>
            <Images className="w-4 h-4" aria-hidden="true" />
            Choose from library
          </Button>
          {picked && (
            <Button variant="destructive" size="sm" disabled={busy} onClick={() => change("")}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
      )}
      {error && <div role="alert" className="mt-2"><ErrorDisplay error={error} onDismiss={() => setError(null)} compact /></div>}
      <MediaDrawer
        isOpen={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={(url, mimeType) => {
          if (mimeType === SVG) setError(new Error(NO_SVG));
          else change(url);
          setLibraryOpen(false);
        }}
        title="Choose a featured image"
        description="Pick an image from your library, or upload a new one"
      />
    </div>
  );
}
