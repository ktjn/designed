import { Meter as BaseMeter } from "@base-ui/react/meter";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useLocale } from "../designed-provider/i18n-provider.js";
import { hasRenderableContent } from "../shared/has-renderable-content.js";
import styles from "./meter.module.css";

export type MeterVariant = "default" | "success" | "warning" | "danger";

export interface MeterProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  ref?: Ref<HTMLDivElement>;
  value: number;
  min?: number;
  max?: number;
  label?: ReactNode;
  showValue?: boolean;
  variant?: MeterVariant;
}

export function Meter({
  ref,
  value,
  min = 0,
  max = 100,
  label,
  showValue = false,
  variant = "default",
  className,
  ...rest
}: MeterProps) {
  const locale = useLocale();
  const safeMin = Number.isFinite(min) ? min : 0;
  const rawMax = Number.isFinite(max) ? max : 100;
  const safeMax = rawMax >= safeMin ? rawMax : safeMin;
  const rawValue = Number.isFinite(value) ? value : safeMin;
  const safeValue = Math.min(safeMax, Math.max(safeMin, rawValue));
  const hasLabel = hasRenderableContent(label);
  const classes = [
    styles.root,
    variant !== "default" ? styles[variant] : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <BaseMeter.Root
      ref={ref}
      data-slot="meter"
      value={safeValue}
      min={safeMin}
      max={safeMax}
      locale={locale}
      className={classes}
      {...rest}
    >
      {hasLabel || showValue ? (
        <div data-slot="meter-header" className={styles.header}>
          {hasLabel ? (
            <BaseMeter.Label data-slot="meter-label" className={styles.label}>
              {label}
            </BaseMeter.Label>
          ) : null}
          {showValue ? (
            <BaseMeter.Value data-slot="meter-value" className={styles.value} />
          ) : null}
        </div>
      ) : null}
      <BaseMeter.Track data-slot="meter-track" className={styles.track}>
        <BaseMeter.Indicator
          data-slot="meter-indicator"
          className={styles.indicator}
        />
      </BaseMeter.Track>
    </BaseMeter.Root>
  );
}
