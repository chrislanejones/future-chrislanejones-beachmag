"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { GripVertical, Plus, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DeleteButton,
  EmptyList,
  ListHeader,
  ListPanel,
  PANEL,
  Select,
  TwoColumns,
} from "../components/panels";
import { getPageName } from "../components/page-name";

/* ─── Types ─────────────────────────────────────────────────────────────── */

interface SEOPage {
  _id: Id<"seoMetadata">;
  path: string;
  title: string;
  description: string;
}

interface HeaderNavItem {
  _id: Id<"headerNavItems">;
  label: string;
  href?: string;
  isExternal?: boolean;
  order: number;
  parentId?: Id<"headerNavItems">;
  children?: HeaderNavItem[];
}

interface FooterNavLink {
  _id: Id<"footerNavLinks">;
  sectionId: Id<"footerNavSections">;
  label: string;
  href: string;
  isExternal?: boolean;
  order: number;
}

interface FooterNavSection {
  _id: Id<"footerNavSections">;
  title: string;
  order: number;
  links: FooterNavLink[];
}

interface ExternalLinkItem {
  id: string;
  label: string;
  href: string;
  isExternal: boolean;
}

/* Drag payload shapes */
type DragPayload =
  | { type: "page"; title: string; path: string }
  | { type: "external"; label: string; href: string; isExternal: boolean };

/** Somewhere a page or link can go: the header, a header item or a footer section. */
type MenuPlace = { id: string; label: string; add: (item: DragPayload) => Promise<void> };

/** Dragging needs a mouse, so touch screens and keyboards get a menu instead. */
const AddTo = ({ name, item, places }: { name: string; item: DragPayload; places: MenuPlace[] }) => (
  <Select
    aria-label={`Add ${name} to a menu`}
    value=""
    onChange={(e) => void places.find((place) => place.id === e.target.value)?.add(item)}
    className="w-28 shrink-0 pointer-fine:sr-only pointer-fine:focus:not-sr-only"
  >
    <option value="">Add to…</option>
    {places.map((place) => (
      <option key={place.id} value={place.id}>{place.label}</option>
    ))}
  </Select>
);

/* ─── Helpers ────────────────────────────────────────────────────────────── */


/* ─── DraggablePageItem ──────────────────────────────────────────────────── */

const DraggablePageItem = ({ page, places }: { page: SEOPage; places: MenuPlace[] }) => {
  const item: DragPayload = { type: "page", title: getPageName(page.path), path: page.path };
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("application/json", JSON.stringify(item));
    e.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className="p-2 bg-(--color-muted-accent) rounded-lg text-sm text-(--color-ink) cursor-move hover:opacity-80 transition-opacity"
    >
      <div className="flex items-center gap-2">
        <GripVertical className="w-4 h-4 text-muted shrink-0 pointer-coarse:hidden" aria-hidden="true" />
        <span className="flex-1 min-w-0 truncate">{getPageName(page.path)}</span>
        <AddTo name={item.title} item={item} places={places} />
      </div>
    </div>
  );
};

/* ─── DraggableExternalLinkItem ──────────────────────────────────────────── */

const DraggableExternalLinkItem = ({
  link,
  places,
  onDelete,
}: {
  link: ExternalLinkItem;
  places: MenuPlace[];
  onDelete: () => void;
}) => {
  const item: DragPayload = { type: "external", label: link.label, href: link.href, isExternal: link.isExternal };
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("application/json", JSON.stringify(item));
    e.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className="p-2 bg-(--color-muted-accent) rounded-lg text-sm text-(--color-ink) cursor-move group hover:opacity-80 transition-opacity"
    >
      <div className="flex items-center gap-2">
        <GripVertical className="w-4 h-4 text-muted shrink-0 pointer-coarse:hidden" aria-hidden="true" />
        <span className="flex-1 truncate">{link.label}</span>
        {link.isExternal && (
          <ExternalLink className="w-3 h-3 text-muted shrink-0" aria-hidden="true" />
        )}
        <AddTo name={link.label} item={item} places={places} />
        <DeleteButton label={`Delete "${link.label}"`} onClick={onDelete} />
      </div>
    </div>
  );
};

/* ─── ExternalLinksPanel ─────────────────────────────────────────────────── */

