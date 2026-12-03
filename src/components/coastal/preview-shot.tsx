"use client";

import Image, { type ImageProps } from "next/image";

// The detail page's screenshot. Admin images come from anywhere at any shape,
// so once it loads, its real width/height becomes the fake browser's
// --shot-ratio and the window fits the picture instead of letterboxing it.
// The sand box around the window keeps its size, so nothing below moves.
export function PreviewShot({ alt, ...props }: Omit<ImageProps, "onLoad">) {
  return (
    <Image
      {...props}
      alt={alt}
      onLoad={(event) => {
        const img = event.currentTarget;
        if (!img.naturalWidth || !img.naturalHeight) return;
        img.closest<HTMLElement>("[data-shot-window]")
          ?.style.setProperty("--shot-ratio", String(img.naturalWidth / img.naturalHeight));
      }}
    />
  );
}
