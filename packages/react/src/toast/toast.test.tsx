import type { IconProps } from "@ktjn/designed-icons";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { IconProvider } from "../designed-provider/icon-provider.js";
import { Toast, useToast } from "./toast";

function CustomCloseIcon(props: IconProps) {
  return <svg data-testid="custom-icon" {...props} />;
}

function ToastDemo({ onUndo }: { onUndo?: () => void }) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        toast.add({
          title: "Settings saved",
          description: "Your preferences have been updated.",
          variant: "success",
          action: onUndo ? { label: "Undo", onClick: onUndo } : undefined,
        })
      }
    >
      Show toast
    </button>
  );
}

function UpdateDemo() {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        const id = toast.add({ title: "Uploading..." });
        toast.update(id, { title: "Upload complete", variant: "success" });
      }}
    >
      Upload
    </button>
  );
}

function PromiseDemo() {
  const toast = useToast();
  return (
    <>
      <button
        type="button"
        onClick={() =>
          toast.promise(Promise.resolve("ok"), {
            loading: "Saving...",
            success: (result) => `Saved: ${result}`,
            error: "Save failed",
          })
        }
      >
        Save
      </button>
      <button
        type="button"
        onClick={() => {
          toast
            .promise(Promise.reject(new Error("nope")), {
              loading: "Saving...",
              success: "Saved",
              error: "Save failed",
            })
            .catch(() => {});
        }}
      >
        Save failing
      </button>
    </>
  );
}

function IconDemo() {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        toast.add({
          title: "Heads up",
          icon: <span data-testid="toast-icon">!</span>,
        })
      }
    >
      Notify
    </button>
  );
}

function UpdatePreserveDemo({ onAction }: { onAction: () => void }) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        const id = toast.add({
          title: "Uploading...",
          variant: "warning",
          icon: <span data-testid="preserved-icon">!</span>,
          action: { label: "Cancel", onClick: onAction },
        });
        toast.update(id, { title: "Still uploading..." });
      }}
    >
      Update preserving
    </button>
  );
}

function LimitDemo() {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        toast.add({ title: "First toast" });
        toast.add({ title: "Second toast" });
      }}
    >
      Add two
    </button>
  );
}

function ZeroTitleDemo() {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        toast.add({ title: 0, description: 0 });
      }}
    >
      Add zero
    </button>
  );
}

