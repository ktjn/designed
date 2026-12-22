import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  cloneElement,
  createContext,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
} from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button/button";
import { I18nProvider } from "../designed-provider/i18n-provider.js";

const MockPopoverContext = createContext<{
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  titleId: string;
  descriptionId: string;
}>({ open: false, titleId: "", descriptionId: "" });

vi.mock("../popover/popover.js", () => {
  function Root({
    open,
    onOpenChange,
    children,
  }: {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: ReactNode;
  }) {
    const titleId = useId();
    const descriptionId = useId();
    return (
      <MockPopoverContext.Provider
        value={{ open: Boolean(open), onOpenChange, titleId, descriptionId }}
      >
        {children}
      </MockPopoverContext.Provider>
    );
  }

  function Trigger({ render: renderEl }: { render?: ReactElement }) {
    const { open, onOpenChange } = useContext(MockPopoverContext);
    if (!renderEl) return null;
    return cloneElement(
      renderEl as ReactElement<{ onClick?: () => void }>,
      {
        onClick: () => onOpenChange?.(!open),
      },
    );
  }

  function Content({
    children,
    ...rest
  }: HTMLAttributes<HTMLDivElement> & { children?: ReactNode }) {
    const { open, titleId, descriptionId } = useContext(MockPopoverContext);
    if (!open) return null;
    return (
      <div
        role="dialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        {...rest}
      >
        {children}
      </div>
    );
  }

  function Title({
    children,
    ...rest
  }: HTMLAttributes<HTMLHeadingElement> & { children?: ReactNode }) {
    const { titleId } = useContext(MockPopoverContext);
    return (
      <h2 id={titleId} {...rest}>
        {children}
      </h2>
    );
  }

  function Description({
    children,
    ...rest
  }: HTMLAttributes<HTMLParagraphElement> & { children?: ReactNode }) {
    const { descriptionId } = useContext(MockPopoverContext);
    return (
      <p id={descriptionId} {...rest}>
        {children}
      </p>
    );
  }

  return {
    Popover: Object.assign(Root, {
      Trigger,
      Content,
      Title,
      Description,
    }),
  };
});

import { Popconfirm } from "./popconfirm";

describe("Popconfirm async & i18n behavior", () => {
  it("uses I18nProvider messages for confirm and cancel labels", () => {
    render(
      <I18nProvider messages={{ confirm: "Bestätigen", cancel: "Abbrechen" }}>
        <Popconfirm title="Löschen?" defaultOpen>
          <Button>Delete</Button>
        </Popconfirm>
      </I18nProvider>,
    );

    expect(screen.getByRole("button", { name: "Bestätigen" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Abbrechen" })).toBeTruthy();
  });

  it("calls onConfirmError, resets pending, and keeps popover open when async onConfirm rejects", async () => {
    const boom = new Error("network failed");
    const onConfirmError = vi.fn();
    let rejectPromise!: (reason?: unknown) => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectPromise = reject;
        }),
    );

    render(
      <Popconfirm
        title="Delete record?"
        defaultOpen
        onConfirm={onConfirm}
        onConfirmError={onConfirmError}
      >
        <Button>Delete</Button>
      </Popconfirm>,
    );

    const confirmBtn = screen.getByRole("button", { name: "Confirm" });
    const cancelBtn = screen.getByRole("button", { name: "Cancel" });
    fireEvent.click(confirmBtn);
    expect((cancelBtn as HTMLButtonElement).disabled).toBe(true);

    await act(async () => {
      rejectPromise(boom);
    });

    expect(onConfirmError).toHaveBeenCalledExactlyOnceWith(boom);
    expect((cancelBtn as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("does not call onOpenChange(false) when closed externally while async onConfirm is pending", async () => {
    let resolvePromise!: () => void;
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolvePromise = resolve;
        }),
    );

    const { rerender } = render(
      <Popconfirm
        title="Delete record?"
        open
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      >
        <Button>Delete</Button>
      </Popconfirm>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    rerender(
      <Popconfirm
        title="Delete record?"
        open={false}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      >
        <Button>Delete</Button>
      </Popconfirm>,
    );

    await act(async () => {
      resolvePromise();
    });

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
