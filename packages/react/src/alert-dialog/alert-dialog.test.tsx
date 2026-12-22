import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button/button";
import { AlertDialog } from "./alert-dialog";

function DestructiveAlertDialog() {
  return (
    <AlertDialog>
      <AlertDialog.Trigger>Delete account</AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Title>Delete your account?</AlertDialog.Title>
        <AlertDialog.Description>
          This cannot be undone.
        </AlertDialog.Description>
        <AlertDialog.Close>Cancel</AlertDialog.Close>
      </AlertDialog.Content>
    </AlertDialog>
  );
}

function FocusManagedAlertDialog() {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <AlertDialog>
        <AlertDialog.Trigger>Delete account</AlertDialog.Trigger>
        <AlertDialog.Content initialFocus={cancelRef} finalFocus={returnRef}>
          <AlertDialog.Title>Delete your account?</AlertDialog.Title>
          <Button variant="danger">Confirm delete</Button>
          <AlertDialog.Close render={<Button ref={cancelRef}>Cancel</Button>} />
        </AlertDialog.Content>
      </AlertDialog>
      <Button ref={returnRef}>After close</Button>
    </>
  );
}

describe("AlertDialog", () => {
  it("opens with role alertdialog, not the plain dialog role", async () => {
    const user = userEvent.setup();
    render(<DestructiveAlertDialog />);
    await user.click(screen.getByRole("button", { name: "Delete account" }));
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
  });

  it("does not close on an outside press (alert dialogs require an explicit in-dialog choice)", async () => {
    const user = userEvent.setup();
    render(<DestructiveAlertDialog />);
    await user.click(screen.getByRole("button", { name: "Delete account" }));
    await screen.findByRole("alertdialog");

    await user.click(document.body);

    // Give any (incorrect) close animation a chance to complete before asserting.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole("alertdialog")).toBeTruthy();
  });

  it("closes via an explicit action (Cancel)", async () => {
    const user = userEvent.setup();
    render(<DestructiveAlertDialog />);
    await user.click(screen.getByRole("button", { name: "Delete account" }));
    await screen.findByRole("alertdialog");

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });

  it("moves initialFocus and finalFocus to caller-provided refs", async () => {
    const user = userEvent.setup();
    render(<FocusManagedAlertDialog />);
    await user.click(screen.getByRole("button", { name: "Delete account" }));
    await screen.findByRole("alertdialog");
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Cancel" }),
      );
    });

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "After close" }),
      );
    });
  });

  it("has no automatically detectable accessibility violations while open", async () => {
    const user = userEvent.setup();
    render(<DestructiveAlertDialog />);
    await user.click(screen.getByRole("button", { name: "Delete account" }));
    await screen.findByRole("alertdialog");
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("does not leak a portal scope host when open is canceled via eventDetails.cancel()", async () => {
    const user = userEvent.setup();
    render(
      <div data-brand="editorial">
        <AlertDialog
          onOpenChange={(next, eventDetails) => {
            if (next) {
              eventDetails?.cancel();
            }
          }}
        >
          <AlertDialog.Trigger>Delete account</AlertDialog.Trigger>
          <AlertDialog.Content>
            <AlertDialog.Title>Delete your account?</AlertDialog.Title>
          </AlertDialog.Content>
        </AlertDialog>
      </div>,
    );

    await user.click(screen.getByRole("button", { name: "Delete account" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(
      document.body.querySelector('[data-slot="portal-theme-scope"]'),
    ).toBeNull();
  });

  it("forwards nativeButton={false} on Trigger and Close", async () => {
    const user = userEvent.setup();
    render(
      <AlertDialog>
        <AlertDialog.Trigger
          nativeButton={false}
          render={
            // biome-ignore lint/a11y/useSemanticElements: tests custom non-button render target
            <span role="button" tabIndex={0}>
              Open alert
            </span>
          }
        />
        <AlertDialog.Content>
          <AlertDialog.Title>Confirm action</AlertDialog.Title>
          <AlertDialog.Close
            nativeButton={false}
            render={
              // biome-ignore lint/a11y/useSemanticElements: tests custom non-button render target
              <span role="button" tabIndex={0}>
                Dismiss alert
              </span>
            }
          />
        </AlertDialog.Content>
      </AlertDialog>,
    );

    await user.click(screen.getByRole("button", { name: "Open alert" }));
    expect(await screen.findByRole("alertdialog")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Dismiss alert" }));
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });
});
