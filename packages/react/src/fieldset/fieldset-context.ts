import { createContext, useContext } from "react";

export interface FieldsetContextValue {
  disabled: boolean;
}

export const FieldsetContext = createContext<FieldsetContextValue>({
  disabled: false,
});

export function useFieldsetDisabled(): boolean {
  return useContext(FieldsetContext).disabled;
}
