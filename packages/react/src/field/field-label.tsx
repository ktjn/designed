import type { LabelHTMLAttributes, ReactNode, Ref } from "react";
import { useId } from "react";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";
import styles from "./field.module.css";
import { useFieldContext } from "./field-context.js";

export interface FieldLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  ref?: Ref<HTMLLabelElement>;
  children?: ReactNode;
}

export function FieldLabel({
  id,
  htmlFor,
  children,
  className,
  ...rest
}: FieldLabelProps) {
  const field = useFieldContext();
  const generatedId = useId();
  const resolvedId = id ?? generatedId;
  const registerLabel = field?.registerLabel;

  useIsomorphicLayoutEffect(() => {
    if (!registerLabel) return;
    return registerLabel(resolvedId);
  }, [registerLabel, resolvedId]);

  return (
    <label
      data-slot="field-label"
      id={resolvedId}
      htmlFor={htmlFor ?? field?.controlId}
      className={className ? `${styles.label} ${className}` : styles.label}
      {...rest}
    >
      {children}
    </label>
  );
}