const ExternalLinksPanel = ({
  links,
  places,
  onAdd,
  onDelete,
}: {
  links: ExternalLinkItem[];
  places: MenuPlace[];
  onAdd: (label: string, href: string, isExternal: boolean) => void;
  onDelete: (id: string) => void;
}) => {
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("");
  const [isExternal, setIsExternal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !href.trim()) return;
    onAdd(label.trim(), href.trim(), isExternal);
    setLabel("");
    setHref("");
    setIsExternal(false);
    setShowForm(false);
  };

  return (
    <div className="mt-4 pt-4 border-t border-(--color-border)">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-(--color-ink)">External Links</h4>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1 py-2 rounded-lg text-xs text-(--color-accent) hover:underline focus-ring"
          >
            <Plus className="w-3 h-3" />
            Add Link
          </button>
        )}
      </div>

      <p className="text-xs text-muted mb-3">
        Create links here, then add them to header or footer sections.
      </p>

      {/* Add form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mb-3 space-y-2">
          <Input
            type="text"
            placeholder="Label (e.g. GitHub)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            autoFocus
            required
          />
          <Input
            type="text"
            placeholder="URL (e.g. https://old.example.com)"
            value={href}
            onChange={(e) => {
              setHref(e.target.value);
              if (e.target.value.startsWith("http")) setIsExternal(true);
            }}
            required
          />
          <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={isExternal}
              onChange={(e) => setIsExternal(e.target.checked)}
              className="rounded"
            />
            Open in new tab
          </label>
          <div className="flex gap-2">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="flex-1"
            >
              Create Link
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setShowForm(false);
                setLabel("");
                setHref("");
                setIsExternal(false);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* Link list */}
      <div className="space-y-2">
        {links.length === 0 && !showForm && (
          <p className="text-xs text-muted text-center py-2">
            No external links yet.
          </p>
        )}
        {links.map((link) => (
          <DraggableExternalLinkItem
            key={link.id}
            link={link}
            places={places}
            onDelete={() => onDelete(link.id)}
          />
        ))}
      </div>
    </div>
  );
};

/* ─── HeaderNavItemComponent ─────────────────────────────────────────────── */

