"use client";

import { renderPostHtml } from "@/lib/blog-content";
import React, { useState } from "react";
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  X,
  Tag,
  Image as ImageIcon,
  Calendar as CalendarIcon,
} from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import type { Id, Doc } from "../../../../convex/_generated/dataModel";
import { HtmlEditorEnhanced } from "../components/HtmlEditorEnhanced";
import { MediaDrawer } from "../components/MediaDrawer";
import { useUploadThing } from "@/utils/uploadthing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DETAIL_BODY,
  DetailHeader,
  DetailPanel,
  EditActions,
  EmptyDetail,
  EmptyList,
  LIST,
  ListHeader,
  ListPanel,
  ListRow,
  Pager,
  ROW_NOTE,
  SearchBox,
  TwoColumns,
  usePane,
} from "../components/panels";
import { usePager } from "../components/paging";
import { ConfirmDialog } from "@/components/ui/dialog";

import { ErrorDisplay } from "../components/ErrorDisplay";
import { SuccessDisplay } from "../components/SuccessDisplay";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import Image from "next/image";

const PAGE_SIZE = 10;

// Derived from the Convex schema (SSOT) instead of a hand-rolled shape.
type BlogPost = Doc<"blogPosts">;

// Only ever called from event handlers (New Post); kept outside the
// component so react-hooks/purity doesn't read it as a render-time clock.
const nowMs = () => Date.now();

