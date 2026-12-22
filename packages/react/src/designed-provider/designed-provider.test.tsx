import type { IconProps } from "@ktjn/designed-icons";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ScrollArea } from "../scroll-area/scroll-area.js";
import { DesignedProvider } from "./designed-provider.js";
import {
  type I18nMessages,
  useI18nMessage,
  useI18nMessages,
  useLocale,
} from "./i18n-provider.js";
import {
  type IconOverrides,
  useIconOverride,
  useIconOverrides,
} from "./icon-provider.js";

function DefaultIcon(props: IconProps) {
  return <svg data-testid="default-icon" {...props} />;
}

function OverrideIcon(props: IconProps) {
  return <svg data-testid="override-icon" {...props} />;
}

function AllInOneConsumer() {
  const Icon = useIconOverride("close", DefaultIcon);
  const closeLabel = useI18nMessage("close", undefined, "Close");
  const locale = useLocale();
  return (
    <>
      <Icon aria-hidden />
      <span data-testid="label">{closeLabel}</span>
      <span data-testid="locale">{locale ?? "undefined"}</span>
    </>
  );
}

function ContextSpy({
  onRead,
}: {
  onRead: (messages: I18nMessages, icons: IconOverrides) => void;
}) {
  onRead(useI18nMessages(), useIconOverrides());
  return null;
}

afterEach(() => {
  for (const style of document.head.querySelectorAll("style")) {
    style.remove();
  }
});

describe("DesignedProvider", () => {
  it("propagates icon overrides, message overrides, and locale to a descendant consuming all three hooks", () => {
    render(
      <DesignedProvider
        icons={{ close: OverrideIcon }}
        messages={{ close: "Fermer" }}
        locale="fr-FR"
      >
        <AllInOneConsumer />
      </DesignedProvider>,
    );

    expect(screen.getByTestId("override-icon")).toBeTruthy();
    expect(screen.getByTestId("label").textContent).toBe("Fermer");
    expect(screen.getByTestId("locale").textContent).toBe("fr-FR");
  });

  it("falls back to built-in defaults when no icons/messages/locale are supplied", () => {
    render(
      <DesignedProvider>
        <AllInOneConsumer />
      </DesignedProvider>,
    );

    expect(screen.getByTestId("default-icon")).toBeTruthy();
    expect(screen.getByTestId("label").textContent).toBe("Close");
    expect(screen.getByTestId("locale").textContent).toBe("undefined");
  });

  it("preserves parent disableCspStyleElements when a nested DesignedProvider omits CSP props", () => {
    render(
      <DesignedProvider disableCspStyleElements>
        <DesignedProvider locale="de-DE">
          <ScrollArea>Content</ScrollArea>
        </DesignedProvider>
      </DesignedProvider>,
    );

    expect(document.head.querySelector("style")).toBeNull();
  });

  it("preserves parent CSPProvider nonce when a nested DesignedProvider omits CSP props", () => {
    render(
      <DesignedProvider cspNonce="parent-nonce">
        <DesignedProvider messages={{ close: "Fermer" }}>
          <ScrollArea>Content</ScrollArea>
        </DesignedProvider>
      </DesignedProvider>,
    );

    const styleElement = document.head.querySelector("style");
    expect(styleElement).not.toBeNull();
    expect(styleElement?.getAttribute("nonce")).toBe("parent-nonce");
  });

  it("keeps icon and message context references stable across parent re-renders", () => {
    const seenMessages: I18nMessages[] = [];
    const seenIcons: IconOverrides[] = [];

    const handleRead = (messages: I18nMessages, icons: IconOverrides) => {
      seenMessages.push(messages);
      seenIcons.push(icons);
    };

    const { rerender } = render(
      <DesignedProvider locale="en-US">
        <ContextSpy onRead={handleRead} />
      </DesignedProvider>,
    );

    rerender(
      <DesignedProvider locale="en-US">
        <ContextSpy onRead={handleRead} />
      </DesignedProvider>,
    );

    expect(seenMessages).toHaveLength(2);
    expect(seenMessages[0]).toBe(seenMessages[1]);
    expect(seenIcons).toHaveLength(2);
    expect(seenIcons[0]).toBe(seenIcons[1]);
  });
});