describe("Toast", () => {
  it("adds and dismisses toasts via useToast", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(
      <Toast.Provider>
        <ToastDemo onUndo={onUndo} />
      </Toast.Provider>,
    );

    await user.click(screen.getByRole("button", { name: "Show toast" }));
    expect(await screen.findByText("Settings saved")).toBeTruthy();
    expect(
      screen.getByText("Your preferences have been updated."),
    ).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(onUndo).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Settings saved")).toBeNull();
  });

  it("updates an existing toast in place via useToast().update", async () => {
    const user = userEvent.setup();
    render(
      <Toast.Provider>
        <UpdateDemo />
      </Toast.Provider>,
    );
    await user.click(screen.getByRole("button", { name: "Upload" }));
    expect(await screen.findByText("Upload complete")).toBeTruthy();
    expect(screen.queryByText("Uploading...")).toBeNull();
  });

  it("resolves useToast().promise through loading, success, and error states", async () => {
    const user = userEvent.setup();
    render(
      <Toast.Provider>
        <PromiseDemo />
      </Toast.Provider>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved: ok")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Save failing" }));
    expect(await screen.findByText("Save failed")).toBeTruthy();
  });

  it("renders a custom icon slot and respects the viewport position prop", async () => {
    const user = userEvent.setup();
    render(
      <Toast.Provider position="top-start">
        <IconDemo />
      </Toast.Provider>,
    );
    await user.click(screen.getByRole("button", { name: "Notify" }));
    await screen.findByText("Heads up");
    expect(screen.getByTestId("toast-icon")).toBeTruthy();
    expect(
      document
        .querySelector('[data-slot="toast-viewport"]')
        ?.getAttribute("data-position"),
    ).toBe("top-start");
  });

  it("has no automatically detectable accessibility violations", async () => {
    const user = userEvent.setup();
    render(
      <Toast.Provider>
        <ToastDemo />
      </Toast.Provider>,
    );
    await user.click(screen.getByRole("button", { name: "Show toast" }));
    await screen.findByText("Settings saved");
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("preserves existing variant, icon, and action when update omits them", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <Toast.Provider>
        <UpdatePreserveDemo onAction={onAction} />
      </Toast.Provider>,
    );

    await user.click(
      screen.getByRole("button", { name: "Update preserving" }),
    );
    expect(await screen.findByText("Still uploading...")).toBeTruthy();
    const toastEl = document.querySelector('[data-slot="toast"]');
    expect(toastEl?.getAttribute("data-type")).toBe("warning");
    expect(screen.getByTestId("preserved-icon")).toBeTruthy();
    const iconWrapper = document.querySelector('[data-slot="toast-icon"]');
    expect(iconWrapper?.getAttribute("aria-hidden")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("marks excess toasts beyond limit with data-limited and keeps viewport mounted with aria-label", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider messages={{ notifications: "Benachrichtigungen" }}>
        <Toast.Provider limit={1}>
          <LimitDemo />
        </Toast.Provider>
      </I18nProvider>,
    );

    const viewportBefore = document.querySelector(
      '[data-slot="toast-viewport"]',
    );
    expect(viewportBefore).toBeTruthy();
    expect(viewportBefore?.getAttribute("aria-label")).toBe(
      "Benachrichtigungen",
    );

    await user.click(screen.getByRole("button", { name: "Add two" }));
    expect(await screen.findByText("Second toast")).toBeTruthy();
    const viewportAfter = document.querySelector(
      '[data-slot="toast-viewport"]',
    );
    expect(viewportAfter).toBe(viewportBefore);

    const toasts = Array.from(document.querySelectorAll('[data-slot="toast"]'));
    expect(toasts.some((el) => el.hasAttribute("data-limited"))).toBe(true);
  });

  it("renders numeric 0 title and description and marks promise errors with data-type error", async () => {
    const user = userEvent.setup();
    render(
      <Toast.Provider>
        <ZeroTitleDemo />
        <PromiseDemo />
      </Toast.Provider>,
    );

    await user.click(screen.getByRole("button", { name: "Add zero" }));
    expect(await screen.findByText("0", { selector: '[data-slot="toast-title"]' })).toBeTruthy();
    expect(
      screen.getByText("0", { selector: '[data-slot="toast-description"]' }),
    ).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Save failing" }));
    const errorTitle = await screen.findByText("Save failed");
    expect(
      errorTitle.closest('[data-slot="toast"]')?.getAttribute("data-type"),
    ).toBe("error");
  });

  it("renders the overridden close icon from IconProvider", async () => {
    const user = userEvent.setup();
    render(
      <IconProvider overrides={{ close: CustomCloseIcon }}>
        <Toast.Provider>
          <ToastDemo />
        </Toast.Provider>
      </IconProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Show toast" }));
    await screen.findByText("Settings saved");
    expect(screen.getByTestId("custom-icon")).toBeTruthy();
  });

  it("uses the dismiss label from I18nProvider but lets an explicit prop win", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <I18nProvider messages={{ dismiss: "Fermer" }}>
        <Toast.Provider>
          <ToastDemo />
        </Toast.Provider>
      </I18nProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Show toast" }));
    await screen.findByText("Settings saved");
    expect(screen.getByRole("button", { name: "Fermer" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Fermer" }));

    rerender(
      <I18nProvider messages={{ dismiss: "Fermer" }}>
        <Toast.Provider dismissLabel="Close toast">
          <ToastDemo />
        </Toast.Provider>
      </I18nProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Show toast" }));
    await screen.findByText("Settings saved");
    expect(screen.getByRole("button", { name: "Close toast" })).toBeTruthy();
  });
});
