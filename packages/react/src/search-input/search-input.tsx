import { CloseIcon, SearchIcon } from "@ktjn/designed-icons";
import type { InputHTMLAttributes, KeyboardEvent, Ref } from "react";
import { useEffect, useRef, useState } from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import { useFieldContext } from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import { InputGroup } from "../input-group/input-group.js";
import { useMergedRefs } from "../shared/merge-refs.js";
import styles from "./search-input.module.css";

export interface SearchInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "onChange"
  > {
  ref?: Ref<HTMLInputElement>;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onClear?: () => void;
  clearLabel?: string;
  invalid?: boolean;
}

export function SearchInput({
  ref,
  value,
  defaultValue = "",
  onValueChange,
  onClear,
  clearLabel,
  invalid,
  disabled,
  readOnly,
  onKeyDown,
  className,
  ...rest
}: SearchInputProps) {
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedDisabled = Boolean(
    disabled ?? field?.disabled ?? fieldsetDisabled,
  );
  const isEditable = !resolvedDisabled && !readOnly;
  const resolvedClearLabel = useI18nMessage(
    "clearSearch",
    clearLabel,
    "Clear search",
  );
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = value ?? internalValue;
  const isControlled = value !== undefined;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mergedInputRef = useMergedRefs(inputRef, ref);
  const defaultValueRef = useRef(defaultValue);
  defaultValueRef.current = defaultValue;
  const SearchFieldIcon = useIconOverride("search", SearchIcon);
  const ClearIcon = useIconOverride("close", CloseIcon);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form || isControlled) {
      return;
    }
    const handleReset = () => {
      setInternalValue(defaultValueRef.current ?? "");
    };
    form.addEventListener("reset", handleReset);
    return () => {
      form.removeEventListener("reset", handleReset);
    };
  }, [isControlled]);

  function setValue(next: string) {
    if (!isControlled) {
      setInternalValue(next);
    }
    onValueChange?.(next);
  }

  function clear() {
    if (!isEditable) {
      return;
    }
    setValue("");
    onClear?.();
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && currentValue && isEditable) {
      event.preventDefault();
      clear();
    }
    onKeyDown?.(event);
  }

  return (
    <InputGroup invalid={invalid} className={className}>
      <InputGroup.Addon>
        <SearchFieldIcon aria-hidden />
      </InputGroup.Addon>
      <InputGroup.Input
        ref={mergedInputRef}
        data-slot="search-input"
        type="search"
        invalid={invalid}
        disabled={resolvedDisabled}
        readOnly={readOnly}
        value={currentValue}
        className={styles.input}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        {...rest}
      />
      {currentValue && isEditable ? (
        <InputGroup.Addon align="end">
          <button
            type="button"
            data-slot="search-input-clear"
            aria-label={resolvedClearLabel}
            onClick={clear}
            className={styles.clear}
          >
            <ClearIcon aria-hidden />
          </button>
        </InputGroup.Addon>
      ) : null}
    </InputGroup>
  );
}
