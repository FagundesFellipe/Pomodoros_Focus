import type { CSSProperties } from "react";

/**
 * Named gradient presets a block can reference via `block.background`. Values
 * are CSS-only so nothing depends on an external image asset (section 10.17.4).
 */
export const BACKGROUND_PRESETS: Record<string, string> = {
  "gradient-purple":
    "radial-gradient(ellipse at 20% 50%, #3d2580 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, #5b35b8 0%, transparent 40%), linear-gradient(135deg, #0d0a1a 0%, #1a1030 50%, #0d0a1a 100%)",
  "gradient-fuchsia":
    "radial-gradient(ellipse at 30% 30%, #c026d3 0%, transparent 55%), linear-gradient(135deg, #1a1030 0%, #2d1b5e 100%)",
  "gradient-cyan":
    "radial-gradient(ellipse at 70% 40%, #22d3ee 0%, transparent 50%), linear-gradient(135deg, #0d0a1a 0%, #14233a 100%)",
  "gradient-midnight":
    "linear-gradient(160deg, #0d0a1a 0%, #1a1030 55%, #2d1b5e 100%)",
};

const CSS_VALUE_PREFIXES = [
  "#",
  "rgb",
  "hsl",
  "oklch",
  "linear-gradient",
  "radial-gradient",
  "conic-gradient",
  "url(",
];

export interface ResolvedBackground {
  /** Extra class to apply to the background layer (empty when a style is used). */
  className: string;
  /** Inline style to apply to the background layer (empty when a class is used). */
  style: CSSProperties;
}

/**
 * Resolves a block's `background` config into a class/style pair for the timer
 * background layer. Known preset keys and raw CSS values (colors, gradients,
 * `url(...)`) are applied as inline styles; anything unrecognised falls back to
 * the purple futuristic gradient class (section 10.17.4-10.17.6).
 */
export function resolveBackground(background?: string | null): ResolvedBackground {
  const value = background?.trim();

  if (value && value in BACKGROUND_PRESETS) {
    return { className: "", style: { background: BACKGROUND_PRESETS[value] } };
  }

  if (value && CSS_VALUE_PREFIXES.some((prefix) => value.startsWith(prefix))) {
    const isImage = value.startsWith("url(");
    return {
      className: "",
      style: isImage
        ? { backgroundImage: value, backgroundSize: "cover", backgroundPosition: "center" }
        : { background: value },
    };
  }

  return { className: "bg-futuristic-fallback", style: {} };
}
