import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useCallback, useId, useMemo, useState } from "react";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import styles from "./field.module.css";
import {
  FieldContext,
  type FieldContextValue,
  mergeAriaDescribedBy,
} from "./field-context.js";
import { FieldDescription } from "./field-description.js";
import { FieldError } from "./field-error.js";
import { FieldLabel } from "./field-label.js";

export interface FieldRootProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  controlId?: string;
  invalid?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

function FieldRoot({
  controlId: explicitControlId,
  invalid = false,
  disabled,
  className,
  children,
  ...rest
}: FieldRootProps) {
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedDisabled = Boolean(disabled ?? fieldsetDisabled);
  const generatedControlId = useId();
  const fallbackDescriptionId = useId();
  const fallbackErrorId = useId();
  const [registeredControlId, setRegisteredControlId] = useState<
    string | undefined
  >(undefined);
  const [labelIds, setLabelIds] = useState<string[]>([]);
  const [descriptionIds, setDescriptionIds] = useState<string[]>([]);
  const [errorIds, setErrorIds] = useState<string[]>([]);

  const controlId =
    registeredControlId ?? explicitControlId ?? generatedControlId;
  const labelId = labelIds[0];
  const descriptionId = descriptionIds[0] ?? fallbackDescriptionId;
  const errorId = errorIds[0] ?? fallbackErrorId;

  const registerControlId = useCallback((id: string | undefined) => {
    setRegisteredControlId(id);
  }, []);

  const registerLabel = useCallback((id: string) => {
    setLabelIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    return () => {
      setLabelIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : prev,
      );
    };
  }, []);

  const registerDescription = useCallback((id: string) => {
    setDescriptionIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    return () => {
      setDescriptionIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : prev,
      );
    };
  }, []);

  const registerError = useCallback((id: string) => {
    setErrorIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    return () => {
      setErrorIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : prev,
      );
    };
  }, []);

  const describedBy = mergeAriaDescribedBy(...descriptionIds, ...errorIds);

  const value = useMemo<FieldContextValue>(
    () => ({
      controlId,
      labelId,
      descriptionId,
      errorId,
      describedBy,
      invalid,
      disabled: resolvedDisabled,
      registerControlId,
      registerLabel,
      registerDescription,
      registerError,
    }),
    [
      controlId,
      labelId,
      descriptionId,
      errorId,
      describedBy,
      invalid,
      resolvedDisabled,
      registerControlId,
      registerLabel,
      registerDescription,
      registerError,
    ],
  );

  return (
    <div
      data-slot="field"
      className={className ? `${styles.root} ${className}` : styles.root}
      data-disabled={resolvedDisabled || undefined}
      data-invalid={invalid || undefined}
      {...rest}
    >
      <FieldContext.Provider value={value}>{children}</FieldContext.Provider>
    </div>
  );
}

export const Field = Object.assign(FieldRoot, {
  Label: FieldLabel,
  Description: FieldDescription,
  Error: FieldError,
});
