import { Progress as BaseProgress } from "@base-ui/react/progress";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useLocale } from "../designed-provider/i18n-provider.js";
import { hasRenderableContent } from "../shared/has-renderable-content.js";
import styles from "./progress.module.css";

export interface ProgressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  ref?: Ref<HTMLDivElement>;
  value: number | null;
  min?: number;
  max?: number;
  label?: ReactNode;
  showValue?: boolean;
  locale?: string;
}

export function Progress({
  ref,
  value,
  min = 0,
  max = 100,
  label,
  showValue = false,
  locale,
  className,
  ...rest
}: ProgressProps) {
  const contextLocale = useLocale();
  const isDeterminate = value !== null && Number.isFinite(value);
  const hasLabel = hasRenderableContent(label);
  const showHeader = hasLabel || (showValue && isDeterminate);
  const classes = [styles.root, className].filter(Boolean).join(" ");

  return (
    <BaseProgress.Root
      ref={ref}
      data-slot="progress"
      value={isDeterminate ? value : null}
      min={min}
      max={max}
      locale={locale ?? contextLocale}
      className={classes}
      {...rest}
    >
      {showHeader ? (
        <div data-slot="progress-header" className={styles.header}>
          {hasLabel ? (
            <BaseProgress.Label
              data-slot="progress-label"
              className={styles.label}
            >
              {label}
            </BaseProgress.Label>
          ) : null}
          {showValue && isDeterminate ? (
            <BaseProgress.Value
              data-slot="progress-value"
              className={styles.value}
            />
          ) : null}
        </div>
      ) : null}
      <BaseProgress.Track data-slot="progress-track" className={styles.track}>
        <BaseProgress.Indicator
          data-slot="progress-indicator"
          className={styles.indicator}
        />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
