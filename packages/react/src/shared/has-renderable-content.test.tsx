import { describe, expect, it } from "vitest";
import { hasRenderableContent } from "./has-renderable-content.js";

describe("hasRenderableContent", () => {
  it("returns false for null, undefined, booleans, empty strings, and empty or non-renderable arrays", () => {
    expect(hasRenderableContent(null)).toBe(false);
    expect(hasRenderableContent(undefined)).toBe(false);
    expect(hasRenderableContent(false)).toBe(false);
    expect(hasRenderableContent(true)).toBe(false);
    expect(hasRenderableContent("")).toBe(false);
    expect(hasRenderableContent([])).toBe(false);
    expect(hasRenderableContent([null, undefined, false, true, ""])).toBe(
      false,
    );
    expect(hasRenderableContent([[null, ""], [false]])).toBe(false);
  });

  it("returns true for numbers including 0, non-empty strings, elements, and arrays with renderable content", () => {
    expect(hasRenderableContent(0)).toBe(true);
    expect(hasRenderableContent(42)).toBe(true);
    expect(hasRenderableContent("Error")).toBe(true);
    expect(hasRenderableContent(" ")).toBe(true);
    expect(hasRenderableContent(<span>Text</span>)).toBe(true);
    expect(hasRenderableContent([null, false, 0])).toBe(true);
    expect(
      hasRenderableContent(["", <strong key="req">Required</strong>]),
    ).toBe(true);
  });
});
