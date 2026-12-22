import { render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { ScrollArea } from "./scroll-area.js";

describe("ScrollArea", () => {
  const originalGetAnimations = Element.prototype.getAnimations;

  beforeAll(() => {
    if (typeof Element.prototype.getAnimations !== "function") {
      Element.prototype.getAnimations = () => [];
    }
  });

  afterAll(() => {
    Element.prototype.getAnimations = originalGetAnimations;
  });

  it("renders scrollable viewport with children and maxHeight", () => {
    const { container } = render(
      <ScrollArea maxHeight={160} aria-label="Changelog">
        <p>Version 1.0.0 released.</p>
      </ScrollArea>,
    );

    expect(screen.getByText("Version 1.0.0 released.")).toBeTruthy();
    const root = container.querySelector('[data-slot="scroll-area"]');
    const viewport = screen.getByRole("region", { name: "Changelog" });
    expect(viewport.getAttribute("data-slot")).toBe("scroll-area-viewport");
    expect(root?.hasAttribute("aria-label")).toBe(false);
    expect(viewport.getAttribute("tabindex")).not.toBe("0");
  });

  it("forwards aria-labelledby onto the viewport with role region", () => {
    const { container } = render(
      <>
        <h2 id="log-heading">Activity log</h2>
        <ScrollArea maxHeight={160} aria-labelledby="log-heading">
          <p>Event 1</p>
        </ScrollArea>
      </>,
    );

    const root = container.querySelector('[data-slot="scroll-area"]');
    const viewport = screen.getByRole("region", { name: "Activity log" });
    expect(viewport.getAttribute("data-slot")).toBe("scroll-area-viewport");
    expect(root?.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <ScrollArea orientation="both" maxHeight="12rem">
        <div>Scrollable content block</div>
      </ScrollArea>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
