import { Switch as BaseSwitch } from "@base-ui/react/switch";
import type { HTMLAttributes, Ref } from "react";
import {
  mergeAriaDescribedBy,
  useFieldContext,
  useFieldControlId,
} from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import type { ChangeEventDetails } from "../shared/change-event-details.js";
import styles from "./switch.module.css";

export type SwitchSize = "small" | "medium" | "large";

export interface SwitchProps
  extends Omit<HTMLAttributes<HTMLElement>, "defaultChecked" | "onChange"> {
  ref?: Ref<HTMLElement>;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (
    checked: boolean,
    eventDetails?: ChangeEventDetails,
  ) => void;
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  readOnly?: boolean;
  name?: string;
  value?: string;
  uncheckedValue?: string;
  size?: SwitchSize;
}

export function Switch({
  ref,
  onCheckedChange,
  disabled,
  invalid,
  size = "medium",
  id,
  className,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: SwitchProps) {
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedId = useFieldControlId(id);
  const resolvedDisabled = disabled ?? field?.disabled ?? fieldsetDisabled;
  const resolvedInvalidProp = invalid ?? field?.invalid ?? false;
  const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalidProp || undefined);
  const isInvalid =
    resolvedAriaInvalid !== undefined &&
    resolvedAriaInvalid !== false &&
    resolvedAriaInvalid !== "false";
  const classes = [styles.root, styles[size], className]
    .filter(Boolean)
    .join(" ");
  return (
    <BaseSwitch.Root
      ref={ref}
      data-slot="switch"
      data-invalid={isInvalid ? "" : undefined}
      id={resolvedId}
      disabled={resolvedDisabled}
      aria-describedby={mergeAriaDescribedBy(
        ariaDescribedBy,
        field?.describedBy,
      )}
      aria-invalid={resolvedAriaInvalid}
      className={classes}
      onCheckedChange={(checked, eventDetails) =>
        onCheckedChange?.(checked, eventDetails)
      }
      {...rest}
    >
      <BaseSwitch.Thumb data-slot="switch-thumb" className={styles.thumb} />
    </BaseSwitch.Root>
  );
}
