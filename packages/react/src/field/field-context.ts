import { createContext, useContext } from "react";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";

export interface FieldContextValue {
  controlId: string;
  labelId?: string;
  descriptionId: string;
  errorId: string;
  describedBy: string | undefined;
  invalid: boolean;
  disabled: boolean;
  registerControlId: (id: string | undefined) => void;
  registerLabel: (id: string) => () => void;
  registerDescription: (id: string) => () => void;
  registerError: (id: string) => () => void;
}

export const FieldContext = createContext<FieldContextValue | null>(null);

export function useFieldContext(): FieldContextValue | null {
  return useContext(FieldContext);
}

export function mergeAriaDescribedBy(
  ...values: Array<string | undefined>
): string | undefined {
  const seen = new Set<string>();
  for (const value of values) {
    if (!value) {
      continue;
    }
    for (const token of value.split(/\s+/)) {
      if (token) {
        seen.add(token);
      }
    }
  }
  return seen.size > 0 ? Array.from(seen).join(" ") : undefined;
}

export function useFieldControlId(
  explicitId: string | undefined,
): string | undefined {
  const field = useFieldContext();
  const registerControlId = field?.registerControlId;

  useIsomorphicLayoutEffect(() => {
    if (!registerControlId || !explicitId) return;
    registerControlId(explicitId);
    return () => registerControlId(undefined);
  }, [explicitId, registerControlId]);

  return explicitId ?? field?.controlId;
}
