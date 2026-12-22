import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import {
  mergeAriaDescribedBy,
  useFieldContext,
} from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import { Toggle } from "../toggle/toggle.js";
import styles from "./toggle-group.module.css";

export type ToggleGroupOrientation = "horizontal" | "vertical";

export interface ToggleGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  ref?: Ref<HTMLDivElement>;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  orientation?: ToggleGroupOrientation;
  loopFocus?: boolean;
  children?: ReactNode;
}

function ToggleGroupRoot({
  value,
  defaultValue,
  onValueChange,
  multiple = false,
  disabled,
  orientation = "horizontal",
  loopFocus = true,
  className,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  children,
  ...rest
}: ToggleGroupProps) {
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedDisabled = disabled ?? field?.disabled ?? fieldsetDisabled;
  const classes = [styles.root, className].filter(Boolean).join(" ");

  return (
    <BaseToggleGroup
      data-slot="toggle-group"
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange ? (next) => onValueChange(next) : undefined}
      multiple={multiple}
      disabled={resolvedDisabled}
      orientation={orientation}
      loopFocus={loopFocus}
      aria-labelledby={ariaLabelledBy ?? field?.labelId}
      aria-describedby={mergeAriaDescribedBy(
        ariaDescribedBy,
        field?.describedBy,
      )}
      aria-invalid={ariaInvalid ?? (field?.invalid || undefined)}
      className={classes}
      {...rest}
    >
      {children}
    </BaseToggleGroup>
  );
}

export const ToggleGroup = Object.assign(ToggleGroupRoot, {
  Item: Toggle,
});
