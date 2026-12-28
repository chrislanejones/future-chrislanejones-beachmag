import { useState } from "react";

/** One page of a list. A page that no longer exists gives the last one. */
export function pageOf<T>(items: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  return { pages, current, start, total: items.length, items: items.slice(start, start + size) };
}

/** Pages through a list. A new `key` (the search and filters) starts again at page 1. */
export function usePager<T>(items: T[], size: number, key = "") {
  const [at, setAt] = useState({ key, page: 1 });
  return {
    ...pageOf(items, at.key === key ? at.page : 1, size),
    setPage: (page: number) => setAt({ key, page }),
  };
}
