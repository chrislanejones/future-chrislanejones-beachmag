"use client";

import React, { useState } from "react";
import {
  Search,
  Save,
  Globe,
  FileText,
  Image as ImageIcon,
  Trash2,
  Layout,
  AlertTriangle,
} from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import { Doc } from "../../../../convex/_generated/dataModel";
import { MediaDrawer } from "../components/MediaDrawer";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DeleteButton,
  DETAIL_BODY,
  DetailHeader,
  DetailPanel,
  EmptyDetail,
  EmptyList,
  LIST,
  ListHeader,
  ListPanel,
  ListRow,
  ROW_NOTE,
  SaveStatus,
  SearchBox,
  TwoColumns,
  usePane,
} from "../components/panels";
import { ConfirmDialog } from "@/components/ui/dialog";
import { getPageName } from "../components/page-name";
import { SITE_URL } from "@/lib/structured-data";
import { DEFAULT_SEO } from "@/lib/seo-defaults";

// Derived from the Convex schema (SSOT) instead of hand-rolled shapes.
type SEOEntry = Doc<"seoMetadata">;

type PageHeaderEntry = Doc<"pageHeaders">;

// Combined page entry for the list
interface PageEntry {
  path: string;
  title: string;
  seoEntry?: SEOEntry;
  headerEntry?: PageHeaderEntry;
}

// What Google actually shows: the layout appends " | Chris Lane Jones" to
// every title except home and titles that already name Chris (see
// pageTitle in src/lib/seo.ts). Count and preview that, not the raw field.
const shownTitle = (path: string, title: string) =>
  !title || path === "/" || title.includes("Chris Lane Jones") ? title : `${title} | Chris Lane Jones`;

type SeoFields = Pick<SEOEntry, "path" | "title" | "description" | "canonicalUrl" | "ogImage">;

/** 25 points each for title, description, canonical URL and image. */
const seoScoreOf = ({ path, title, description, canonicalUrl, ogImage }: SeoFields) => {
  const t = shownTitle(path, title).length;
  const d = description.length;
  return (
    (t >= 30 && t <= 60 ? 25 : t > 0 ? 10 : 0) +
    (d >= 120 && d <= 160 ? 25 : d > 0 ? 10 : 0) +
    (canonicalUrl ? 25 : 0) +
    (ogImage ? 25 : 0)
  );
};

// Tint and border around ink text: the words carry the meaning, not the color.
const scoreTint = (score: number) =>
  score >= 80
    ? "bg-(--color-success)/15 border-(--color-success)"
    : score >= 50
      ? "bg-(--color-warn)/15 border-(--color-warn)"
      : "bg-(--color-danger)/15 border-(--color-danger)";

/** What a page has, in words: its saved SEO score, and banner text if any. */
function PageTags({ entry, stale }: { entry: PageEntry; stale: boolean }) {
  const score = entry.seoEntry && seoScoreOf(entry.seoEntry);
  const tags = [
    stale && { text: "Stale", title: "Not a page on the site", tint: scoreTint(50) },
    score === undefined
      ? { text: "No SEO", title: "No SEO saved for this page yet", tint: "border-(--color-control-border)" }
      : { text: `SEO ${score}`, title: `SEO score: ${score} out of 100`, tint: scoreTint(score) },
    entry.headerEntry && { text: "Banner", title: "Has its own banner text", tint: "border-(--color-control-border)" },
  ];
  return (
    <span className="flex w-18 shrink-0 flex-col gap-1 text-center text-xs whitespace-nowrap">
      {tags.map(
        (tag) =>
          tag && (
            <span
              key={tag.text}
              title={tag.title}
              className={`rounded-md border px-1.5 leading-5 group-data-selected/row:border-current group-data-selected/row:bg-transparent ${tag.tint}`}
            >
              {tag.text}
            </span>
          ),
      )}
    </span>
  );
}

