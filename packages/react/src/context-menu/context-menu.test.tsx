import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { ContextMenu } from "./context-menu.js";

describe("ContextMenu", () => {
  it("renders trigger area while keeping menu closed by default", () => {
    render(
      <ContextMenu>
        <ContextMenu.Trigger>Right-click area</ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item>Copy</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item>Delete</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>,
    );

    expect(screen.getByText("Right-click area")).toBeTruthy();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("has no axe violations in its closed state", async () => {
    const { container } = render(
      <ContextMenu>
        <ContextMenu.Trigger>Inspect target</ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item>Rename</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it("exposes rich compound sub-parts and data-slot on trigger", () => {
    render(
      <ContextMenu>
        <ContextMenu.Trigger data-testid="ctx-trigger">
          Canvas
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Group>
            <ContextMenu.GroupLabel>View</ContextMenu.GroupLabel>
            <ContextMenu.CheckboxItem defaultChecked>
              Grid <ContextMenu.Shortcut>G</ContextMenu.Shortcut>
            </ContextMenu.CheckboxItem>
          </ContextMenu.Group>
          <ContextMenu.Separator />
          <ContextMenu.RadioGroup defaultValue="100">
            <ContextMenu.RadioItem value="100">100%</ContextMenu.RadioItem>
          </ContextMenu.RadioGroup>
        </ContextMenu.Content>
      </ContextMenu>,
    );

    expect(screen.getByTestId("ctx-trigger").getAttribute("data-slot")).toBe(
      "context-menu-trigger",
    );
  });

  it("omits default trigger styles when a custom render element is supplied", () => {
    render(
      <ContextMenu>
        <ContextMenu.Trigger
          render={<section className="custom-zone">Zone</section>}
        />
        <ContextMenu.Content>
          <ContextMenu.Item>Copy</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>,
    );

    expect(screen.getByText("Zone").className).toBe("custom-zone");
  });

  it("does not leak a portal scope host when open is canceled via eventDetails.cancel()", () => {
    render(
      <div data-brand="editorial">
        <ContextMenu
          onOpenChange={(next, eventDetails) => {
            if (next) {
              eventDetails?.cancel();
            }
          }}
        >
          <ContextMenu.Trigger>Right-click area</ContextMenu.Trigger>
          <ContextMenu.Content>
            <ContextMenu.Item>Copy</ContextMenu.Item>
          </ContextMenu.Content>
        </ContextMenu>
      </div>,
    );

    fireEvent.contextMenu(screen.getByText("Right-click area"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(
      document.body.querySelector('[data-slot="portal-theme-scope"]'),
    ).toBeNull();
  });
});