const HeaderNavItemComponent = ({
  item,
  onDelete,
  onDeleteChild,
  onDrop,
}: {
  item: HeaderNavItem;
  onDelete: () => void;
  onDeleteChild: (childId: Id<"headerNavItems">) => void;
  onDrop: (e: React.DragEvent) => void;
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      className={`p-3 bg-(--color-base) border rounded-lg group hover:border-(--color-accent)/30 transition-colors ${
        isDragOver ? "border-(--color-accent) bg-(--color-accent)/5" : "border-(--color-border)"
      }`}
      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(false); onDrop(e); }}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-1">
          <span className="font-medium text-(--color-ink)">{item.label}</span>
        </div>
        <DeleteButton label={`Delete "${item.label}"`} onClick={onDelete} />
      </div>
      {item.children && item.children.length > 0 && (
        <div className="ml-2 space-y-2 pt-2 border-t border-(--color-border)">
          {item.children.map((child) => (
            <div
              key={child._id}
              className="p-2 bg-(--color-muted-accent) rounded-lg text-sm text-(--color-ink) group/child"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <span>{child.label}</span>
                </div>
                <DeleteButton label={`Delete "${child.label}"`} onClick={() => onDeleteChild(child._id)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── FooterSectionComponent ─────────────────────────────────────────────── */

const FooterSectionComponent = ({
  section,
  onDelete,
  onDeleteLink,
  onDrop,
}: {
  section: FooterNavSection;
  onDelete: () => void;
  onDeleteLink: (linkId: Id<"footerNavLinks">) => void;
  onDrop: (e: React.DragEvent) => void;
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      className={`p-3 bg-(--color-base) border rounded-lg group hover:border-(--color-accent)/30 transition-colors ${
        isDragOver ? "border-(--color-accent) bg-(--color-accent)/5" : "border-(--color-border)"
      }`}
      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(false); onDrop(e); }}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-1">
          <span className="font-medium text-(--color-ink)">{section.title}</span>
        </div>
        <DeleteButton label={`Delete "${section.title}"`} onClick={onDelete} />
      </div>

      {section.links && section.links.length > 0 ? (
        <div className="ml-2 space-y-2 pt-2 border-t border-(--color-border)">
          {section.links.map((link) => (
            <div
              key={link._id}
              className="p-2 bg-(--color-muted-accent) rounded-lg text-sm text-(--color-ink) group/link"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="truncate">{link.label}</span>
                  {link.isExternal && (
                    <span className="text-xs text-muted shrink-0">(ext)</span>
                  )}
                </div>
                <DeleteButton label={`Delete "${link.label}"`} onClick={() => onDeleteLink(link._id)} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted mt-2 text-center py-1">
          No links yet
        </p>
      )}
    </div>
  );
};

/* ─── Main Component ─────────────────────────────────────────────────────── */

const PagesMenuTabEnhanced = () => {
  const seoPages = useQuery(api.seo.getAllSEO) as SEOPage[] | undefined;
  const headerItems = useQuery(api.navigation.getHeaderNavItems) as HeaderNavItem[] | undefined;
  const footerSections = useQuery(api.navigation.getFooterNavSections) as FooterNavSection[] | undefined;

  const addHeaderNavItem = useSiteMutation(api.navigation.addHeaderNavItem);
  const deleteHeaderNavItem = useSiteMutation(api.navigation.deleteHeaderNavItem);
  const addFooterNavSection = useSiteMutation(api.navigation.addFooterNavSection);
  const deleteFooterNavSection = useSiteMutation(api.navigation.deleteFooterNavSection);
  const addFooterNavLink = useSiteMutation(api.navigation.addFooterNavLink);
  const deleteFooterNavLink = useSiteMutation(api.navigation.deleteFooterNavLink);

  // External links palette (session-scoped; drag to nav to persist)
  const [externalLinks, setExternalLinks] = useState<ExternalLinkItem[]>([]);

  /* ── Order helpers ── */

  const getNextHeaderOrder = () => {
    if (!headerItems || headerItems.length === 0) return 0;
    return Math.max(...headerItems.map((i) => i.order)) + 1;
  };

  const getNextFooterSectionOrder = () => {
    if (!footerSections || footerSections.length === 0) return 0;
    return Math.max(...footerSections.map((s) => s.order)) + 1;
  };

  const getNextFooterLinkOrder = (sectionId: Id<"footerNavSections">) => {
    const section = footerSections?.find((s) => s._id === sectionId);
    if (!section || section.links.length === 0) return 0;
    return Math.max(...section.links.map((l) => l.order)) + 1;
  };

  /* ── External link palette handlers ── */

  const handleAddExternalLink = (label: string, href: string, isExternal: boolean) => {
    setExternalLinks((prev) => [
      ...prev,
      { id: `ext-${Date.now()}`, label, href, isExternal },
    ]);
  };

  const handleDeleteExternalLink = (id: string) => {
    setExternalLinks((prev) => prev.filter((l) => l.id !== id));
  };

  /* ── Parse drag payload ── */

  const parseDragPayload = (e: React.DragEvent): DragPayload | null => {
    try {
      return JSON.parse(e.dataTransfer.getData("application/json")) as DragPayload;
    } catch {
      return null;
    }
  };

  /* ── Navigation mutation helpers ── */

  const handleAddHeaderItem = async () => {
    try {
      await addHeaderNavItem({ label: "New Item", href: "/", order: getNextHeaderOrder() });
    } catch (err) {
      console.error("Failed to add header item:", err);
    }
  };

  const handleAddFooterSection = async () => {
    try {
      await addFooterNavSection({ title: "New Section", order: getNextFooterSectionOrder() });
    } catch (err) {
      console.error("Failed to add footer section:", err);
    }
  };

  const handleDeleteHeaderItem = async (id: Id<"headerNavItems">) => {
    try { await deleteHeaderNavItem({ id }); } catch (err) { console.error(err); }
  };

  const handleDeleteFooterSection = async (id: Id<"footerNavSections">) => {
    try { await deleteFooterNavSection({ id }); } catch (err) { console.error(err); }
  };

  const handleDeleteFooterLink = async (id: Id<"footerNavLinks">) => {
    try { await deleteFooterNavLink({ id }); } catch (err) { console.error(err); }
  };

  const handleAddFooterLink = async (
    sectionId: Id<"footerNavSections">,
    label: string,
    href: string,
    isExternal: boolean
  ) => {
    try {
      await addFooterNavLink({
        sectionId,
        label,
        href,
        isExternal: isExternal || undefined,
        order: getNextFooterLinkOrder(sectionId),
      });
    } catch (err) {
      console.error("Failed to add footer link:", err);
    }
  };

  /* ── Adding a page or link, dropped or picked from its menu ── */

  const addToHeader = async (item: DragPayload, parentId?: Id<"headerNavItems">) => {
    const parent = headerItems?.find((i) => i._id === parentId);
    const order = parentId ? (parent?.children?.length ?? 0) : getNextHeaderOrder();
    try {
      await addHeaderNavItem(
        item.type === "page"
          ? { label: item.title, href: item.path, parentId, order }
          : { label: item.label, href: item.href, isExternal: item.isExternal || undefined, parentId, order },
      );
    } catch (err) {
      console.error("Failed to add to the header:", err);
    }
  };

  const addToFooter = (item: DragPayload, sectionId: Id<"footerNavSections">) =>
    item.type === "page"
      ? handleAddFooterLink(sectionId, item.title, item.path, false)
      : handleAddFooterLink(sectionId, item.label, item.href, item.isExternal);

  const places: MenuPlace[] = [
    { id: "header", label: "Header", add: (item) => addToHeader(item) },
    ...(headerItems ?? []).map((parent) => ({
      id: parent._id as string,
      label: `Header › ${parent.label}`,
      add: (item: DragPayload) => addToHeader(item, parent._id),
    })),
    ...(footerSections ?? []).map((section) => ({
      id: section._id as string,
      label: `Footer › ${section.title}`,
      add: (item: DragPayload) => addToFooter(item, section._id),
    })),
  ];

  /** Runs `add` with whatever was dropped. */
  const dropped = (add: (item: DragPayload) => Promise<void>) => (e: React.DragEvent) => {
    const item = parseDragPayload(e);
    if (item) void add(item);
  };

  /* ── Loading state ── */

  if (seoPages === undefined || headerItems === undefined || footerSections === undefined) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-pulse text-muted">Loading...</div>
      </div>
    );
  }

  const sortedPages = [...seoPages].sort((a, b) => {
    if (a.path === "/") return -1;
    if (b.path === "/") return 1;
    return a.path.localeCompare(b.path);
  });

  /* ── Render ── */

  return (
    <TwoColumns className="lg:h-full">
      {/* ── Left column: Pages + External Links ── */}
      <ListPanel label="Available pages" className="lg:overflow-y-auto">
        <ListHeader title="Available Pages" />
        <p className="text-xs text-muted mb-4">
          <span className="pointer-coarse:hidden">Drag pages to header or footer sections</span>
          <span className="hidden pointer-coarse:inline">Add pages to header or footer sections</span>
        </p>
        <div className="space-y-2">
          {sortedPages.map((page) => (
            <DraggablePageItem key={page._id} page={page} places={places} />
          ))}
        </div>

        <ExternalLinksPanel
          links={externalLinks}
          places={places}
          onAdd={handleAddExternalLink}
          onDelete={handleDeleteExternalLink}
        />
      </ListPanel>

      {/* ── Header Navigation column ── */}
      <div
        className={`${PANEL} min-w-0 lg:min-h-0 p-4 flex flex-col transition-colors`}
        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("border-(--color-accent)"); }}
        onDragLeave={(e) => { e.currentTarget.classList.remove("border-(--color-accent)"); }}
        onDrop={(e) => {
          e.currentTarget.classList.remove("border-(--color-accent)");
          const target = e.target as HTMLElement;
          if (!target.closest(".group")) dropped(addToHeader)(e);
        }}
      >
        <ListHeader title="Header Navigation" />
        <div className="flex-1 lg:overflow-y-auto">
          <div className="space-y-3">
            <Button variant="secondary" className="w-full gap-2" onClick={handleAddHeaderItem}>
              <Plus className="w-4 h-4" />
              Add Header Item
            </Button>

            {headerItems.map((item) => (
              <HeaderNavItemComponent
                key={item._id}
                item={item}
                onDelete={() => handleDeleteHeaderItem(item._id)}
                onDeleteChild={(childId) => handleDeleteHeaderItem(childId)}
                onDrop={dropped((dragged) => addToHeader(dragged, item._id))}
              />
            ))}
            {headerItems.length === 0 && (
              <EmptyList>No header items yet</EmptyList>
            )}
          </div>
        </div>
      </div>

      {/* ── Footer Sections column ── */}
      <ListPanel label="Footer sections">
        <ListHeader title="Footer Sections" />
        <div className="flex-1 lg:overflow-y-auto">
          <div className="space-y-3">
            <Button variant="secondary" className="w-full gap-2" onClick={handleAddFooterSection}>
              <Plus className="w-4 h-4" />
              Add Section
            </Button>

            {footerSections.map((section) => (
              <FooterSectionComponent
                key={section._id}
                section={section}
                onDelete={() => handleDeleteFooterSection(section._id)}
                onDeleteLink={handleDeleteFooterLink}
                onDrop={dropped((dragged) => addToFooter(dragged, section._id))}
              />
            ))}
            {footerSections.length === 0 && (
              <EmptyList>Add sections to organize footer links</EmptyList>
            )}
          </div>
        </div>
      </ListPanel>
    </TwoColumns>
  );
};

export default PagesMenuTabEnhanced;
