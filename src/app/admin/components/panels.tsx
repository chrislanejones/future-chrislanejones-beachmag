"use client";

// The admin's shared layout: every tab builds its panels, lists, headers and
// pages from here, so a change to one is a change to all of them.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Edit2,
  ExternalLink,
  GripVertical,
  Image as ImageIcon,
  Save,
  Search,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ErrorDisplay } from "./ErrorDisplay";
import { SuccessDisplay } from "./SuccessDisplay";
import type { pageOf } from "./paging";
import type { RowDrag } from "./useReorder";

export const PANEL = "bg-(--color-panel) border border-(--color-border) rounded-2xl";

/** Small print inside a ListRow: muted, and readable once the row is selected. */
export const ROW_NOTE = "text-xs text-muted group-data-selected/row:text-current group-data-selected/row:opacity-70";

/* ── Two columns ─────────────────────────────────────────────────────────── */

const WIDE = "(min-width: 1024px)"; // Tailwind's lg

/**
 * A list on the left and one item's details on the right. Below lg there is
 * room for one at a time: `open()` shows the details, `close()` the list.
 */
export function usePane(startOpen = false) {
  const [isOpen, setOpen] = useState(startOpen);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  /** Whether the details are on screen. Call it in an effect or a handler. */
  const isShown = useCallback(() => isOpen || window.matchMedia(WIDE).matches, [isOpen]);
  return useMemo(() => ({ isOpen, open, close, isShown }), [isOpen, open, close, isShown]);
}

type Pane = ReturnType<typeof usePane>;
const PaneContext = createContext<Pane | null>(null);

/** Without a `pane`, small screens stack the two columns instead. */
export function TwoColumns({ pane, className, children }: { pane?: Pane; className?: string; children: ReactNode }) {
  const top = useRef<HTMLDivElement>(null);
  const isOpen = pane?.isOpen ?? false;
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (wasOpen.current === isOpen) return;
    wasOpen.current = isOpen;
    if (window.matchMedia(WIDE).matches) return;
    // The row or button that was pressed is gone, so start from the top.
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }, [isOpen]);
  return (
    <PaneContext.Provider value={pane ?? null}>
      <div ref={top} tabIndex={-1} className={cn("grid grid-cols-1 gap-4 outline-none scroll-mt-4 lg:grid-cols-3 lg:gap-6", className)}>
        {children}
      </div>
    </PaneContext.Provider>
  );
}

interface PanelProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function ListPanel({ label, className, children }: PanelProps) {
  const pane = useContext(PaneContext);
  return (
    <section aria-label={label} className={cn(PANEL, "min-w-0 p-4 flex flex-col lg:min-h-0", pane?.isOpen && "max-lg:hidden", className)}>
      {children}
    </section>
  );
}

/** `back` names the list, for the button that returns to it on small screens. */
export function DetailPanel({ label, back, className, children }: PanelProps & { back?: string }) {
  const pane = useContext(PaneContext);
  return (
    <section
      aria-label={label}
      className={cn(PANEL, "min-w-0 lg:col-span-2 overflow-hidden flex flex-col", pane && !pane.isOpen && "max-lg:hidden", className)}
    >
      {pane && (
        <div className="p-2 lg:hidden">
          <Button variant="ghost" size="sm" onClick={pane.close}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            {back ?? "Back"}
          </Button>
        </div>
      )}
      {children}
    </section>
  );
}

export function ListHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {children}
    </div>
  );
}

