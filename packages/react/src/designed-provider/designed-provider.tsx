import { type ReactNode, useMemo } from "react";
import { CSPProvider } from "./csp-provider.js";
import { type I18nMessages, I18nProvider } from "./i18n-provider.js";
import { type IconOverrides, IconProvider } from "./icon-provider.js";

const EMPTY_ICONS: IconOverrides = {};
const EMPTY_MESSAGES: I18nMessages = {};

export interface DesignedProviderProps {
  icons?: IconOverrides;
  messages?: I18nMessages;
  locale?: string;
  cspNonce?: string;
  disableCspStyleElements?: boolean;
  children?: ReactNode;
}

export function DesignedProvider({
  icons,
  messages,
  locale,
  cspNonce,
  disableCspStyleElements,
  children,
}: DesignedProviderProps) {
  const resolvedMessages = useMemo(
    () => (locale ? { ...messages, locale } : (messages ?? EMPTY_MESSAGES)),
    [messages, locale],
  );

  const content = (
    <IconProvider overrides={icons ?? EMPTY_ICONS}>
      <I18nProvider messages={resolvedMessages}>{children}</I18nProvider>
    </IconProvider>
  );

  if (cspNonce !== undefined || disableCspStyleElements !== undefined) {
    return (
      <CSPProvider
        nonce={cspNonce}
        disableStyleElements={disableCspStyleElements}
      >
        {content}
      </CSPProvider>
    );
  }

  return content;
}
