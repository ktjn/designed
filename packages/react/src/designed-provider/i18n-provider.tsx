import { createContext, type ReactNode, useContext, useMemo } from "react";

export interface I18nMessages {
  close?: string;
  clear?: string;
  dismiss?: string;
  previousMonth?: string;
  nextMonth?: string;
  today?: string;
  openCalendar?: string;
  disabledDate?: string;
  empty?: string;
  remove?: string;
  getRemoveLabel?: (label: string) => string;
  locale?: string;
  showPassword?: string;
  hidePassword?: string;
  clearSearch?: string;
  moreActions?: string;
  suggestions?: string;
  confirm?: string;
  cancel?: string;
  help?: string;
  information?: string;
  copyCode?: string;
  copied?: string;
  copy?: string;
  copyFailed?: string;
  previous?: string;
  next?: string;
  pagination?: string;
  breadcrumb?: string;
  tableOfContents?: string;
  loading?: string;
  resizePanel?: string;
  toggleSidebar?: string;
  navigation?: string;
  expandRow?: string;
  collapseRow?: string;
  commandPalette?: string;
  commandPalettePlaceholder?: string;
  searchCommands?: string;
  colorPicker?: string;
  presetColors?: string;
  colorValue?: string;
  notifications?: string;
  decrease?: string;
  increase?: string;
  somethingWentWrong?: string;
  tryAgain?: string;
  chooseFiles?: string;
}

export const DEFAULT_I18N_MESSAGES: Required<Omit<I18nMessages, "locale">> = {
  close: "Close",
  clear: "Clear",
  dismiss: "Dismiss",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  today: "Today",
  openCalendar: "Open calendar",
  disabledDate: "Date unavailable",
  empty: "No results",
  remove: "Remove",
  getRemoveLabel: (label: string) => `Remove ${label}`,
  showPassword: "Show password",
  hidePassword: "Hide password",
  clearSearch: "Clear search",
  moreActions: "More actions",
  suggestions: "Suggestions",
  confirm: "Confirm",
  cancel: "Cancel",
  help: "Help",
  information: "Information",
  copyCode: "Copy code",
  copied: "Copied",
  copy: "Copy",
  copyFailed: "Copy failed",
  previous: "Previous",
  next: "Next",
  pagination: "Pagination",
  breadcrumb: "Breadcrumb",
  tableOfContents: "Table of contents",
  loading: "Loading",
  resizePanel: "Resize panel",
  toggleSidebar: "Toggle sidebar",
  navigation: "Navigation",
  expandRow: "Expand row",
  collapseRow: "Collapse row",
  commandPalette: "Command palette",
  commandPalettePlaceholder: "Type a command or search...",
  searchCommands: "Search commands",
  colorPicker: "Color picker",
  presetColors: "Preset colors",
  colorValue: "Color value",
  notifications: "Notifications",
  decrease: "Decrease",
  increase: "Increase",
  somethingWentWrong: "Something went wrong",
  tryAgain: "Try again",
  chooseFiles: "Choose files",
};

const I18nContext = createContext<I18nMessages>({});

function mergeDefinedMessages(
  parent: I18nMessages,
  overrides: I18nMessages,
): I18nMessages {
  const next: Record<string, unknown> = { ...parent };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) {
      next[key] = value;
    }
  }
  return next as I18nMessages;
}

export function useI18nMessages(): I18nMessages {
  return useContext(I18nContext);
}

export function I18nProvider({
  messages,
  children,
}: {
  messages: I18nMessages;
  children?: ReactNode;
}) {
  const parent = useI18nMessages();
  const merged = useMemo(
    () => mergeDefinedMessages(parent, messages),
    [parent, messages],
  );

  return <I18nContext.Provider value={merged}>{children}</I18nContext.Provider>;
}

export function useI18nMessage<K extends keyof Omit<I18nMessages, "locale">>(
  key: K,
  explicitValue: I18nMessages[K] | undefined,
  builtInDefault: NonNullable<I18nMessages[K]>,
): NonNullable<I18nMessages[K]> {
  const messages = useI18nMessages();
  return explicitValue ?? messages[key] ?? builtInDefault;
}

export function useLocale(): string | undefined {
  return useI18nMessages().locale;
}
