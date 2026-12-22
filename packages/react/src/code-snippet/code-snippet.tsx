import { CheckIcon, CopyIcon } from "@ktjn/designed-icons";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useRef } from "react";
import { useCopyToClipboard } from "../copy-button/use-copy-to-clipboard.js";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import { LiveRegion } from "../live-region/live-region.js";
import { useMergedRefs } from "../shared/merge-refs.js";
import styles from "./code-snippet.module.css";

export type CodeSnippetVariant = "inline" | "block";

export interface CodeSnippetProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement>;
  variant?: CodeSnippetVariant;
  showCopyButton?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  children?: ReactNode;
}

export function CodeSnippet({
  ref,
  variant = "inline",
  showCopyButton = variant === "block",
  copyLabel,
  copiedLabel,
  className,
  children,
  ...rest
}: CodeSnippetProps) {
  const { copy, state } = useCopyToClipboard();
  const codeRef = useRef<HTMLElement | null>(null);
  const mergedRef = useMergedRefs(codeRef, ref);
  const CopiedIcon = useIconOverride("check", CheckIcon);
  const CopyActionIcon = useIconOverride("copy", CopyIcon);
  const resolvedCopyLabel = useI18nMessage("copyCode", copyLabel, "Copy code");
  const resolvedCopiedLabel = useI18nMessage("copied", copiedLabel, "Copied");
  const resolvedCopyFailedLabel = useI18nMessage(
    "copyFailed",
    undefined,
    "Copy failed",
  );
  const copied = state === "copied";
  const liveMessage =
    state === "copied"
      ? resolvedCopiedLabel
      : state === "error"
        ? resolvedCopyFailedLabel
        : undefined;

  async function handleCopy() {
    const text = codeRef.current?.textContent ?? "";
    await copy(text);
  }

  const classes = [styles.code, className].filter(Boolean).join(" ");

  if (variant === "inline") {
    return (
      <code
        ref={mergedRef}
        data-slot="code-snippet"
        data-variant="inline"
        className={classes}
        {...rest}
      >
        {children}
      </code>
    );
  }

  return (
    <div data-slot="code-snippet-block" className={styles.block}>
      <pre
        className={styles.pre}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users must be able to scroll overflowing code
        tabIndex={0}
        data-copyable={showCopyButton ? "" : undefined}
      >
        <code
          ref={mergedRef}
          data-slot="code-snippet"
          data-variant="block"
          className={classes}
          {...rest}
        >
          {children}
        </code>
      </pre>
      {showCopyButton ? (
        <>
          <button
            type="button"
            data-slot="code-snippet-copy"
            aria-label={copied ? resolvedCopiedLabel : resolvedCopyLabel}
            onClick={handleCopy}
            className={styles.copyButton}
          >
            {copied ? (
              <CopiedIcon aria-hidden />
            ) : (
              <CopyActionIcon aria-hidden />
            )}
          </button>
          <LiveRegion>{liveMessage}</LiveRegion>
        </>
      ) : null}
    </div>
  );
}
