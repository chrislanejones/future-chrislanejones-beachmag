"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { COLOR_GROUPS, PAGE_COLORS } from "@/data/design-system";
import { contrastRatio } from "@/lib/color-contrast";

const PAPER = PAGE_COLORS.find((color) => color.token === "paper")!;
const PAPERS = [
  { name: "On Sunlit paper", hex: PAPER.light },
  { name: "On After dark paper", hex: PAPER.dark },
];

function verdict(ratio: number) {
  if (ratio >= 4.5) return "Fine for text";
  if (ratio >= 3) return "Large text only";
  return "Not for text";
}

/** The named colors as squares. Pick one to see its name, its job and how it reads. */
export function ColorChart() {
  const [token, setToken] = useState("bm-accent");
  const picked = COLOR_GROUPS.flatMap((group) => group.tokens).find((color) => color.token === token)!;

  async function copy() {
    try {
      await navigator.clipboard.writeText(picked.value);
      toast.success(`${picked.value} copied`);
    } catch {
      toast.error("Couldn't copy that", { description: "Select the color code and copy it yourself." });
    }
  }

  return (
    <div className="dt-box dt-chart">
      <p className="dt-box__label">The color box</p>
      <div className="dt-chart__groups">
        {COLOR_GROUPS.map((group) => (
          <div key={group.title} role="group" aria-label={group.title}>
            <p className="dt-chart__name"><b>{group.title}</b> <span>{group.tokens.length} colors</span></p>
            <div className="dt-squares">
              {group.tokens.map((color) => (
                <button
                  key={color.token}
                  type="button"
                  style={{ background: `var(--${color.token})` }}
                  aria-label={`${color.use}, ${color.value}`}
                  aria-pressed={color.token === token}
                  title={color.use}
                  onClick={() => setToken(color.token)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="dt-picked">
        <span className="dt-picked__chip" style={{ background: `var(--${picked.token})` }} aria-hidden="true" />
        <div aria-live="polite" aria-atomic="true">
          <p className="dt-picked__use">{picked.use}</p>
          <p><code>{picked.value}</code> <code>--{picked.token}</code></p>
        </div>
        <button type="button" className="radio-key" onClick={copy}><Copy size={16} aria-hidden="true" /> Copy</button>
        <dl>
          {PAPERS.map((paper) => {
            const ratio = contrastRatio(picked.value, paper.hex)!;
            return (
              <div key={paper.name}>
                <dt>{paper.name}</dt>
                <dd><b>{ratio.toFixed(1)}:1</b> {verdict(ratio)}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </div>
  );
}
