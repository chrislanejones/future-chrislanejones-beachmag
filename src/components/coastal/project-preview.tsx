import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "./coastal.module.css";
import { PreviewShot } from "./preview-shot";

// The browser-window screenshot on sand. With `href` it's the card's link to
// the project's own page; without it (the detail page hero) it's just media.
export function ProjectPreview({
  title,
  image,
  imageFit = "contain",
  imageAspectRatio,
  href,
  address,
  sizes,
  priority = false,
  fitShot = false,
}: {
  title: string;
  image?: string;
  imageFit?: "contain" | "fill" | "cover";
  imageAspectRatio?: number;
  href?: string;
  /** Host shown in the fake address bar, e.g. "getalembic.com". */
  address?: string;
  sizes: string;
  /** Only for the first card in view: fetch it early instead of lazily. */
  priority?: boolean;
  /** Detail page: size the window to the screenshot's own shape. */
  fitShot?: boolean;
}) {
  const imageProps = {
    src: image ?? "",
    alt: `${title} project preview`,
    fill: true,
    sizes,
    loading: priority ? ("eager" as const) : ("lazy" as const),
    fetchPriority: priority ? ("high" as const) : ("auto" as const),
    className: styles.previewImage,
    style: {
      objectFit: imageFit,
      objectPosition: imageFit === "cover" ? "center top" : "center",
    },
  };
  const content = (
    <>
      <span className={styles.projectSand} aria-hidden="true" />
      <span
        className={styles.browserWindow}
        data-shot-window={fitShot ? "" : undefined}
        style={fitShot ? ({ "--shot-ratio": imageAspectRatio ?? 1.6 } as CSSProperties) : undefined}
      >
        <span className={styles.browserToolbar} aria-hidden="true">
          <span className={styles.browserControls}>
            <span />
            <span />
            <span />
          </span>
          <span className={styles.browserAddress}>{address ?? "Project preview"}</span>
        </span>
        <span className={styles.browserScreen} style={fitShot ? undefined : { aspectRatio: imageAspectRatio }}>
          {image ? (
            fitShot ? <PreviewShot {...imageProps} alt={imageProps.alt} /> : <Image {...imageProps} alt={imageProps.alt} />
          ) : (
            <span className={styles.noPreview}>Explore {title}</span>
          )}
        </span>
      </span>
      {href && (
        <span className={styles.imageAction}>
          <ArrowUpRight size={24} aria-hidden="true" />
        </span>
      )}
    </>
  );
  return href ? (
    <Link href={href} className={styles.projectImage} aria-label={`Explore ${title}`}>
      {content}
    </Link>
  ) : (
    <div className={fitShot ? `${styles.projectImage} ${styles.fitShot}` : styles.projectImage}>{content}</div>
  );
}
