import { ChevronLeftIcon, ChevronRightIcon } from "@ktjn/designed-icons";
import type { HTMLAttributes, KeyboardEvent, Ref } from "react";
import { useMemo, useRef, useState } from "react";
import {
  useI18nMessage,
  useLocale,
} from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";
import styles from "./calendar.module.css";

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type CalendarMode = "single" | "range";

export interface CalendarRangeValue {
  start: string;
  end?: string;
}

export interface CalendarProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "defaultValue" | "onChange" | "children"
  > {
  ref?: Ref<HTMLDivElement>;
  mode?: CalendarMode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  rangeValue?: CalendarRangeValue | null;
  defaultRangeValue?: CalendarRangeValue;
  onRangeValueChange?: (value: CalendarRangeValue) => void;
  min?: string;
  max?: string;
  isDateDisabled?: (isoDate: string) => boolean;
  locale?: string;
  weekStartsOn?: WeekdayIndex;
  disabled?: boolean;
  previousMonthLabel?: string;
  nextMonthLabel?: string;
  month?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_ARROW_SEARCH_DAYS = 366;

export function parseIsoDate(iso: string | undefined): Date | null {
  if (!iso) return null;
  const match = ISO_DATE_RE.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

const ISO_MONTH_RE = /^(\d{4})-(\d{2})$/;

function parseIsoMonth(
  iso: string | undefined,
): { year: number; month: number } | null {
  if (!iso) return null;
  const match = ISO_MONTH_RE.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return null;
  return { year, month };
}

function formatIsoMonth(year: number, month: number): string {
  return `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}`;
}

function formatIsoDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, delta: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + delta);
  return result;
}

function addMonths(year: number, month: number, delta: number) {
  const shifted = new Date(Date.UTC(year, month + delta, 1));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
  };
}

function addMonthsClamped(date: Date, deltaMonths: number): Date {
  const shifted = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + deltaMonths, 1),
  );
  const lastDay = new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return new Date(
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      Math.min(date.getUTCDate(), lastDay),
    ),
  );
}

function getTodayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function resolveWeekStartsOn(
  locale: string | undefined,
  explicit?: WeekdayIndex,
): WeekdayIndex {
  if (explicit !== undefined) return explicit;
  try {
    const resolvedLocale =
      locale ?? new Intl.DateTimeFormat().resolvedOptions().locale;
    const intlLocale = new Intl.Locale(resolvedLocale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const info = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo;
    if (info && typeof info.firstDay === "number") {
      return (info.firstDay % 7) as WeekdayIndex;
    }
  } catch {
    return 0;
  }
  return 0;
}

function buildMonthGrid(
  year: number,
  month: number,
  weekStartsOn: WeekdayIndex,
): Date[][] {
  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const startOffset = (firstOfMonth.getUTCDay() - weekStartsOn + 7) % 7;
  const gridStart = addDays(firstOfMonth, -startOffset);
  const weeks: Date[][] = [];
  for (let week = 0; week < 6; week++) {
    const row: Date[] = [];
    for (let day = 0; day < 7; day++) {
      row.push(addDays(gridStart, week * 7 + day));
    }
    weeks.push(row);
  }
  return weeks;
}

function isElementRtl(element: HTMLElement): boolean {
  const dirNode = element.closest("[dir]");
  if (dirNode) {
    const dir = dirNode.getAttribute("dir")?.toLowerCase();
    if (dir === "rtl") return true;
    if (dir === "ltr") return false;
  }
  if (typeof getComputedStyle === "function") {
    return getComputedStyle(element).direction === "rtl";
  }
  return false;
}

export function Calendar({
  ref,
  mode = "single",
  value,
  defaultValue,
  onValueChange,
  rangeValue,
  defaultRangeValue,
  onRangeValueChange,
  min,
  max,
  isDateDisabled,
  locale,
  weekStartsOn,
  disabled = false,
  previousMonthLabel,
  nextMonthLabel,
  month,
  defaultMonth,
  onMonthChange,
  className,
  ...rest
}: CalendarProps) {
  const contextLocale = useLocale();
  const resolvedLocale = locale ?? contextLocale;
  const PreviousIcon = useIconOverride("chevronLeft", ChevronLeftIcon);
  const NextIcon = useIconOverride("chevronRight", ChevronRightIcon);
  const resolvedPreviousMonthLabel = useI18nMessage(
    "previousMonth",
    previousMonthLabel,
    "Previous month",
  );
  const resolvedNextMonthLabel = useI18nMessage(
    "nextMonth",
    nextMonthLabel,
    "Next month",
  );
  const isRangeMode = mode === "range";
  const [internalValue, setInternalValue] = useState(defaultValue ?? "");
  const selectedIso = value ?? internalValue;
  const [internalRangeValue, setInternalRangeValue] =
    useState<CalendarRangeValue | null>(defaultRangeValue ?? null);
  const currentRangeValue =
    rangeValue !== undefined ? rangeValue : internalRangeValue;
  const [hoveredIso, setHoveredIso] = useState<string | null>(null);
  const initialDate = isRangeMode
    ? (parseIsoDate(currentRangeValue?.start) ?? getTodayUtc())
    : (parseIsoDate(selectedIso) ?? getTodayUtc());
  const isMonthControlled = month !== undefined;
  const [internalView, setInternalView] = useState(
    parseIsoMonth(month) ??
      parseIsoMonth(defaultMonth) ?? {
        year: initialDate.getUTCFullYear(),
        month: initialDate.getUTCMonth(),
      },
  );
  const view = isMonthControlled
    ? (parseIsoMonth(month) ?? internalView)
    : internalView;
  const setView = (next: { year: number; month: number }) => {
    if (!isMonthControlled) {
      setInternalView(next);
    }
    onMonthChange?.(formatIsoMonth(next.year, next.month));
  };
  const [focusedIso, setFocusedIso] = useState(formatIsoDate(initialDate));
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    const parsed = parseIsoDate(value);
    if (parsed) {
      if (!isMonthControlled) {
        setInternalView({
          year: parsed.getUTCFullYear(),
          month: parsed.getUTCMonth(),
        });
      }
      setFocusedIso(formatIsoDate(parsed));
    }
  }
  const rangeStartProp = rangeValue?.start;
  const [prevRangeStart, setPrevRangeStart] = useState(rangeStartProp);
  if (rangeStartProp !== prevRangeStart) {
    setPrevRangeStart(rangeStartProp);
    const parsed = parseIsoDate(rangeStartProp);
    if (parsed) {
      if (!isMonthControlled) {
        setInternalView({
          year: parsed.getUTCFullYear(),
          month: parsed.getUTCMonth(),
        });
      }
      setFocusedIso(formatIsoDate(parsed));
    }
  }
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingFocusIso = useRef<string | null>(null);

  const resolvedWeekStartsOn = useMemo(
    () => resolveWeekStartsOn(resolvedLocale, weekStartsOn),
    [resolvedLocale, weekStartsOn],
  );

  const monthFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(resolvedLocale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
    [resolvedLocale],
  );

  const dayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: "full",
        timeZone: "UTC",
      }),
    [locale],
  );

  const weekdayLabels = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(resolvedLocale, {
      weekday: "short",
      timeZone: "UTC",
    });
    const sunday = new Date(Date.UTC(2026, 0, 4));
    return Array.from({ length: 7 }, (_, index) => {
      const weekdayIndex = (resolvedWeekStartsOn + index) % 7;
      return {
        weekdayIndex,
        label: formatter.format(addDays(sunday, weekdayIndex)),
      };
    });
  }, [resolvedLocale, resolvedWeekStartsOn]);

  const weeks = useMemo(
    () => buildMonthGrid(view.year, view.month, resolvedWeekStartsOn),
    [view.year, view.month, resolvedWeekStartsOn],
  );

  const monthTitle = monthFormatter.format(
    new Date(Date.UTC(view.year, view.month, 1)),
  );

  function isDisabledDate(iso: string): boolean {
    if (disabled) return true;
    if (iso.length !== 10 || iso < "0100-01-01") return true;
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    if (isDateDisabled?.(iso)) return true;
    return false;
  }

  const effectiveFocusedIso = (() => {
    const flatDays = weeks.flat();
    const visibleIsos = new Set(flatDays.map(formatIsoDate));
    if (visibleIsos.has(focusedIso) && !isDisabledDate(focusedIso)) {
      return focusedIso;
    }
    const firstEnabledInMonth = flatDays.find(
      (day) =>
        day.getUTCMonth() === view.month && !isDisabledDate(formatIsoDate(day)),
    );
    if (firstEnabledInMonth) {
      return formatIsoDate(firstEnabledInMonth);
    }
    const firstEnabledInGrid = flatDays.find(
      (day) => !isDisabledDate(formatIsoDate(day)),
    );
    return firstEnabledInGrid ? formatIsoDate(firstEnabledInGrid) : focusedIso;
  })();

  useIsomorphicLayoutEffect(() => {
    const iso = pendingFocusIso.current;
    if (!iso) return;
    if (iso === effectiveFocusedIso) {
      const target = buttonRefs.current.get(iso);
      if (target) {
        pendingFocusIso.current = null;
        target.focus();
      }
    }
  });

  function selectDate(iso: string) {
    if (isDisabledDate(iso)) return;
    pendingFocusIso.current = null;
    if (value === undefined) {
      setInternalValue(iso);
    }
    setFocusedIso(iso);
    onValueChange?.(iso);
  }

  function selectRangeDate(iso: string) {
    if (isDisabledDate(iso)) return;
    pendingFocusIso.current = null;
    const current = currentRangeValue;
    const next: CalendarRangeValue =
      !current || current.end
        ? { start: iso, end: undefined }
        : iso < current.start
          ? { start: iso, end: current.start }
          : { start: current.start, end: iso };
    if (rangeValue === undefined) {
      setInternalRangeValue(next);
    }
    setFocusedIso(iso);
    onRangeValueChange?.(next);
  }

  function moveFocusTo(target: Date) {
    const iso = formatIsoDate(target);
    pendingFocusIso.current = iso;
    setView({ year: target.getUTCFullYear(), month: target.getUTCMonth() });
    setFocusedIso(iso);
  }

  function findEnabledDate(start: Date, step: number, daysToSearch: number) {
    for (let offset = 0; offset < daysToSearch; offset += Math.abs(step)) {
      const candidate = addDays(start, offset * Math.sign(step));
      const year = candidate.getUTCFullYear();
      if ((step < 0 && year < 100) || (step > 0 && year > 9999)) break;
      const iso = formatIsoDate(candidate);
      if (step < 0 && min && iso < min) break;
      if (step > 0 && max && iso > max) break;
      if (!isDisabledDate(iso)) return candidate;
    }
    return null;
  }

  function findEnabledDateInMonth(target: Date) {
    const lastDay = new Date(
      Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
    ).getUTCDate();
    const day = target.getUTCDate();
    return (
      findEnabledDate(target, 1, lastDay - day + 1) ??
      findEnabledDate(addDays(target, -1), -1, day - 1)
    );
  }

  function findNextEnabledDate(date: Date, step: number) {
    return findEnabledDate(
      addDays(date, step),
      step,
      MAX_ARROW_SEARCH_DAYS - Math.abs(step) + 1,
    );
  }

  const isAtMinMonth =
    view.year < 100 || (view.year === 100 && view.month === 0);
  const isAtMaxMonth =
    view.year > 9999 || (view.year === 9999 && view.month === 11);

  function shiftMonth(delta: number) {
    const nextView = addMonths(view.year, view.month, delta);
    if (nextView.year < 100 || nextView.year > 9999) {
      return;
    }
    pendingFocusIso.current = null;
    setView(nextView);
    if (!isMonthControlled) {
      const currentFocused =
        parseIsoDate(focusedIso) ??
        new Date(Date.UTC(view.year, view.month, 1));
      const shifted = addMonthsClamped(currentFocused, delta);
      setFocusedIso(formatIsoDate(shifted));
    }
  }

  function handleDayKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    date: Date,
  ) {
    let next: Date | null;
    const horizontalStep = isElementRtl(event.currentTarget) ? -1 : 1;
    const offsetFromWeekStart =
      (date.getUTCDay() - resolvedWeekStartsOn + 7) % 7;
    switch (event.key) {
      case "ArrowLeft":
        next = findNextEnabledDate(date, -horizontalStep);
        break;
      case "ArrowRight":
        next = findNextEnabledDate(date, horizontalStep);
        break;
      case "ArrowUp":
        next = findNextEnabledDate(date, -7);
        break;
      case "ArrowDown":
        next = findNextEnabledDate(date, 7);
        break;
      case "Home":
        next = findEnabledDate(addDays(date, -offsetFromWeekStart), 1, 7);
        break;
      case "End":
        next = findEnabledDate(addDays(date, 6 - offsetFromWeekStart), -1, 7);
        break;
      case "PageUp":
        next = findEnabledDateInMonth(addMonthsClamped(date, -1));
        break;
      case "PageDown":
        next = findEnabledDateInMonth(addMonthsClamped(date, 1));
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next) moveFocusTo(next);
  }

  const classes = [styles.root, className].filter(Boolean).join(" ");

  return (
    <div ref={ref} data-slot="calendar" className={classes} {...rest}>
      <div data-slot="calendar-header" className={styles.header}>
        <button
          type="button"
          data-slot="calendar-previous"
          className={styles.navButton}
          aria-label={resolvedPreviousMonthLabel}
          disabled={disabled || isAtMinMonth}
          onClick={() => shiftMonth(-1)}
        >
          <PreviousIcon aria-hidden />
        </button>
        <span
          data-slot="calendar-month-label"
          className={styles.monthLabel}
          aria-live="polite"
        >
          {monthTitle}
        </span>
        <button
          type="button"
          data-slot="calendar-next"
          className={styles.navButton}
          aria-label={resolvedNextMonthLabel}
          disabled={disabled || isAtMaxMonth}
          onClick={() => shiftMonth(1)}
        >
          <NextIcon aria-hidden />
        </button>
      </div>
      <table
        data-slot="calendar-grid"
        className={styles.grid}
        aria-label={monthTitle}
        onMouseLeave={() => setHoveredIso(null)}
      >
        <thead>
          <tr>
            {weekdayLabels.map(({ weekdayIndex, label }) => (
              <th
                key={weekdayIndex}
                scope="col"
                data-slot="calendar-weekday"
                className={styles.weekday}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={formatIsoDate(week[0] ?? initialDate)}>
              {week.map((day) => {
                const iso = formatIsoDate(day);
                const outside = day.getUTCMonth() !== view.month;
                const dayDisabled = isDisabledDate(iso);
                const tabStop =
                  !dayDisabled && iso === effectiveFocusedIso ? 0 : -1;

                const rangeStart = isRangeMode && currentRangeValue?.start;
                const rangeEnd = isRangeMode && currentRangeValue?.end;
                const previewEnd =
                  isRangeMode && rangeStart && !rangeEnd ? hoveredIso : null;
                const rangeLow =
                  rangeStart && previewEnd
                    ? // biome-ignore lint/complexity/useMathMinMax: operands are ISO date strings, not numbers
                      previewEnd < rangeStart
                      ? previewEnd
                      : rangeStart
                    : rangeStart;
                const rangeHigh =
                  rangeStart && previewEnd
                    ? // biome-ignore lint/complexity/useMathMinMax: operands are ISO date strings, not numbers
                      previewEnd < rangeStart
                      ? rangeStart
                      : previewEnd
                    : rangeEnd;
                const hasMultiDayRange = Boolean(
                  rangeLow && rangeHigh && rangeLow !== rangeHigh,
                );
                const isRangeStart = isRangeMode && iso === rangeLow;
                const isRangeEnd = isRangeMode && iso === rangeHigh;
                const inRange =
                  isRangeMode &&
                  hasMultiDayRange &&
                  iso > (rangeLow ?? "") &&
                  iso < (rangeHigh ?? "");
                const selected = isRangeMode
                  ? isRangeStart || isRangeEnd
                  : iso === selectedIso;

                return (
                  <td
                    key={iso}
                    data-slot="calendar-cell"
                    className={styles.cell}
                  >
                    <button
                      ref={(node) => {
                        if (node) {
                          buttonRefs.current.set(iso, node);
                        } else {
                          buttonRefs.current.delete(iso);
                        }
                      }}
                      type="button"
                      data-slot="calendar-day"
                      className={styles.day}
                      aria-label={dayFormatter.format(day)}
                      data-date={iso}
                      aria-pressed={selected}
                      tabIndex={tabStop}
                      disabled={dayDisabled}
                      data-selected={selected ? "" : undefined}
                      data-outside={outside ? "" : undefined}
                      data-range-start={
                        hasMultiDayRange && isRangeStart ? "" : undefined
                      }
                      data-range-end={
                        hasMultiDayRange && isRangeEnd ? "" : undefined
                      }
                      data-in-range={inRange ? "" : undefined}
                      onClick={() =>
                        isRangeMode ? selectRangeDate(iso) : selectDate(iso)
                      }
                      onMouseEnter={() => {
                        if (isRangeMode) setHoveredIso(iso);
                      }}
                      onKeyDown={(event) => handleDayKeyDown(event, day)}
                    >
                      {day.getUTCDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
