import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useId } from "react";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";
import styles from "./field.module.css";
import { useFieldContext } from "./field-context.js";

export interface FieldDescriptionProps
  extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
  children?: ReactNode;
}

export function FieldDescription({
  ref,
  id,
  className,
  children,
  ...rest
}: FieldDescriptionProps) {
  const field = useFieldContext();
  const generatedId = useId();
  const resolvedId = id ?? generatedId;
  const registerDescription = field?.registerDescription;

  useIsomorphicLayoutEffect(() => {
    if (!registerDescription) return;
    return registerDescription(resolvedId);
  }, [registerDescription, resolvedId]);

  return (
    <p
      ref={ref}
      data-slot="field-description"
      id={resolvedId}
      className={
        className ? `${styles.description} ${className}` : styles.description
      }
      {...rest}
    >
      {children}
    </p>
  );
}