export const SeoTabEnhanced = () => {
  // Raw results (undefined while loading). Defaulting with `?? []` here would
  // hand useMemo a new array every render, so the re-sync below would re-run
  // on every pass while one query is still loading.
  const seoEntries = useQuery(api.seo.getAllSEO);
  const pageHeaders = useQuery(api.pageHeaders.getAllPageHeaders);
  const stalePaths = useQuery(api.seo.getStaleSEOPaths) ?? [];
  const updateSEO = useSiteMutation(api.seo.updateSEO);
  const updatePageHeader = useSiteMutation(api.pageHeaders.updatePageHeader);
  const deleteSEO = useSiteMutation(api.seo.deleteSEO);
  const deletePageHeader = useSiteMutation(api.pageHeaders.deletePageHeader);
  const cleanupStale = useSiteMutation(api.seo.cleanupStaleSEOPublic);

  const pane = usePane();
  const [selectedPage, setSelectedPage] = useState<PageEntry | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"success" | "error" | null>(
    null,
  );
  const [isMediaDrawerOpen, setIsMediaDrawerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);

  const [formData, setFormData] = useState({
    path: "",
    title: "",
    description: "",
    canonicalUrl: "",
    ogImage: "",
  });

  // Header/Title form data
  const [headerFormData, setHeaderFormData] = useState({
    title: "",
    breadcrumbPage: "",
    description: "",
  });

  // Merge SEO entries and page headers into a unified list
  const mergedPages: PageEntry[] = React.useMemo(() => {
    const pageMap = new Map<string, PageEntry>();

    // Add all SEO entries
    for (const seo of seoEntries ?? []) {
      pageMap.set(seo.path, {
        path: seo.path,
        title: seo.title,
        seoEntry: seo as SEOEntry,
      });
    }

    // Add/merge page headers
    for (const header of pageHeaders ?? []) {
      const existing = pageMap.get(header.path);
      if (existing) {
        existing.headerEntry = header as PageHeaderEntry;
      } else {
        pageMap.set(header.path, {
          path: header.path,
          title: header.title,
          headerEntry: header as PageHeaderEntry,
        });
      }
    }

    // Pages with fallback SEO in the code but no Convex row yet (a new page
    // like /events) are listed too; saving one creates its row.
    if (seoEntries) {
      for (const [path, entry] of Object.entries(DEFAULT_SEO)) {
        if (!pageMap.has(path)) {
          pageMap.set(path, { path, title: typeof entry.title === "string" ? entry.title : path });
        }
      }
    }

    return Array.from(pageMap.values());
  }, [seoEntries, pageHeaders]);

  // Auto-select during render instead of in an effect: setting the selection
  // makes the condition false on the very next pass, so this converges without
  // the extra render (and the flash of nothing selected) an effect would cost.
  if (mergedPages.length > 0 && !selectedPage) {
    const homePage = mergedPages.find((entry) => entry.path === "/");
    setSelectedPage(homePage || mergedPages[0]);
  }

  // Sync selectedPage with latest Convex data
  // Keep the selection pointing at the freshest Convex data. mergedPages is
  // memoised on the query results, so this settles after one pass.
  if (selectedPage) {
    const updatedPage = mergedPages.find((p) => p.path === selectedPage.path);
    if (updatedPage && updatedPage !== selectedPage) {
      setSelectedPage(updatedPage);
    }
  }

  // Reload the editors when a DIFFERENT page is picked, or when fresh Convex
  // data arrives for the same page while the admin is NOT editing. A refresh
  // mid-edit (another tab, a background update) is held back so it can't wipe
  // unsaved text; it loads once editing ends (save or cancel).
  const [loadedPage, setLoadedPage] = useState<PageEntry | null>(null);
  if (
    selectedPage &&
    selectedPage !== loadedPage &&
    (selectedPage.path !== loadedPage?.path || !isEditing)
  ) {
    setLoadedPage(selectedPage);
    // Load SEO data
    if (selectedPage.seoEntry) {
      setFormData({
        path: selectedPage.path,
        title: selectedPage.seoEntry.title,
        description: selectedPage.seoEntry.description,
        canonicalUrl: selectedPage.seoEntry.canonicalUrl || "",
        ogImage: selectedPage.seoEntry.ogImage || "",
      });
    } else {
      // No row yet: start from the page's fallback SEO, if the code has one.
      const fallback = DEFAULT_SEO[selectedPage.path];
      const canonical = (fallback?.alternates as { canonical?: string } | undefined)?.canonical;
      setFormData({
        path: selectedPage.path,
        title: typeof fallback?.title === "string" ? fallback.title : "",
        description: fallback?.description ?? "",
        canonicalUrl: canonical ?? "",
        ogImage: "",
      });
    }

    // Load page header data from Convex
    if (selectedPage.headerEntry) {
      setHeaderFormData({
        title: selectedPage.headerEntry.title,
        breadcrumbPage: selectedPage.headerEntry.breadcrumbPage,
        description: selectedPage.headerEntry.description,
      });
    } else {
      setHeaderFormData({
        title: "",
        breadcrumbPage: "",
        description: "",
      });
    }

    setIsEditing(!selectedPage.seoEntry && Boolean(DEFAULT_SEO[selectedPage.path]));
  }

  const filteredPages = mergedPages.filter(
    (entry) =>
      entry.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Sort to ensure homepage is first
  const sortedFilteredPages = [...filteredPages].sort((a, b) => {
    if (a.path === "/") return -1;
    if (b.path === "/") return 1;
    return a.path.localeCompare(b.path);
  });

  const handlePageSelect = (page: PageEntry) => {
    setSelectedPage(page);
    setSaveStatus(null);
    pane.open();
  };

  const handleSave = async () => {
    if (!selectedPage) return;

    setIsSaving(true);
    try {
      // Save SEO data
      await updateSEO({
        path: formData.path,
        title: formData.title,
        description: formData.description,
        canonicalUrl: formData.canonicalUrl || undefined,
        ogImage: formData.ogImage || undefined,
      });

      // Save page header data (only if any header field has been filled)
      if (
        headerFormData.title ||
        headerFormData.breadcrumbPage ||
        headerFormData.description
      ) {
        await updatePageHeader({
          path: formData.path,
          title: headerFormData.title,
          breadcrumbPage: headerFormData.breadcrumbPage,
          description: headerFormData.description,
        });
      }

      setIsEditing(false);
      setSaveStatus("success");
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (error) {
      console.error("Failed to save:", error);
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  // Removes both halves of a page entry: the SEO row and the banner header
  // row. Header-only rows (e.g. /career after it redirected) had no delete.
  const handleDelete = async () => {
    if (!selectedPage || !canDelete) return;
    try {
      if (selectedPage.seoEntry) await deleteSEO({ path: selectedPage.path });
      if (selectedPage.headerEntry) {
        await deletePageHeader({ id: selectedPage.headerEntry._id });
      }
      setConfirmDelete(false);
      pane.close();
      setSelectedPage(null);
      setSaveStatus(null);
    } catch (error) {
      console.error("Failed to delete:", error);
      setSaveStatus("error");
    }
  };

  const handleCleanup = async () => {
    setIsCleaningUp(true);
    try {
      await cleanupStale();
      if (
        selectedPage &&
        stalePaths.some((s) => s.path === selectedPage.path)
      ) {
        setSelectedPage(null);
      }
    } catch (error) {
      console.error("Cleanup failed:", error);
    } finally {
      setIsCleaningUp(false);
    }
  };

  const handleMediaSelect = (imageUrl: string) => {
    setFormData({ ...formData, ogImage: imageUrl });
    setIsEditing(true);
  };

  const handleRemoveOgImage = () => {
    setFormData({ ...formData, ogImage: "" });
    setIsEditing(true);
  };

  const renderedTitle = shownTitle(formData.path, formData.title);

  const previewUrl = (() => {
    const c = formData.canonicalUrl;
    if (c.startsWith("http")) return c;
    return `${SITE_URL}${c || formData.path}`;
  })();

  const seoScore = seoScoreOf(formData);

  // /fallback is the default banner for unknown paths (src/lib/page-headers.ts).
  const canDelete =
    !!selectedPage &&
    selectedPage.path !== "/fallback" &&
    !!(selectedPage.seoEntry || selectedPage.headerEntry);

  return (
    <TwoColumns pane={pane} className="lg:h-full">
      {/* Stale SEO Banner */}
      {stalePaths.length > 0 && (
        <div className="col-span-full flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-sm">
          <div className="flex items-center gap-2 text-ink">
            <AlertTriangle className="w-4 h-4 shrink-0 text-(--color-warn)" aria-hidden="true" />
            <span className="min-w-0 break-words">
              <span className="font-semibold">
                {stalePaths.length} stale SEO{" "}
                {stalePaths.length === 1 ? "entry" : "entries"}
              </span>{" "}
              found for unknown {stalePaths.length === 1 ? "path" : "paths"}:{" "}
              <span className="font-mono">
                {stalePaths.map((s) => s.path).join(", ")}
              </span>
            </span>
          </div>
          <Button
            onClick={handleCleanup}
            disabled={isCleaningUp}
            variant="secondary"
            size="sm"
            className="shrink-0"
          >
            {isCleaningUp ? "Cleaning…" : "Clean up"}
          </Button>
        </div>
      )}

      <ListPanel label="Pages">
        <ListHeader title="Pages" />
        <SearchBox label="Search pages" value={searchQuery} onChange={setSearchQuery} />
        <p className="-mt-1 mb-3 text-xs text-muted">SEO score out of 100. Banner: has its own banner text.</p>
        <div className={LIST}>
          {sortedFilteredPages.map((entry) => (
            <ListRow key={entry.path} selected={selectedPage?.path === entry.path} onSelect={() => handlePageSelect(entry)}>
              <Globe className="w-4 h-4 shrink-0 text-muted group-data-selected/row:text-current" aria-hidden="true" />
              <span className="flex-1 min-w-0">
                <span className="block truncate">{getPageName(entry.path)}</span>
                <span className={`${ROW_NOTE} block truncate`}>{entry.path}</span>
              </span>
              <PageTags entry={entry} stale={stalePaths.some((s) => s.path === entry.path)} />
            </ListRow>
          ))}
          {sortedFilteredPages.length === 0 && <EmptyList>No pages found</EmptyList>}
        </div>
      </ListPanel>

      <DetailPanel label="SEO and titles" back="All pages">
        {selectedPage ? (
          <>
            <DetailHeader
              icon={
                <span className="p-2 bg-(--color-accent)/10 rounded-lg">
                  <FileText className="w-5 h-5 text-(--color-accent)" aria-hidden="true" />
                </span>
              }
              title={getPageName(selectedPage.path)}
              note={selectedPage.path}
            >
              <span className="flex items-center gap-2 text-sm font-medium text-muted">
                <span className={`flex size-10 items-center justify-center rounded-full font-bold text-ink border-2 ${scoreTint(seoScore)}`}>
                  {seoScore}
                </span>
                SEO Score
              </span>
              <Button onClick={handleSave} disabled={!isEditing || isSaving} variant="primary" size="sm">
                <Save className="w-4 h-4" aria-hidden="true" />
                {isSaving ? "Saving…" : "Save All"}
              </Button>
              {canDelete && <DeleteButton label="Delete this page's SEO entry" onClick={() => setConfirmDelete(true)} />}
            </DetailHeader>
            <ConfirmDialog
              open={confirmDelete}
              onOpenChange={setConfirmDelete}
              title="Delete SEO Entry?"
              description={`This removes the SEO and header text saved for ${selectedPage.path}.`}
              onConfirm={handleDelete}
            />
            <SaveStatus
              status={saveStatus}
              saved="SEO and header settings saved successfully!"
              error="Failed to save settings"
              onDismiss={() => setSaveStatus(null)}
            />

            {/* Form Fields */}
            <div className={DETAIL_BODY}>
              {/* Page Title */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Page Title
                  <span className="ml-2 text-sm text-muted">
                    ({renderedTitle.length}/60 chars with site name)
                  </span>
                </label>
                <Input
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({ ...formData, title: e.target.value });
                    setIsEditing(true);
                  }}
                  placeholder="Enter page title..."
                />
                {renderedTitle.length > 60 && (
                  <p className="mt-1 text-sm text-(--color-warn)">
                    Title may be truncated in search results
                  </p>
                )}
              </div>

              {/* Meta Description */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Meta Description
                  <span className="ml-2 text-sm text-muted">
                    ({formData.description.length}/160 chars)
                  </span>
                </label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => {
                    setFormData({ ...formData, description: e.target.value });
                    setIsEditing(true);
                  }}
                  rows={3}
                  placeholder="Enter meta description..."
                />
                {formData.description.length > 160 && (
                  <p className="mt-1 text-sm text-(--color-warn)">
                    Description may be truncated in search results
                  </p>
                )}
              </div>

              {/* Canonical URL */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Canonical URL
                </label>
                <Input
                  type="url"
                  value={formData.canonicalUrl}
                  onChange={(e) => {
                    setFormData({ ...formData, canonicalUrl: e.target.value });
                    setIsEditing(true);
                  }}
                  placeholder="https://example.com/page"
                />
              </div>

              {/* OG Image */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  OpenGraph Image
                </label>
                {formData.ogImage ? (
                  <div className="relative rounded-xl overflow-hidden bg-(--color-muted-accent)">
                    <Image
                      src={formData.ogImage}
                      alt="OG Image"
                      width={600}
                      height={315}
                      className="w-full h-auto object-cover"
                    />
                    <Button
                      variant="destructive"
                      size="icon-sm"
                      onClick={handleRemoveOgImage}
                      className="absolute top-2 right-2"
                      aria-label="Remove image"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsMediaDrawerOpen(true)}
                    className="w-full px-4 py-8 border-2 border-dashed border-(--color-muted-accent) rounded-xl text-muted hover:border-(--color-accent) hover:text-(--color-accent) transition flex flex-col items-center gap-2 bg-(--color-muted-accent)/30"
                  >
                    <ImageIcon className="w-8 h-8" />
                    <span>Click to select an image</span>
                    <span className="text-xs">1200×630px recommended</span>
                  </button>
                )}
              </div>

              {/* Search Preview Card */}
              <div className="p-4 bg-(--color-muted-accent) rounded-xl border border-(--color-border)">
                <h3 className="text-base mb-3 text-ink font-semibold flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Search Preview
                </h3>
                <div className="p-4 bg-white dark:bg-gray-900 rounded-lg">
                  <p className="text-blue-600 dark:text-blue-400 text-lg hover:underline cursor-pointer font-medium">
                    {renderedTitle || "Page Title"}
                  </p>
                  <p className="text-green-700 dark:text-green-400 text-sm break-all">
                    {previewUrl}
                  </p>
                  <p className="text-gray-600 dark:text-gray-300 text-sm mt-1">
                    {formData.description ||
                      "Meta description will appear here..."}
                  </p>
                </div>
              </div>

              {/* === PAGE HEADER / TITLE FIELDS === */}
              <div className="pt-4 border-t border-(--color-border)">
                <h3 className="text-base mb-1 text-ink font-semibold flex items-center gap-2">
                  <Layout className="w-4 h-4" />
                  Page Header &amp; Banner
                </h3>
                <p className="text-xs text-muted mb-4">
                  Controls the banner title, breadcrumb label, and description
                  shown on the page itself.
                </p>
              </div>

              {/* Banner Title */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Banner Title
                </label>
                <Input
                  value={headerFormData.title}
                  onChange={(e) => {
                    setHeaderFormData({
                      ...headerFormData,
                      title: e.target.value,
                    });
                    setIsEditing(true);
                  }}
                  placeholder="e.g. About, Projects, Career"
                />
              </div>

              {/* Breadcrumb Label */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Breadcrumb Label
                </label>
                <Input
                  value={headerFormData.breadcrumbPage}
                  onChange={(e) => {
                    setHeaderFormData({
                      ...headerFormData,
                      breadcrumbPage: e.target.value,
                    });
                    setIsEditing(true);
                  }}
                  placeholder="e.g. About, Apps, Websites"
                />
                <p className="text-xs text-muted mt-1">
                  Shown in breadcrumb as: Home /{" "}
                  {headerFormData.breadcrumbPage || "Page"}
                </p>
              </div>

              {/* Banner Description */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Banner Description
                </label>
                <Textarea
                  value={headerFormData.description}
                  onChange={(e) => {
                    setHeaderFormData({
                      ...headerFormData,
                      description: e.target.value,
                    });
                    setIsEditing(true);
                  }}
                  rows={2}
                  placeholder="Short description shown in the page banner"
                />
              </div>

              {/* Banner Preview Card */}
              <div className="p-4 bg-(--color-muted-accent) rounded-xl border border-(--color-border)">
                <h3 className="text-base mb-3 text-ink font-semibold flex items-center gap-2">
                  <Layout className="w-4 h-4" />
                  Banner Preview
                </h3>
                <div className="bg-(--color-panel) rounded-lg overflow-hidden">
                  <div className="bg-linear-to-r from-(--color-accent)/10 to-transparent px-6 py-5">
                    <p className="text-xs text-muted mb-1">
                      Home / {headerFormData.breadcrumbPage || "Page"}
                    </p>
                    <h4 className="text-lg font-bold text-ink">
                      {headerFormData.title || "Page Title"}
                    </h4>
                    <p className="text-sm text-muted mt-1">
                      {headerFormData.description ||
                        "Page description will appear here..."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <MediaDrawer
              isOpen={isMediaDrawerOpen}
              onClose={() => setIsMediaDrawerOpen(false)}
              onSelect={handleMediaSelect}
              title="Select OpenGraph Image"
              description="Choose an image for social media sharing (1200×630px recommended)"
            />
          </>
        ) : (
          <EmptyDetail icon={Globe}>Select a page to edit SEO settings</EmptyDetail>
        )}
      </DetailPanel>
    </TwoColumns>
  );
};

export default SeoTabEnhanced;
