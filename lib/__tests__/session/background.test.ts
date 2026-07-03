import { describe, it, expect } from "vitest";
import { resolveBackground, BACKGROUND_PRESETS } from "@/lib/session/background";

describe("resolveBackground", () => {
  it("applies a known preset as an inline background style", () => {
    const { className, style } = resolveBackground("gradient-purple");
    expect(className).toBe("");
    expect(style.background).toBe(BACKGROUND_PRESETS["gradient-purple"]);
  });

  it("passes a raw gradient value through as a style", () => {
    const value = "linear-gradient(90deg, #000, #fff)";
    const { className, style } = resolveBackground(value);
    expect(className).toBe("");
    expect(style.background).toBe(value);
  });

  it("passes a hex color through as a style", () => {
    const { style } = resolveBackground("#123456");
    expect(style.background).toBe("#123456");
  });

  it("treats url(...) values as a cover background image", () => {
    const { style } = resolveBackground("url(/bg.png)");
    expect(style.backgroundImage).toBe("url(/bg.png)");
    expect(style.backgroundSize).toBe("cover");
  });

  it("falls back to the futuristic gradient class for unknown values", () => {
    const { className, style } = resolveBackground("mystery");
    expect(className).toBe("bg-futuristic-fallback");
    expect(style).toEqual({});
  });

  it("falls back for null/undefined/empty", () => {
    expect(resolveBackground(undefined).className).toBe("bg-futuristic-fallback");
    expect(resolveBackground(null).className).toBe("bg-futuristic-fallback");
    expect(resolveBackground("   ").className).toBe("bg-futuristic-fallback");
  });
});
