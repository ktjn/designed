import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import styles from "./scroll-area.module.css";

export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  orientation?: ScrollAreaOrientation;
  maxHeight?: number | string;
  children?: ReactNode;
}

export function ScrollArea({
  ref,
  orientation = "vertical",
  maxHeight,
  className,
  style,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  role,
  ...rest
}: ScrollAreaProps) {
  const classes = [styles.root, className].filter(Boolean).join(" ");
  const mergedStyle =
    maxHeight !== undefined
      ? {
          ...style,
          maxBlockSize:
            typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
        }
      : style;
  const showVertical = orientation === "vertical" || orientation === "both";
  const showHorizontal = orientation === "horizontal" || orientation === "both";
  const hasAccessibleName =
    ariaLabel !== undefined || ariaLabelledBy !== undefined;

  return (
    <BaseScrollArea.Root
      ref={ref}
      data-slot="scroll-area"
      className={classes}
      style={mergedStyle}
      {...rest}
    >
      <BaseScrollArea.Viewport
        data-slot="scroll-area-viewport"
        className={styles.viewport}
        role={role ?? (hasAccessibleName ? "region" : undefined)}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
      >
        <BaseScrollArea.Content
          data-slot="scroll-area-content"
          className={styles.content}
        >
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {showVertical ? (
        <BaseScrollArea.Scrollbar
          data-slot="scroll-area-scrollbar"
          orientation="vertical"
          className={styles.scrollbar}
        >
          <BaseScrollArea.Thumb
            data-slot="scroll-area-thumb"
            className={styles.thumb}
          />
        </BaseScrollArea.Scrollbar>
      ) : null}
      {showHorizontal ? (
        <BaseScrollArea.Scrollbar
          data-slot="scroll-area-scrollbar"
          orientation="horizontal"
          className={styles.scrollbar}
        >
          <BaseScrollArea.Thumb
            data-slot="scroll-area-thumb"
            className={styles.thumb}
          />
        </BaseScrollArea.Scrollbar>
      ) : null}
      {showVertical && showHorizontal ? (
        <BaseScrollArea.Corner
          data-slot="scroll-area-corner"
          className={styles.corner}
        />
      ) : null}
    </BaseScrollArea.Root>
  );
}
