import { useState, type DragEvent } from "react";

/** The list with the item at `from` moved to `to`. */
export function moved<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Reorder a list by dragging a row, or with its up and down buttons where
 * there is no mouse to drag with. Spread `row(id)` into a ListRow's `drag`.
 */
export function useReorder<Id extends string>(ids: Id[], save: (ids: Id[]) => Promise<void>) {
  const [draggedId, setDraggedId] = useState<Id | null>(null);
  const [overId, setOverId] = useState<Id | null>(null);

  const move = (from: number, to: number) => {
    if (from >= 0 && to >= 0 && to < ids.length && from !== to) void save(moved(ids, from, to));
  };

  return (id: Id) => {
    const at = ids.indexOf(id);
    return {
      isDragged: draggedId === id,
      isOver: overId === id,
      up: at > 0 ? () => move(at, at - 1) : undefined,
      down: at < ids.length - 1 ? () => move(at, at + 1) : undefined,
      handlers: {
        draggable: true,
        onDragStart: () => setDraggedId(id),
        onDragOver: (e: DragEvent) => {
          e.preventDefault();
          if (id !== draggedId) setOverId(id);
        },
        onDragLeave: () => setOverId(null),
        onDrop: () => {
          setOverId(null);
          if (draggedId) move(ids.indexOf(draggedId), at);
          setDraggedId(null);
        },
        onDragEnd: () => {
          setDraggedId(null);
          setOverId(null);
        },
      },
    };
  };
}

export type RowDrag = ReturnType<ReturnType<typeof useReorder<string>>>;
