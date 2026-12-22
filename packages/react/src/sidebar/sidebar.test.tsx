import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { Sidebar, useSidebar } from "./sidebar.js";

describe("Sidebar", () => {
  it("toggles collapsed state via Sidebar.Trigger and notifies onOpenChange", () => {
    const onOpenChange = vi.fn();
    render(
      <Sidebar.Provider defaultOpen onOpenChange={onOpenChange}>
        <Sidebar aria-label="Primary navigation">
          <Sidebar.Header>Workspace</Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.GroupLabel>General</Sidebar.GroupLabel>
              <Sidebar.Item href="#overview" active>
                Overview
              </Sidebar.Item>
              <Sidebar.Item href="#settings">Settings</Sidebar.Item>
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Footer>v1.0</Sidebar.Footer>
        </Sidebar>
        <Sidebar.Inset>
          <Sidebar.Trigger />
          <main>Dashboard content</main>
        </Sidebar.Inset>
      </Sidebar.Provider>,
    );

    const aside = screen.getByRole("complementary", {
      name: "Primary navigation",
    });
    expect(aside.getAttribute("data-slot")).toBe("sidebar");
    expect(aside.getAttribute("data-state")).toBe("expanded");

    const activeLink = screen.getByRole("link", { name: "Overview" });
    expect(activeLink.getAttribute("aria-current")).toBe("page");

    const trigger = screen.getByRole("button", { name: "Toggle sidebar" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(aside.id);
    expect(aside.id).toBeTruthy();
    fireEvent.click(trigger);

    expect(aside.getAttribute("data-state")).toBe("collapsed");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("opens mobile drawer via Sidebar.Trigger mobile without duplicating live content and passes axe", async () => {
    render(
      <I18nProvider
        messages={{
          toggleSidebar: "Seitenleiste umschalten",
          navigation: "Navigation DE",
        }}
      >
        <Sidebar.Provider>
          <Sidebar aria-label="App sidebar">
            <Sidebar.Content aria-label="Main menu">
              <Sidebar.Group>
                <Sidebar.GroupLabel>Menu</Sidebar.GroupLabel>
                <Sidebar.Item onClick={() => {}}>Projects</Sidebar.Item>
              </Sidebar.Group>
            </Sidebar.Content>
          </Sidebar>
          <Sidebar.Inset>
            <Sidebar.Trigger mobile />
            <div>Content</div>
          </Sidebar.Inset>
        </Sidebar.Provider>
      </I18nProvider>,
    );

    const mobileTrigger = screen.getByRole("button", {
      name: "Seitenleiste umschalten",
    });
    expect(mobileTrigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getAllByRole("navigation", { name: "Main menu" })).toHaveLength(
      1,
    );

    fireEvent.click(mobileTrigger);
    expect(mobileTrigger.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByRole("dialog", { name: "Navigation DE" }),
    ).toBeTruthy();
    expect(screen.getAllByRole("navigation", { name: "Main menu" })).toHaveLength(
      1,
    );
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("honors disabled on href and render items and respects defaultPrevented on Sidebar.Trigger", () => {
    const onLinkClick = vi.fn();
    const onRenderClick = vi.fn();
    const onRenderCapture = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <Sidebar.Provider defaultOpen onOpenChange={onOpenChange}>
        <Sidebar aria-label="Nav">
          <Sidebar.Content>
            <Sidebar.Item href="#disabled" disabled onClick={onLinkClick}>
              Disabled link
            </Sidebar.Item>
            <Sidebar.Item
              render={<a href="#custom" />}
              disabled
              onClick={onRenderClick}
              onClickCapture={onRenderCapture}
            >
              Disabled custom
            </Sidebar.Item>
          </Sidebar.Content>
        </Sidebar>
        <Sidebar.Inset>
          <Sidebar.Trigger
            onClick={(event) => {
              event.preventDefault();
            }}
          />
        </Sidebar.Inset>
      </Sidebar.Provider>,
    );

    const disabledLink = screen.getByText("Disabled link").closest("a");
    expect(disabledLink?.hasAttribute("href")).toBe(false);
    expect(disabledLink?.getAttribute("aria-disabled")).toBe("true");
    expect(disabledLink?.getAttribute("tabindex")).toBe("-1");
    if (disabledLink) {
      fireEvent.click(disabledLink);
    }
    expect(onLinkClick).not.toHaveBeenCalled();

    const disabledCustom = screen.getByText("Disabled custom").closest("a");
    expect(disabledCustom?.hasAttribute("href")).toBe(false);
    expect(disabledCustom?.getAttribute("aria-disabled")).toBe("true");
    expect(disabledCustom?.getAttribute("tabindex")).toBe("-1");
    if (disabledCustom) {
      fireEvent.click(disabledCustom);
    }
    expect(onRenderClick).not.toHaveBeenCalled();
    expect(onRenderCapture).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("throws when useSidebar is called outside Sidebar.Provider", () => {
    function Broken() {
      useSidebar();
      return null;
    }

    expect(() => render(<Broken />)).toThrow(
      "useSidebar must be used within Sidebar.Provider",
    );
  });
});
