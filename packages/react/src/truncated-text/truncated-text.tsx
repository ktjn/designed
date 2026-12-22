import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { useRef, useState } from "react";
import { useMergedRefs } from "../shared/merge-refs.js";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";
import { Tooltip } from "../tooltip/tooltip.js";
import styles from "./truncated-text.module.css";

export interface TruncatedTextProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
  lines?: number;
  showTooltip?: boolean;
  children?: ReactNode;
}

export function TruncatedText({
  ref,
  lines = 1,
  showTooltip = true,
  className,
  style,
  children,
  ...rest
}: TruncatedTextProps) {
  const [truncated, setTruncated] = useState(false);
  const elementRef = useRef<HTMLSpanElement | null>(null);
  const mergedRef = useMergedRefs(elementRef, ref);
  const clampedLines = Number.isFinite(lines)
    ? Math.max(1, Math.floor(lines))
    : 1;

  useIsomorphicLayoutEffect(() => {
    const node = elementRef.current;
    if (!node) return;
    const measure = () => {
      setTruncated(
        clampedLines === 1
          ? node.scrollWidth > node.clientWidth
          : node.scrollHeight > node.clientHeight,
      );
    };
    measure();
    const raf = requestAnimationFrame(measure);
    if (typeof ResizeObserver === "undefined") {
      return () => {
        cancelAnimationFrame(raf);
      };
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [clampedLines, children]);

  const classes = [styles.root, className].filter(Boolean).join(" ");
  const mergedStyle = (
    clampedLines > 1 ? { ...style, "--lines": clampedLines } : style
  ) as CSSProperties | undefined;
  const tabIndex =
    truncated && showTooltip ? (rest.tabIndex ?? 0) : rest.tabIndex;

  const element = (
    <span
      {...rest}
      ref={mergedRef}
      data-slot="truncated-text"
      data-lines={clampedLines === 1 ? undefined : clampedLines}
      style={mergedStyle}
      tabIndex={tabIndex}
      className={classes}
    >
      {children}
    </span>
  );

  return (
    <Tooltip content={children} disabled={!showTooltip || !truncated}>
      {element}
    </Tooltip>
  );
}
