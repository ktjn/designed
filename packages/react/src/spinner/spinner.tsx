import type { HTMLAttributes, Ref } from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import styles from "./spinner.module.css";

export type SpinnerSize = "small" | "medium" | "large";

export interface SpinnerProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  ref?: Ref<HTMLSpanElement>;
  size?: SpinnerSize;
  label?: string;
}

export function Spinner({
  ref,
  size = "medium",
  label,
  className,
  ...rest
}: SpinnerProps) {
  const resolvedLabel = useI18nMessage("loading", label, "Loading");
  const classes = [styles.root, styles[size], className]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      ref={ref}
      data-slot="spinner"
      role="status"
      className={classes}
      {...rest}
    >
      <span className={styles.indicator} aria-hidden="true" />
      <span className={styles.srOnly}>{resolvedLabel}</span>
    </span>
  );
}