const BlogPostsTabEnhanced = () => {
  const posts = useQuery(api.blogPosts.getAllPostsAdmin) ?? [];
  const createPost = useSiteMutation(api.blogPosts.createPost);
  const updatePost = useSiteMutation(api.blogPosts.updatePost);
  const deletePost = useSiteMutation(api.blogPosts.deletePost);

  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const pane = usePane();
  const [searchQuery, setSearchQuery] = useState("");
  const [saveStatus, setSaveStatus] = useState<"success" | "error" | null>(
    null
  );
  const [isMediaDrawerOpen, setIsMediaDrawerOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState(() => ({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    coverImage: "",
    audioUrl: "",
    tags: [] as string[],
    published: false,
    createdAt: Date.now(),
  }));
  const createMedia = useSiteMutation(api.media.create);
  const [audioBusy, setAudioBusy] = useState(false);
  const { startUpload: startAudioUpload } = useUploadThing("audioUploader");

  // One MP3 per post: it goes to UploadThing and gets a card under Media
  // Manager → Documents; Save All writes the URL on the post.
  const uploadAudio = async (file: File) => {
    setAudioBusy(true);
    try {
      const uploaded = (await startAudioUpload([file]))?.[0];
      if (!uploaded) throw new Error("Upload failed");
      await createMedia({
        url: uploaded.url,
        filename: uploaded.name,
        size: uploaded.size,
        mimeType: uploaded.type || file.type,
        assignedToType: "document",
        assignedToId: `blog-audio-${selectedPost?._id ?? formData.slug ?? "new"}`,
        assignedToTitle: `Audio: ${formData.title || "blog post"}`,
      });
      setFormData((data) => ({ ...data, audioUrl: uploaded.url }));
      setIsEditing(true);
    } catch (err) {
      console.error("Audio upload failed:", err);
      setSaveStatus("error");
    } finally {
      setAudioBusy(false);
    }
  };

  const [tagInput, setTagInput] = useState("");

  // Auto-select during render instead of in an effect: setting the selection
  // makes the condition false on the very next pass, so this converges without
  // the extra render (and the flash of nothing selected) an effect would cost.
  if (posts.length > 0 && !selectedPost && !isCreating) {
    setSelectedPost(posts[0] as BlogPost);
  }

  // Update form when post is selected
  // Reload the form only when a DIFFERENT record is selected. Guarding on the
  // id (rather than the object) stops a Convex refresh from re-running this and
  // wiping unsaved edits, and doing it in render avoids a stale first paint.
  const [loadedPostId, setLoadedPostId] = useState<string | null>(null);
  if (selectedPost && !isCreating && selectedPost._id !== loadedPostId) {
    setLoadedPostId(selectedPost._id);
    setFormData({
      title: selectedPost.title,
      slug: selectedPost.slug,
      excerpt: selectedPost.excerpt,
      content: selectedPost.content,
      coverImage: selectedPost.coverImage || "",
      audioUrl: selectedPost.audioUrl || "",
      tags: selectedPost.tags || [],
      published: selectedPost.published,
      createdAt: selectedPost.createdAt,
    });
    setIsEditing(false);
  }

  const handleCreateNew = () => {
    pane.open();
    setIsCreating(true);
    setSelectedPost(null);
    setFormData({
      title: "",
      slug: "",
      excerpt: "",
      content: "",
      coverImage: "",
      audioUrl: "",
      tags: [],
      published: false,
      createdAt: nowMs(),
    });
    setIsEditing(true);
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  const handleTitleChange = (title: string) => {
    setFormData({
      ...formData,
      title,
      slug: generateSlug(title),
    });
    setIsEditing(true);
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tagInput.trim()],
      });
      setTagInput("");
      setIsEditing(true);
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((t) => t !== tag),
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.slug.trim()) {
      setSaveStatus("error");
      return;
    }

    setIsSaving(true);
    try {
      if (isCreating) {
        await createPost({
          audioUrl: formData.audioUrl || undefined,
          title: formData.title,
          slug: formData.slug,
          excerpt: formData.excerpt,
          content: formData.content,
          coverImage: formData.coverImage || undefined,
          tags: formData.tags,
          published: formData.published,
        });
        setSaveStatus("success");
        setIsCreating(false);
      } else if (selectedPost) {
        await updatePost({
          id: selectedPost._id,
          title: formData.title,
          slug: formData.slug,
          excerpt: formData.excerpt,
          content: formData.content,
          coverImage: formData.coverImage || undefined,
          audioUrl: formData.audioUrl,
          tags: formData.tags,
          published: formData.published,
          createdAt: formData.createdAt,
        });
        setSaveStatus("success");
      }
      setIsEditing(false);
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (error) {
      console.error("Failed to save post:", error);
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: Id<"blogPosts">) => {
    try {
      await deletePost({ id });
      setDeleteConfirm(null);
      if (selectedPost?._id === id) {
        setSelectedPost(null);
        pane.close();
      }
      setSaveStatus("success");
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (error) {
      console.error("Failed to delete post:", error);
      setSaveStatus("error");
    }
  };

  const handleCancel = () => {
    if (isCreating) {
      setIsCreating(false);
      pane.close();
      if (posts.length > 0) {
        setSelectedPost(posts[0] as BlogPost);
      }
    } else if (selectedPost) {
      setFormData({
        title: selectedPost.title,
        slug: selectedPost.slug,
        excerpt: selectedPost.excerpt,
        content: selectedPost.content,
        coverImage: selectedPost.coverImage || "",
      audioUrl: selectedPost.audioUrl || "",
        tags: selectedPost.tags || [],
        published: selectedPost.published,
        createdAt: selectedPost.createdAt,
      });
    }
    setIsEditing(false);
  };

  const handleMediaSelect = (imageUrl: string) => {
    setFormData({ ...formData, coverImage: imageUrl });
    setIsEditing(true);
    setIsMediaDrawerOpen(false);
  };

  const filteredPosts = posts.filter(
    (post) =>
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pager = usePager(filteredPosts, PAGE_SIZE, searchQuery);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <TwoColumns pane={pane} className="lg:h-full">
      {/* Status Messages */}
      {saveStatus === "success" && (
        <div className="col-span-full">
          <SuccessDisplay
            message="Changes saved successfully!"
            onDismiss={() => setSaveStatus(null)}
            compact
          />
        </div>
      )}
      {saveStatus === "error" && (
        <div className="col-span-full">
          <ErrorDisplay
            error={
              new Error("Failed to save changes. Please check required fields.")
            }
            onDismiss={() => setSaveStatus(null)}
            compact
          />
        </div>
      )}

      <ListPanel label="Blog posts">
        <ListHeader title="Blog Posts">
          <Button onClick={handleCreateNew} variant="primary" size="sm">
            <Plus className="w-4 h-4" aria-hidden="true" />
            New
          </Button>
        </ListHeader>
        <SearchBox label="Search posts" value={searchQuery} onChange={setSearchQuery} />
        <div className={LIST}>
          {pager.total === 0 && (
            <EmptyList>{searchQuery ? "No posts found" : "No posts yet. Create your first one!"}</EmptyList>
          )}
          {pager.items.map((post) => (
            <ListRow
              key={post._id}
              selected={selectedPost?._id === post._id && !isCreating}
              onSelect={() => {
                setIsCreating(false);
                setSelectedPost(post as BlogPost);
                pane.open();
              }}
            >
              {post.published ? (
                <Eye className="w-4 h-4 shrink-0 text-(--color-success) group-data-selected/row:text-current" aria-label="Published" />
              ) : (
                <EyeOff className="w-4 h-4 shrink-0 text-muted group-data-selected/row:text-current" aria-label="Draft" />
              )}
              <span className="flex-1 min-w-0">
                <span className="font-medium truncate block">{post.title}</span>
                <span className={`${ROW_NOTE} block`}>{formatDate(post.createdAt)}</span>
              </span>
            </ListRow>
          ))}
        </div>
        <Pager label="Pages of posts" pager={pager} />
      </ListPanel>

      <DetailPanel label="Post" back="All posts">
        {selectedPost || isCreating ? (
          <>
            <DetailHeader
              title={isCreating ? "New Post" : formData.title || "Untitled"}
              note={formData.slug && `/${formData.slug}`}
            >
              <EditActions
                isEditing={isEditing}
                isSaving={isSaving}
                onEdit={() => setIsEditing(true)}
                onCancel={handleCancel}
                onSave={handleSave}
                onDelete={selectedPost ? () => setDeleteConfirm(selectedPost._id) : undefined}
                deleteLabel="Delete post"
              />
            </DetailHeader>

            {/* Form Fields */}
            <div className={DETAIL_BODY}>
              {/* Title */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">Title</label>
                <Input
                  value={formData.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  disabled={!isEditing}
                  placeholder="Enter post title..."
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">Slug</label>
                <Input
                  value={formData.slug}
                  onChange={(e) => {
                    setFormData({ ...formData, slug: e.target.value });
                    setIsEditing(true);
                  }}
                  disabled={!isEditing}
                  placeholder="post-url-slug"
                />
              </div>

              {/* Publish Date */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  <span className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    Publish Date
                  </span>
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="secondary"
                      disabled={!isEditing}
                      className="w-full justify-start text-left font-normal px-4 py-3 bg-(--color-muted-accent) rounded-xl text-ink disabled:opacity-60"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.createdAt && !isNaN(formData.createdAt)
                        ? format(new Date(formData.createdAt), "PPP")
                        : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={
                        formData.createdAt && !isNaN(formData.createdAt)
                          ? new Date(formData.createdAt)
                          : undefined
                      }
                      onSelect={(date) => {
                        if (date) {
                          // Preserve existing time, just update the date
                          const existing = new Date(formData.createdAt);
                          date.setHours(existing.getHours(), existing.getMinutes(), existing.getSeconds());
                          setFormData({ ...formData, createdAt: date.getTime() });
                          setIsEditing(true);
                        }
                      }}
                      autoFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Excerpt */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Excerpt
                </label>
                <Textarea
                  value={formData.excerpt}
                  onChange={(e) => {
                    setFormData({ ...formData, excerpt: e.target.value });
                    setIsEditing(true);
                  }}
                  disabled={!isEditing}
                  rows={2}
                  placeholder="Brief description of the post..."
                />
              </div>

              {/* Cover Image */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink" htmlFor="post-audio">
                  Audio track (MP3)
                </label>
                <p className="text-xs text-muted mb-2">One recording per post, read on the page under the date. Uploads go to UploadThing and show under Media Manager → Documents.</p>
                {formData.audioUrl ? (
                  <div className="rounded-xl bg-(--color-muted-accent) p-3 space-y-2">
                    <audio controls preload="metadata" src={formData.audioUrl} className="w-full" />
                    <p className="text-xs text-muted truncate">{formData.audioUrl.split("/").pop()}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted">No audio yet.</p>
                )}
                {isEditing && (
                  <div className="flex gap-2 mt-2">
                    <input
                      type="file"
                      id="post-audio"
                      className="sr-only"
                      accept=".mp3,audio/mpeg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void uploadAudio(file);
                        e.target.value = "";
                      }}
                    />
                    <Button variant="secondary" size="sm" disabled={audioBusy} onClick={() => document.getElementById("post-audio")?.click()}>
                      {audioBusy ? "Uploading..." : formData.audioUrl ? "Replace MP3" : "Upload MP3"}
                    </Button>
                    {formData.audioUrl && (
                      <Button variant="destructive" size="sm" onClick={() => setFormData({ ...formData, audioUrl: "" })}>
                        Remove
                      </Button>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Cover Image
                </label>
                {formData.coverImage ? (
                  <div className="relative rounded-xl overflow-hidden bg-(--color-muted-accent)">
                    <Image
                      src={formData.coverImage}
                      alt="Cover"
                      width={800}
                      height={400}
                      className="w-full h-48 object-cover"
                    />
                    {isEditing && (
                      <div className="absolute top-2 right-2 flex gap-2">
                        <Button
                          variant="primary"
                          size="icon-sm"
                          onClick={() => setIsMediaDrawerOpen(true)}
                          aria-label="Change image"
                          title="Change image"
                        >
                          <ImageIcon className="w-4 h-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="icon-sm"
                          onClick={() => {
                            setFormData({ ...formData, coverImage: "" });
                            setIsEditing(true);
                          }}
                          aria-label="Remove image"
                          title="Remove image"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => isEditing && setIsMediaDrawerOpen(true)}
                    disabled={!isEditing}
                    className="w-full px-4 py-8 border-2 border-dashed border-(--color-muted-accent) rounded-xl text-muted hover:border-(--color-accent) hover:text-(--color-accent) transition flex flex-col items-center gap-2 bg-(--color-muted-accent)/30 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <ImageIcon className="w-8 h-8" />
                    <span>Click to select a cover image</span>
                  </button>
                )}
              </div>

              {/* Tags */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">Tags</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-1 px-3 py-1 bg-(--color-accent)/10 text-(--color-accent) rounded-full text-sm"
                    >
                      <Tag className="w-3 h-3" />
                      {tag}
                      {isEditing && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          aria-label={`Remove tag ${tag}`}
                          className="-my-1 -mr-2 p-1.5 rounded-full hover:text-(--color-danger) transition focus-ring"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                {isEditing && (
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
                      placeholder="Add a tag..."
                    />
                    <Button onClick={handleAddTag} variant="secondary" size="sm">
                      Add
                    </Button>
                  </div>
                )}
              </div>

              {/* Published Toggle */}
              <div className="flex items-center justify-between p-4 bg-(--color-muted-accent) rounded-xl">
                <div className="flex items-center gap-3">
                  {formData.published ? (
                    <Eye className="w-5 h-5 text-green-500" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted" />
                  )}
                  <div>
                    <p className="font-medium text-ink">
                      {formData.published ? "Published" : "Draft"}
                    </p>
                    <p className="text-sm text-muted">
                      {formData.published
                        ? "Post is visible to everyone"
                        : "Post is hidden from public"}
                    </p>
                  </div>
                </div>
                {isEditing && (
                  <Button
                    variant={formData.published ? "primary" : "neutral"}
                    onClick={() => {
                      setFormData({
                        ...formData,
                        published: !formData.published,
                      });
                    }}
                    className="font-medium"
                  >
                    {formData.published ? "Unpublish" : "Publish"}
                  </Button>
                )}
              </div>

              {/* Content Editor */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Content
                </label>
                {isEditing ? (
                  <HtmlEditorEnhanced
                    value={formData.content}
                    onChange={(content) => {
                      setFormData({ ...formData, content });
                    }}
                    placeholder="Write your post content..."
                  />
                ) : (
                  <div
                    className="p-4 bg-(--color-muted-accent) rounded-xl prose prose-sm dark:prose-invert max-w-none min-h-[200px]"
                    dangerouslySetInnerHTML={{
                      __html: renderPostHtml(formData.content) || "<p>No content yet...</p>",
                    }}
                  />
                )}
              </div>
            </div>

            <MediaDrawer
              isOpen={isMediaDrawerOpen}
              onClose={() => setIsMediaDrawerOpen(false)}
              onSelect={handleMediaSelect}
              title="Select Cover Image"
              description="Choose a cover image for your blog post"
            />
          </>
        ) : (
          <EmptyDetail icon={Tag}>Select a post to view or edit</EmptyDetail>
        )}
      </DetailPanel>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleteConfirm(null)}
          title="Delete Post?"
          onConfirm={() => handleDelete(deleteConfirm as Id<"blogPosts">)}
        />
      )}
    </TwoColumns>
  );
};

export default BlogPostsTabEnhanced;
