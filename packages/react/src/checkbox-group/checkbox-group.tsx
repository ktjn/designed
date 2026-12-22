import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import {
  FieldContext,
  mergeAriaDescribedBy,
  useFieldContext,
} from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import type { ChangeEventDetails } from "../shared/change-event-details.js";
import styles from "./checkbox-group.module.css";

export type CheckboxGroupOrientation = "horizontal" | "vertical";

export interface CheckboxGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  ref?: Ref<HTMLDivElement>;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], eventDetails?: ChangeEventDetails) => void;
  allValues?: string[];
  disabled?: boolean;
  invalid?: boolean;
  orientation?: CheckboxGroupOrientation;
  children?: ReactNode;
}

export function CheckboxGroup({
  disabled,
  invalid,
  orientation = "vertical",
  onValueChange,
  className,
  children,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-labelledby": ariaLabelledBy,
  ...rest
}: CheckboxGroupProps) {
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedDisabled =
    disabled ?? field?.disabled ?? (fieldsetDisabled || undefined);
  const resolvedInvalid = invalid ?? field?.invalid;
  const classes = [styles.root, className].filter(Boolean).join(" ");
  return (
    <BaseCheckboxGroup
      data-slot="checkbox-group"
      data-orientation={orientation}
      disabled={resolvedDisabled}
      aria-describedby={mergeAriaDescribedBy(
        ariaDescribedBy,
        field?.describedBy,
      )}
      aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
      aria-labelledby={ariaLabelledBy ?? field?.labelId}
      onValueChange={(value, eventDetails) =>
        onValueChange?.(value, eventDetails)
      }
      className={classes}
      {...rest}
    >
      <FieldContext.Provider value={null}>{children}</FieldContext.Provider>
    </BaseCheckboxGroup>
  );
}
