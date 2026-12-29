"use client";

import { useState } from "react";

/** Opens or closes every idea on the page. The rows are plain <details>, so they work without this. */
export function OpenAll({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  function toggle() {
    document.querySelectorAll<HTMLDetailsElement>(".dt-idea").forEach((idea) => { idea.open = !open; });
    setOpen(!open);
  }
  return <button type="button" className="radio-key" onClick={toggle}>{open ? "Close them all" : `Open all ${count}`}</button>;
}
