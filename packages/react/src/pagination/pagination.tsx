import { ChevronLeftIcon, ChevronRightIcon } from "@ktjn/designed-icons";
import type { HTMLAttributes, Ref } from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import styles from "./pagination.module.css";

export interface PaginationProps
  extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  ref?: Ref<HTMLElement>;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  previousLabel?: string;
  nextLabel?: string;
}

type PageItem = number | "ellipsis-start" | "ellipsis-end";

function buildPageRange(
  page: number,
  totalPages: number,
  siblingCount: number,
): PageItem[] {
  if (totalPages <= 1) return totalPages === 1 ? [1] : [];
  const totalSlots = siblingCount * 2 + 5;
  if (totalPages <= totalSlots) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const leftSibling = Math.max(page - siblingCount, 1);
  const rightSibling = Math.min(page + siblingCount, totalPages);
  const showLeftEllipsis = leftSibling > 3;
  const showRightEllipsis = rightSibling < totalPages - 2;

  const items: PageItem[] = [1];

  if (showLeftEllipsis) {
    items.push("ellipsis-start");
  } else {
    for (let current = 2; current < leftSibling; current++) {
      items.push(current);
    }
  }

  const rangeStart = Math.max(2, leftSibling);
  const rangeEnd = Math.min(totalPages - 1, rightSibling);
  for (let current = rangeStart; current <= rangeEnd; current++) {
    items.push(current);
  }

  if (showRightEllipsis) {
    items.push("ellipsis-end");
  } else {
    for (let current = rightSibling + 1; current < totalPages; current++) {
      items.push(current);
    }
  }

  items.push(totalPages);
  return items;
}

export function Pagination({
  ref,
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  previousLabel,
  nextLabel,
  "aria-label": ariaLabel,
  className,
  ...rest
}: PaginationProps) {
  const PreviousIcon = useIconOverride("chevronLeft", ChevronLeftIcon);
  const NextIcon = useIconOverride("chevronRight", ChevronRightIcon);
  const resolvedPreviousLabel = useI18nMessage(
    "previous",
    previousLabel,
    "Previous",
  );
  const resolvedNextLabel = useI18nMessage("next", nextLabel, "Next");
  const resolvedAriaLabel = useI18nMessage(
    "pagination",
    ariaLabel,
    "Pagination",
  );
  const computedAriaLabel =
    ariaLabel !== undefined
      ? ariaLabel
      : rest["aria-labelledby"] !== undefined
        ? undefined
        : resolvedAriaLabel;

  const safeTotal =
    Number.isFinite(totalPages) && totalPages >= 1
      ? Math.floor(totalPages)
      : 1;
  const safePage = Number.isFinite(page) ? Math.floor(page) : 1;
  const current = Math.min(Math.max(1, safePage), safeTotal);
  const safeSiblingCount =
    Number.isFinite(siblingCount) && siblingCount >= 0
      ? Math.floor(siblingCount)
      : 1;
  const items = buildPageRange(current, safeTotal, safeSiblingCount);
  const classes = [styles.root, className].filter(Boolean).join(" ");

  return (
    <nav
      ref={ref}
      data-slot="pagination"
      aria-label={computedAriaLabel}
      className={classes}
      {...rest}
    >
      <ul data-slot="pagination-list" className={styles.list}>
        <li>
          <button
            type="button"
            data-slot="pagination-previous"
            className={styles.button}
            disabled={current <= 1}
            onClick={() => onPageChange(current - 1)}
          >
            <PreviousIcon aria-hidden />
            {resolvedPreviousLabel}
          </button>
        </li>
        {items.map((item) =>
          typeof item === "number" ? (
            <li key={item}>
              <button
                type="button"
                data-slot="pagination-item"
                className={styles.button}
                aria-current={item === current ? "page" : undefined}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            </li>
          ) : (
            <li
              key={item}
              aria-hidden="true"
              data-slot="pagination-ellipsis"
              className={styles.ellipsis}
            >
              …
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            data-slot="pagination-next"
            className={styles.button}
            disabled={current >= safeTotal}
            onClick={() => onPageChange(current + 1)}
          >
            {resolvedNextLabel}
            <NextIcon aria-hidden />
          </button>
        </li>
      </ul>
    </nav>
  );
}
