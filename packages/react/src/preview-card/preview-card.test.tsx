import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PreviewCard } from "./preview-card.js";

describe("PreviewCard", () => {
  it("renders trigger link while keeping preview closed by default", () => {
    render(
      <PreviewCard>
        <PreviewCard.Trigger href="https://example.com">
          Design system docs
        </PreviewCard.Trigger>
        <PreviewCard.Content>
          Tokens, icons, and accessible React primitives.
        </PreviewCard.Content>
      </PreviewCard>,
    );

    const link = screen.getByRole("link", { name: "Design system docs" });
    expect(link.getAttribute("href")).toBe("https://example.com");
    expect(
      screen.queryByText("Tokens, icons, and accessible React primitives."),
    ).toBeNull();
  });

  it("has no axe violations in its closed state", async () => {
    const { container } = render(
      <PreviewCard>
        <PreviewCard.Trigger href="https://example.com">
          Profile
        </PreviewCard.Trigger>
        <PreviewCard.Content>Maintainer profile summary.</PreviewCard.Content>
      </PreviewCard>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it("omits default trigger styles when a custom render element is supplied", () => {
    render(
      <PreviewCard>
        <PreviewCard.Trigger
          render={
            <a href="https://example.com" className="custom-link">
              Custom link
            </a>
          }
        />
        <PreviewCard.Content>Summary</PreviewCard.Content>
      </PreviewCard>,
    );

    const link = screen.getByRole("link", { name: "Custom link" });
    expect(link.className).toBe("custom-link");
  });

  it("does not leak a portal scope host when open is canceled via eventDetails.cancel()", () => {
    render(
      <div data-brand="editorial">
        <PreviewCard
          onOpenChange={(next, eventDetails) => {
            if (next) {
              eventDetails?.cancel();
            }
          }}
        >
          <PreviewCard.Trigger href="https://example.com" delay={0}>
            Profile
          </PreviewCard.Trigger>
          <PreviewCard.Content>Summary</PreviewCard.Content>
        </PreviewCard>
      </div>,
    );

    fireEvent.focus(screen.getByRole("link", { name: "Profile" }));
    expect(screen.queryByText("Summary")).toBeNull();
    expect(
      document.body.querySelector('[data-slot="portal-theme-scope"]'),
    ).toBeNull();
  });
});