/** The tinted bar across the top of the details. Children are its buttons. */
export function DetailHeader({
  icon,
  title,
  note,
  children,
}: {
  icon?: ReactNode;
  title: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 lg:px-6 bg-(--color-muted-accent) shrink-0">
      <div className="flex flex-1 basis-40 items-center gap-3 min-w-0">
        {icon}
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink break-words">{title}</h2>
          {note && <div className="text-sm text-muted break-words">{note}</div>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export const DETAIL_BODY = "flex-1 lg:overflow-y-auto p-4 lg:p-6 space-y-6";

export function EmptyDetail({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted">
      <Icon className="w-12 h-12 opacity-40 mb-4" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

/* ── Buttons ─────────────────────────────────────────────────────────────── */

export function DeleteButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      variant="danger"
      size="icon-md"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="shrink-0"
    >
      <Trash2 className="w-4 h-4" aria-hidden="true" />
    </Button>
  );
}

/** Edit and Delete, or Cancel and Save while editing. Children follow Delete. */
export function EditActions({
  isEditing,
  isSaving,
  saveDisabled = false,
  cancelDisabled = false,
  onEdit,
  onCancel,
  onSave,
  onDelete,
  deleteLabel = "Delete",
  children,
}: {
  isEditing: boolean;
  isSaving: boolean;
  saveDisabled?: boolean;
  cancelDisabled?: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  children?: ReactNode;
}) {
  if (isEditing) {
    return (
      <>
        <Button onClick={onCancel} variant="secondary" size="sm" disabled={cancelDisabled}>Cancel</Button>
        <Button onClick={onSave} variant="primary" size="sm" disabled={isSaving || saveDisabled}>
          <Save className="w-4 h-4" aria-hidden="true" />
          {isSaving ? "Saving…" : "Save"}
        </Button>
      </>
    );
  }
  return (
    <>
      <Button onClick={onEdit} variant="secondary" size="sm">
        <Edit2 className="w-4 h-4" aria-hidden="true" />
        Edit
      </Button>
      {onDelete && <DeleteButton label={deleteLabel} onClick={onDelete} />}
      {children}
    </>
  );
}

/** Opens the item's own page in a new tab. */
export function OpenLink({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild variant="secondary" size="icon-md" className="shrink-0">
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
        <ExternalLink className="w-4 h-4" aria-hidden="true" />
      </a>
    </Button>
  );
}

/** Saved or failed, across the top of the details. */
export function SaveStatus({
  status,
  saved,
  error,
  onDismiss,
}: {
  status: "success" | "error" | null;
  saved: string;
  error: string;
  onDismiss: () => void;
}) {
  if (!status) return null;
  return (
    <div role={status === "error" ? "alert" : "status"} className="p-4 pb-0 lg:px-6 mb-4">
      {status === "success" ? (
        <SuccessDisplay message={saved} onDismiss={onDismiss} compact />
      ) : (
        <ErrorDisplay error={new Error(error)} onDismiss={onDismiss} compact />
      )}
    </div>
  );
}

/* ── Form parts ──────────────────────────────────────────────────────────── */

/** A dropdown that matches Input. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-lg border border-(color:--color-control-border) bg-(--color-panel) px-3 text-base lg:text-sm text-ink focus-ring transition disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/** A small logo or photo beside a name, or `icon` when there is none. */
export function Thumb({ src, icon: Icon, className }: { src?: string; icon?: LucideIcon; className?: string }) {
  if (!src && !Icon) return null;
  return (
    <span className={cn("relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded bg-(--color-panel) text-ink", className)}>
      {src ? (
        <Image src={src} alt="" fill sizes="40px" className="object-contain p-0.5" />
      ) : (
        Icon && <Icon className="w-4 h-4 opacity-50" aria-hidden="true" />
      )}
    </span>
  );
}

/** The chosen image, or an empty slot. Pressing it opens the media library. */
export function ImageSlot({
  src,
  alt,
  empty,
  disabled,
  onPick,
}: {
  src: string;
  alt: string;
  empty: string;
  disabled?: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      disabled={disabled}
      className={cn(
        "relative flex h-48 w-full items-center justify-center overflow-hidden rounded-xl bg-(--color-muted-accent) border border-(--color-border) transition focus-ring enabled:hover:border-(--color-accent)",
        !src && "border-2 border-dashed",
      )}
    >
      {src ? (
        <>
          <Image src={src} alt={alt} fill sizes="(max-width: 1024px) 90vw, 600px" className="object-contain p-4" />
          {!disabled && (
            <span className="absolute bottom-3 rounded-lg border border-(--color-border) bg-(--color-panel) px-3 py-2 text-sm font-medium text-ink">
              Change image
            </span>
          )}
        </>
      ) : (
        <span className="flex flex-col items-center gap-2 p-4 text-sm text-muted">
          <ImageIcon className="w-8 h-8" aria-hidden="true" />
          {disabled ? "No image set" : empty}
        </span>
      )}
    </button>
  );
}

/* ── Lists ───────────────────────────────────────────────────────────────── */

export function SearchBox({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("relative mb-4", className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" aria-hidden="true" />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        className="pl-9"
        value={value}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/** Switch between a few views or filters: Comments | Likes, All | Unread | Read. */
export function FilterTabs<Id extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly { id: Id; label: string; icon?: LucideIcon; count?: number }[];
  value: Id;
  onChange: (id: Id) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 mb-4 p-1 bg-(--color-muted-accent) rounded-lg", className)}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className="flex flex-1 items-center justify-center gap-2 px-3 py-1.5 text-sm font-medium whitespace-nowrap rounded-md transition focus-ring text-muted hover:text-ink aria-pressed:bg-(--color-panel) aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {option.icon && <option.icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
          {option.label}
          {option.count !== undefined && <span className="text-xs tabular-nums">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function ListRow({
  selected,
  onSelect,
  drag,
  name,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  /** From useReorder. `name` is then needed, for the up and down buttons. */
  drag?: RowDrag;
  name?: string;
  children: ReactNode;
}) {
  return (
    <div
      {...drag?.handlers}
      data-selected={selected || undefined}
      className={cn(
        "group/row flex items-center rounded-lg border-2 border-transparent transition text-sm",
        "bg-(--color-muted-accent) hover:bg-(--color-surface-hover) text-ink",
        "data-selected:bg-(--color-foreground) data-selected:text-(--color-panel)",
        drag?.isOver && "border-(--color-accent)",
        drag?.isDragged && "opacity-40",
      )}
    >
      {drag && (
        <GripVertical
          className="ml-2 w-4 h-4 shrink-0 cursor-grab text-muted group-data-selected/row:text-current pointer-coarse:hidden"
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="flex flex-1 min-w-0 items-center gap-3 rounded-lg p-2.5 text-left focus-ring"
      >
        {children}
      </button>
      {drag && (
        <span className="hidden shrink-0 pr-1 pointer-coarse:flex">
          <Button variant="ghost" size="icon-sm" className="text-current" disabled={!drag.up} onClick={drag.up} aria-label={`Move ${name} up`}>
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="icon-sm" className="text-current" disabled={!drag.down} onClick={drag.down} aria-label={`Move ${name} down`}>
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          </Button>
        </span>
      )}
    </div>
  );
}

export const LIST = "flex-1 lg:overflow-y-auto space-y-2";

export function EmptyList({ children }: { children: ReactNode }) {
  return <p role="status" className="text-sm text-muted text-center py-8">{children}</p>;
}

/** "1–10 of 34" and the page buttons. One page shows only the count. */
export function Pager({
  label,
  pager,
}: {
  label: string;
  pager: Omit<ReturnType<typeof pageOf>, "items"> & { items: unknown[]; setPage: (page: number) => void };
}) {
  const { start, items, total, pages, current, setPage } = pager;
  if (total === 0) return null;
  // A narrow column keeps the arrows and drops the words beside them.
  const word = "sr-only @sm:not-sr-only";
  return (
    <nav aria-label={label} className="@container mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-muted">
          {start + 1}–{start + items.length} of {total}
        </p>
        {pages > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" className="px-2 @sm:px-4" disabled={current === 1} onClick={() => setPage(current - 1)}>
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span className={word}>Previous</span>
            </Button>
            <span className="text-sm text-muted whitespace-nowrap">
              <span className={word}>Page </span>{current} of {pages}
            </span>
            <Button variant="secondary" size="sm" className="px-2 @sm:px-4" disabled={current === pages} onClick={() => setPage(current + 1)}>
              <span className={word}>Next</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
}

/* ── One-column tabs ─────────────────────────────────────────────────────── */

export function SectionCard({
  icon: Icon,
  title,
  description,
  action,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cn(PANEL, "p-4 lg:p-6")}>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-(--color-accent)/10 rounded-lg">
            <Icon className="w-5 h-5 text-(--color-accent)" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            <p className="text-sm text-muted">{description}</p>
          </div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
