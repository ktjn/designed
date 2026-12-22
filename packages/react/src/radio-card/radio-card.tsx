import { type ReactNode, useId } from "react";
import { mergeAriaDescribedBy } from "../field/field-context.js";
import {
  RadioGroup,
  type RadioGroupItemProps,
} from "../radio-group/radio-group.js";
import { hasRenderableContent } from "../shared/has-renderable-content.js";
import styles from "./radio-card.module.css";

export interface RadioCardProps<Value = string>
  extends RadioGroupItemProps<Value> {
  label: ReactNode;
  description?: ReactNode;
}

export function RadioCard<Value = string>({
  label,
  description,
  className,
  children,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: RadioCardProps<Value>) {
  const labelId = useId();
  const descriptionId = useId();
  const hasDescription = hasRenderableContent(description);
  const classes = [styles.card, className].filter(Boolean).join(" ");
  return (
    <RadioGroup.Item
      data-slot="radio-card"
      className={classes}
      aria-labelledby={ariaLabelledBy ?? labelId}
      aria-describedby={mergeAriaDescribedBy(
        ariaDescribedBy,
        hasDescription ? descriptionId : undefined,
      )}
      {...rest}
    >
      <span data-slot="radio-card-body" className={styles.body}>
        <span
          id={labelId}
          data-slot="radio-card-label"
          className={styles.label}
        >
          {label}
        </span>
        {hasDescription ? (
          <span
            id={descriptionId}
            data-slot="radio-card-description"
            className={styles.description}
          >
            {description}
          </span>
        ) : null}
        {children}
      </span>
    </RadioGroup.Item>
  );
}
