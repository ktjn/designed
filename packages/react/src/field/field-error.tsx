import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useId } from "react";
import { hasRenderableContent } from "../shared/has-renderable-content.js";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";
import styles from "./field.module.css";
import { useFieldContext } from "./field-context.js";

export interface FieldErrorProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
  children?: ReactNode;
}

export function FieldError({
  ref,
  id,
  className,
  children,
  ...rest
}: FieldErrorProps) {
  const field = useFieldContext();
  const generatedId = useId();
  const resolvedId = id ?? generatedId;
  const registerError = field?.registerError;
  const hasContent = hasRenderableContent(children);

  useIsomorphicLayoutEffect(() => {
    if (!registerError || !hasContent) return;
    return registerError(resolvedId);
  }, [registerError, hasContent, resolvedId]);

  if (!hasContent) {
    return null;
  }
  return (
    <p
      ref={ref}
      data-slot="field-error"
      id={resolvedId}
      role="alert"
      className={className ? `${styles.error} ${className}` : styles.error}
      {...rest}
    >
      {children}
    </p>
  );
}
