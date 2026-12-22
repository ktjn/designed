import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { TruncatedText } from "./truncated-text";

describe("TruncatedText", () => {
  it("renders the full text content and no tooltip when nothing overflows", () => {
    render(<TruncatedText>Short label</TruncatedText>);
    expect(screen.getByText("Short label")).toBeTruthy();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("applies the multi-line clamp attribute when lines is greater than 1", () => {
    render(<TruncatedText lines={3}>Multi-line label</TruncatedText>);
    expect(
      screen.getByText("Multi-line label").getAttribute("data-lines"),
    ).toBe("3");
  });

  it("merges inline style without losing --lines and clamps fractional or non-positive lines", () => {
    const { rerender } = render(
      <TruncatedText lines={2.9} style={{ color: "red" }}>
        Styled label
      </TruncatedText>,
    );
    const el = screen.getByText("Styled label");
    expect(el.getAttribute("data-lines")).toBe("2");
    expect(el.style.getPropertyValue("--lines")).toBe("2");
    expect(el.style.color).toBe("red");

    rerender(<TruncatedText lines={0}>Single line</TruncatedText>);
    const clamped = screen.getByText("Single line");
    expect(clamped.hasAttribute("data-lines")).toBe(false);
    expect(clamped.style.getPropertyValue("--lines")).toBe("");
  });

  it("remeasures on children change and adds tabIndex={0} when truncated with tooltip", () => {
    let overflowing = false;
    const scrollSpy = vi
      .spyOn(HTMLElement.prototype, "scrollWidth", "get")
      .mockImplementation(() => (overflowing ? 200 : 50));
    const clientSpy = vi
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockImplementation(() => 100);

    try {
      const { rerender } = render(<TruncatedText>Short</TruncatedText>);
      const el = screen.getByText("Short");
      expect(el.getAttribute("tabindex")).toBeNull();

      overflowing = true;
      act(() => {
        rerender(<TruncatedText>Much longer overflowing text</TruncatedText>);
      });
      expect(
        screen
          .getByText("Much longer overflowing text")
          .getAttribute("tabindex"),
      ).toBe("0");
    } finally {
      scrollSpy.mockRestore();
      clientSpy.mockRestore();
    }
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <TruncatedText>Accessible text</TruncatedText>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
