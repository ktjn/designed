import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import type {
  HTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  Ref,
} from "react";
import {
  mergeAriaDescribedBy,
  useFieldContext,
} from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import type { ChangeEventDetails } from "../shared/change-event-details.js";
import styles from "./radio-group.module.css";

export interface RadioGroupProps<Value = string>
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  ref?: Ref<HTMLDivElement>;
  name?: string;
  value?: Value;
  defaultValue?: Value;
  onValueChange?: (value: Value, eventDetails?: ChangeEventDetails) => void;
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  readOnly?: boolean;
  children?: ReactNode;
}

function RadioGroupRoot<Value = string>({
  disabled,
  invalid,
  className,
  onValueChange,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: RadioGroupProps<Value>) {
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedDisabled = disabled ?? field?.disabled ?? fieldsetDisabled;
  const resolvedInvalidProp = invalid ?? field?.invalid ?? false;
  const resolvedAriaInvalid = ariaInvalid ?? (resolvedInvalidProp || undefined);
  const isInvalid =
    resolvedAriaInvalid !== undefined &&
    resolvedAriaInvalid !== false &&
    resolvedAriaInvalid !== "false";

  return (
    <BaseRadioGroup
      data-slot="radio-group"
      data-invalid={isInvalid ? "" : undefined}
      disabled={resolvedDisabled}
      aria-labelledby={ariaLabelledBy ?? field?.labelId}
      aria-describedby={mergeAriaDescribedBy(
        ariaDescribedBy,
        field?.describedBy,
      )}
      aria-invalid={resolvedAriaInvalid}
      className={className ? `${styles.root} ${className}` : styles.root}
      onValueChange={(value, eventDetails) =>
        onValueChange?.(value, eventDetails)
      }
      {...rest}
    />
  );
}

export interface RadioGroupItemProps<Value = string>
  extends Omit<LabelHTMLAttributes<HTMLLabelElement>, "value"> {
  ref?: Ref<HTMLLabelElement>;
  value: Value;
  disabled?: boolean;
  children?: ReactNode;
}

function RadioGroupItem<Value = string>({
  value,
  disabled,
  className,
  children,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: RadioGroupItemProps<Value>) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: BaseRadio.Root renders a hidden native <input> nested inside its <span>; verified accessible by the axe test in radio-group.test.tsx.
    <label
      data-slot="radio-group-item"
      className={className ? `${styles.item} ${className}` : styles.item}
      {...rest}
    >
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        className={styles.radio}
      >
        <BaseRadio.Indicator className={styles.indicator} />
      </BaseRadio.Root>
      {children}
    </label>
  );
}

export const RadioGroup = Object.assign(RadioGroupRoot, {
  Item: RadioGroupItem,
});
