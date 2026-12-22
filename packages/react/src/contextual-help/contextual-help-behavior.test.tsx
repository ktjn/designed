import { render, screen } from "@testing-library/react";
import {
  cloneElement,
  createContext,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useState,
} from "react";
import { describe, expect, it, vi } from "vitest";

const MockPopoverContext = createContext<{
  open: boolean;
  titleId: string;
  descriptionId: string | undefined;
  registerDescription: (id: string) => () => void;
}>({
  open: false,
  titleId: "",
  descriptionId: undefined,
  registerDescription: () => () => {},
});

vi.mock("../popover/popover.js", () => {
  function Root({
    open,
    defaultOpen,
    children,
  }: {
    open?: boolean;
    defaultOpen?: boolean;
    children?: ReactNode;
  }) {
    const titleId = useId();
    const [descriptionId, setDescriptionId] = useState<string | undefined>(
      undefined,
    );
    const registerDescription = (id: string) => {
      setDescriptionId(id);
      return () => setDescriptionId(undefined);
    };
    return (
      <MockPopoverContext.Provider
        value={{
          open: Boolean(open ?? defaultOpen),
          titleId,
          descriptionId,
          registerDescription,
        }}
      >
        {children}
      </MockPopoverContext.Provider>
    );
  }

  function Trigger({
    render: renderEl,
    children,
  }: {
    render?: ReactElement;
    children?: ReactNode;
  }) {
    if (!renderEl) return null;
    return cloneElement(renderEl, undefined, children);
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
    render: renderEl,
    children,
    ...rest
  }: HTMLAttributes<HTMLParagraphElement> & {
    render?: ReactElement;
    children?: ReactNode;
  }) {
    const generatedId = useId();
    const { registerDescription } = useContext(MockPopoverContext);
    useEffect(
      () => registerDescription(generatedId),
      [generatedId, registerDescription],
    );
    if (renderEl) {
      return cloneElement(
        renderEl as ReactElement<Record<string, unknown>>,
        { id: generatedId },
        children,
      );
    }
    return (
      <p id={generatedId} {...rest}>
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

import { ContextualHelp } from "./contextual-help";

describe("ContextualHelp open semantics", () => {
  it("renders body through Popover.Description so the dialog has aria-describedby", () => {
    render(
      <ContextualHelp heading="API rate limits" defaultOpen>
        Standard plans allow 1,000 requests per minute.
      </ContextualHelp>,
    );

    const dialog = screen.getByRole("dialog");
    const describedBy = dialog.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    const body = document.getElementById(describedBy ?? "");
    expect(body?.tagName).toBe("DIV");
    expect(body?.getAttribute("data-slot")).toBe("contextual-help-body");
    expect(body?.textContent).toBe(
      "Standard plans allow 1,000 requests per minute.",
    );
  });
});
