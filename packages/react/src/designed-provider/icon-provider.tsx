import type { IconProps } from "@ktjn/designed-icons";
import {
  type ComponentType,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
} from "react";

export type IconKey =
  | "close"
  | "search"
  | "chevronLeft"
  | "chevronRight"
  | "chevronDown"
  | "check"
  | "calendar"
  | "copy"
  | "upload"
  | "eye"
  | "eyeOff"
  | "minus"
  | "plus"
  | "gripVertical"
  | "arrowUp"
  | "arrowDown"
  | "info"
  | "sort"
  | "alertCircle"
  | "alertTriangle";

export type IconOverrides = Partial<Record<IconKey, ComponentType<IconProps>>>;

const IconContext = createContext<IconOverrides>({});

function mergeDefinedIcons(
  parent: IconOverrides,
  overrides: IconOverrides,
): IconOverrides {
  const next: Record<string, unknown> = { ...parent };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) {
      next[key] = value;
    }
  }
  return next as IconOverrides;
}

export function useIconOverrides(): IconOverrides {
  return useContext(IconContext);
}

export function IconProvider({
  overrides,
  children,
}: {
  overrides: IconOverrides;
  children?: ReactNode;
}) {
  const parent = useIconOverrides();
  const merged = useMemo(
    () => mergeDefinedIcons(parent, overrides),
    [parent, overrides],
  );

  return <IconContext.Provider value={merged}>{children}</IconContext.Provider>;
}

export function useIconOverride<K extends IconKey>(
  key: K,
  defaultIcon: NonNullable<IconOverrides[K]>,
): NonNullable<IconOverrides[K]> {
  const overrides = useIconOverrides();
  return overrides[key] ?? defaultIcon;
}
