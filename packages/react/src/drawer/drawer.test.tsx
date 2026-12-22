import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button/button";
import { DirectionProvider } from "../direction-provider/direction-provider";
import { Drawer } from "./drawer";

function FocusManagedDrawer() {
  const initialRef = useRef<HTMLButtonElement>(null);
  const finalRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Drawer>
        <Drawer.Trigger>Open drawer</Drawer.Trigger>
        <Drawer.Content initialFocus={initialRef} finalFocus={finalRef}>
          <Drawer.Title>Filters</Drawer.Title>
          <Button>Reset</Button>
          <Button ref={initialRef}>Apply</Button>
          <Drawer.Close>Done</Drawer.Close>
        </Drawer.Content>
      </Drawer>
      <Button ref={finalRef}>After drawer</Button>
    </>
  );
}

function ControlledDrawer() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open controlled</Button>
      <Drawer open={open} onOpenChange={setOpen}>
        <Drawer.Content>
          <Drawer.Title>Controlled</Drawer.Title>
          <Drawer.Close>Done</Drawer.Close>
        </Drawer.Content>
      </Drawer>
    </>
  );
}

function BasicDrawer({ side }: { side?: "right" | "left" | "bottom" }) {
  return (
    <Drawer>
      <Drawer.Trigger>Open drawer</Drawer.Trigger>
      <Drawer.Content side={side}>
        <Drawer.Title>Filters</Drawer.Title>
        <Drawer.Description>Refine search results.</Drawer.Description>
        <Drawer.Close>Done</Drawer.Close>
      </Drawer.Content>
    </Drawer>
  );
}

describe("Drawer", () => {
  it("opens on trigger click and closes via close button", async () => {
    const user = userEvent.setup();
    render(<BasicDrawer />);

    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open drawer" }));

    const dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog).toBeTruthy();
    expect(screen.getByText("Refine search results.")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("supports left and bottom sides", async () => {
    const user = userEvent.setup();
    render(<BasicDrawer side="bottom" />);

    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    const dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog.getAttribute("data-side")).toBe("bottom");
  });

  it("moves initialFocus and finalFocus to caller-provided refs", async () => {
    const user = userEvent.setup();
    render(<FocusManagedDrawer />);

    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    await screen.findByRole("dialog", { name: "Filters" });
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Apply" }),
      );
    });

    await user.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "After drawer" }),
      );
    });
  });

  it("hides the corner close button when showCloseButton is false", async () => {
    const user = userEvent.setup();
    render(
      <Drawer>
        <Drawer.Trigger>Open drawer</Drawer.Trigger>
        <Drawer.Content showCloseButton={false}>
          <Drawer.Title>Filters</Drawer.Title>
          <Drawer.Close>Done</Drawer.Close>
        </Drawer.Content>
      </Drawer>,
    );
    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    await screen.findByRole("dialog", { name: "Filters" });
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();
  });

  it("calls onOpenChangeComplete after the open transition finishes", async () => {
    const user = userEvent.setup();
    const onOpenChangeComplete = vi.fn();
    render(
      <Drawer onOpenChangeComplete={onOpenChangeComplete}>
        <Drawer.Trigger>Open drawer</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Title>Filters</Drawer.Title>
        </Drawer.Content>
      </Drawer>,
    );
    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    await screen.findByRole("dialog", { name: "Filters" });
    await waitFor(() => {
      expect(onOpenChangeComplete).toHaveBeenCalledWith(true);
    });
  });

  it("has no automatically detectable accessibility violations when open", async () => {
    const user = userEvent.setup();
    render(<BasicDrawer />);
    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    await screen.findByRole("dialog", { name: "Filters" });
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("synchronizes Drawer.Content side with Root swipeDirection", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<BasicDrawer side="left" />);
    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    let dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog.getAttribute("data-side")).toBe("left");
    expect(dialog.getAttribute("data-swipe-direction")).toBe("left");

    rerender(<BasicDrawer side="bottom" />);
    dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog.getAttribute("data-side")).toBe("bottom");
    expect(dialog.getAttribute("data-swipe-direction")).toBe("down");
  });

  it("flips horizontal swipeDirection in RTL to match logical edge docking", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <DirectionProvider direction="rtl">
        <BasicDrawer side="right" />
      </DirectionProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    let dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog.getAttribute("data-side")).toBe("right");
    expect(dialog.getAttribute("data-swipe-direction")).toBe("left");

    rerender(
      <DirectionProvider direction="rtl">
        <BasicDrawer side="left" />
      </DirectionProvider>,
    );
    dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog.getAttribute("data-side")).toBe("left");
    expect(dialog.getAttribute("data-swipe-direction")).toBe("right");

    rerender(
      <DirectionProvider direction="rtl">
        <BasicDrawer side="bottom" />
      </DirectionProvider>,
    );
    dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(dialog.getAttribute("data-swipe-direction")).toBe("down");
  });

  it("supports controlled open state", async () => {
    const user = userEvent.setup();

    render(<ControlledDrawer />);
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open controlled" }));
    expect(
      await screen.findByRole("dialog", { name: "Controlled" }),
    ).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("does not leak a portal scope host when open is canceled via eventDetails.cancel()", async () => {
    const user = userEvent.setup();
    render(
      <div data-brand="editorial">
        <Drawer
          onOpenChange={(next, eventDetails) => {
            if (next) {
              eventDetails?.cancel();
            }
          }}
        >
          <Drawer.Trigger>Open drawer</Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Title>Filters</Drawer.Title>
          </Drawer.Content>
        </Drawer>
      </div>,
    );

    await user.click(screen.getByRole("button", { name: "Open drawer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      document.body.querySelector('[data-slot="portal-theme-scope"]'),
    ).toBeNull();
  });

  it("forwards nativeButton={false} on Trigger and Close", async () => {
    const user = userEvent.setup();
    render(
      <Drawer>
        <Drawer.Trigger
          nativeButton={false}
          render={
            // biome-ignore lint/a11y/useSemanticElements: tests custom non-button render target
            <span role="button" tabIndex={0}>
              Open span
            </span>
          }
        />
        <Drawer.Content showCloseButton={false}>
          <Drawer.Title>Custom</Drawer.Title>
          <Drawer.Close
            nativeButton={false}
            render={
              // biome-ignore lint/a11y/useSemanticElements: tests custom non-button render target
              <span role="button" tabIndex={0}>
                Close span
              </span>
            }
          />
        </Drawer.Content>
      </Drawer>,
    );

    await user.click(screen.getByRole("button", { name: "Open span" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Close span" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });
});
