import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckIcon, MinusIcon } from "@ktjn/designed-icons";
import type { HTMLAttributes, Ref } from "react";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import {
  mergeAriaDescribedBy,
  useFieldContext,
  useFieldControlId,
} from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import type { ChangeEventDetails } from "../shared/change-event-details.js";
import styles from "./checkbox.module.css";

export type CheckboxSize = "small" | "medium" | "large";

export interface CheckboxProps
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
  indeterminate?: boolean;
  name?: string;
  value?: string;
  parent?: boolean;
  size?: CheckboxSize;
}

export function Checkbox({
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
}: CheckboxProps) {
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedId = useFieldControlId(id);
  const resolvedDisabled =
    disabled ?? field?.disabled ?? (fieldsetDisabled || undefined);
  const resolvedInvalid = invalid ?? field?.invalid;
  const CheckGlyph = useIconOverride("check", CheckIcon);
  const MinusGlyph = useIconOverride("minus", MinusIcon);
  const classes = [styles.root, styles[size], className]
    .filter(Boolean)
    .join(" ");
  return (
    <BaseCheckbox.Root
      ref={ref}
      data-slot="checkbox"
      id={resolvedId}
      disabled={resolvedDisabled}
      aria-describedby={mergeAriaDescribedBy(
        ariaDescribedBy,
        field?.describedBy,
      )}
      aria-invalid={ariaInvalid ?? (resolvedInvalid ? true : undefined)}
      className={classes}
      onCheckedChange={(checked, eventDetails) =>
        onCheckedChange?.(checked, eventDetails)
      }
      {...rest}
    >
      <BaseCheckbox.Indicator className={styles.indicator}>
        <CheckGlyph aria-hidden="true" className={styles.checkmark} />
        <MinusGlyph aria-hidden="true" className={styles.dash} />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
