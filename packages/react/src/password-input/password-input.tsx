import { EyeIcon, EyeOffIcon } from "@ktjn/designed-icons";
import type { InputHTMLAttributes, Ref } from "react";
import { useState } from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import { useFieldContext } from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import { InputGroup } from "../input-group/input-group.js";
import styles from "./password-input.module.css";

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  ref?: Ref<HTMLInputElement>;
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  showLabel?: string;
  hideLabel?: string;
  invalid?: boolean;
}

export function PasswordInput({
  ref,
  visible,
  defaultVisible = false,
  onVisibleChange,
  showLabel,
  hideLabel,
  invalid,
  disabled,
  className,
  ...rest
}: PasswordInputProps) {
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedDisabled = Boolean(
    disabled ?? field?.disabled ?? fieldsetDisabled,
  );
  const resolvedShowLabel = useI18nMessage(
    "showPassword",
    showLabel,
    "Show password",
  );
  const resolvedHideLabel = useI18nMessage(
    "hidePassword",
    hideLabel,
    "Hide password",
  );
  const [internalVisible, setInternalVisible] = useState(defaultVisible);
  const currentVisible = visible ?? internalVisible;
  const HideIcon = useIconOverride("eyeOff", EyeOffIcon);
  const ShowIcon = useIconOverride("eye", EyeIcon);

  function toggleVisible() {
    if (resolvedDisabled) {
      return;
    }
    const next = !currentVisible;
    if (visible === undefined) {
      setInternalVisible(next);
    }
    onVisibleChange?.(next);
  }

  return (
    <InputGroup invalid={invalid} className={className}>
      <InputGroup.Input
        ref={ref}
        data-slot="password-input"
        type={currentVisible ? "text" : "password"}
        invalid={invalid}
        disabled={resolvedDisabled}
        {...rest}
      />
      <InputGroup.Addon align="end">
        <button
          type="button"
          data-slot="password-input-toggle"
          disabled={resolvedDisabled}
          aria-label={currentVisible ? resolvedHideLabel : resolvedShowLabel}
          onClick={toggleVisible}
          className={styles.toggle}
        >
          {currentVisible ? <HideIcon aria-hidden /> : <ShowIcon aria-hidden />}
        </button>
      </InputGroup.Addon>
    </InputGroup>
  );
}
