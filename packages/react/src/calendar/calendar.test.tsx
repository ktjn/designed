import type { IconProps } from "@ktjn/designed-icons";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { IconProvider } from "../designed-provider/icon-provider.js";
import { Calendar, type CalendarProps } from "./calendar";

function calendarDay(iso: string, locale?: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

function CustomChevronIcon(props: IconProps) {
  return <svg data-testid="custom-icon" {...props} />;
}

describe("Calendar", () => {
  it("selects a date and emits an ISO YYYY-MM-DD string", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar defaultValue="2026-05-15" onValueChange={onValueChange} />,
    );

    await user.click(
      screen.getByRole("button", { name: calendarDay("2026-05-20") }),
    );
    expect(onValueChange).toHaveBeenCalledWith("2026-05-20");
  });

  it("omits children from CalendarProps", () => {
    const props: CalendarProps = {
      defaultValue: "2026-05-15",
      // @ts-expect-error Calendar renders its own grid and does not accept children
      children: null,
    };
    expect(props.defaultValue).toBe("2026-05-15");
  });

  it("syncs the displayed month and roving focus when controlled value changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Calendar value="2026-01-15" />);

    expect(
      screen.getByRole("button", { name: calendarDay("2026-01-15") }),
    ).toBeTruthy();

    rerender(<Calendar value="2026-12-20" />);
    const dec20 = screen.getByRole("button", {
      name: calendarDay("2026-12-20"),
    });
    expect(dec20.getAttribute("aria-pressed")).toBe("true");
    expect(dec20.getAttribute("tabindex")).toBe("0");

    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(
      screen.getByRole("button", { name: calendarDay("2026-11-15") }),
    ).toBeTruthy();

    rerender(<Calendar value="2026-12-20" />);
    expect(
      screen.getByRole("button", { name: calendarDay("2026-11-15") }),
    ).toBeTruthy();
  });

  it("navigates months and respects min/max bounds", async () => {
    const user = userEvent.setup();
    render(
      <Calendar defaultValue="2026-05-15" min="2026-05-10" max="2026-05-20" />,
    );

    const beforeMin = screen.getByRole("button", {
      name: calendarDay("2026-05-09"),
    }) as HTMLButtonElement;
    expect(beforeMin.disabled).toBe(true);

    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(
      screen.getByRole("button", { name: calendarDay("2026-06-01") }),
    ).toBeTruthy();
  });

  it("keeps an enabled day tabbable after navigating to another month", async () => {
    const user = userEvent.setup();
    render(<Calendar defaultValue="2026-05-15" />);

    await user.click(screen.getByRole("button", { name: "Next month" }));

    const tabbableDays = Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        '[data-slot="calendar-day"][tabindex="0"]',
      ),
    );
    expect(tabbableDays).toHaveLength(1);
    expect((tabbableDays[0] as HTMLButtonElement).disabled).toBe(false);
  });

  it("clamps PageDown across month-end boundaries without skipping February", async () => {
    const user = userEvent.setup();
    render(<Calendar defaultValue="2026-01-31" />);

    const jan31 = screen.getByRole("button", {
      name: calendarDay("2026-01-31"),
    });
    jan31.focus();
    await user.keyboard("{PageDown}");

    const feb28 = screen.getByRole("button", {
      name: calendarDay("2026-02-28"),
    });
    expect(feb28.getAttribute("tabindex")).toBe("0");
  });

  it("starts weeks on Monday for sv-SE locale and aligns Home/End to Monday-Sunday", async () => {
    const user = userEvent.setup();
    render(<Calendar defaultValue="2026-06-17" locale="sv-SE" />);

    const headers = screen.getAllByRole("columnheader");
    expect(headers[0]?.textContent?.toLowerCase()).toMatch(/^m/);

    const wed = screen.getByRole("button", {
      name: calendarDay("2026-06-17", "sv-SE"),
    });
    wed.focus();
    await user.keyboard("{Home}");
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-06-15", "sv-SE") })
        .getAttribute("tabindex"),
    ).toBe("0");

    await user.keyboard("{End}");
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-06-21", "sv-SE") })
        .getAttribute("tabindex"),
    ).toBe("0");
  });

  it("disables dates matched by isDateDisabled", () => {
    render(
      <Calendar
        defaultValue="2026-05-15"
        isDateDisabled={(iso) => iso === "2026-05-16"}
      />,
    );
    const disabledDay = screen.getByRole("button", {
      name: calendarDay("2026-05-16"),
    }) as HTMLButtonElement;
    expect(disabledDay.disabled).toBe(true);
    const enabledDay = screen.getByRole("button", {
      name: calendarDay("2026-05-17"),
    }) as HTMLButtonElement;
    expect(enabledDay.disabled).toBe(false);
  });

  it("moves focus past disabled days across a month boundary in both directions", async () => {
    const user = userEvent.setup();
    render(
      <Calendar
        defaultValue="2026-01-30"
        min="2026-01-30"
        max="2026-02-02"
        isDateDisabled={(iso) => iso === "2026-01-31" || iso === "2026-02-01"}
      />,
    );

    screen.getByRole("button", { name: calendarDay("2026-01-30") }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: calendarDay("2026-01-30") }),
    );
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: calendarDay("2026-02-02") }),
    );
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: calendarDay("2026-02-02") }),
    );
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: calendarDay("2026-01-30") }),
    );
  });

  it("crosses a longer disabled span within the date bounds", async () => {
    const user = userEvent.setup();
    render(
      <Calendar
        defaultValue="2026-01-01"
        min="2026-01-01"
        max="2026-03-01"
        isDateDisabled={(iso) => iso > "2026-01-01" && iso < "2026-03-01"}
      />,
    );

    screen.getByRole("button", { name: calendarDay("2026-01-01") }).focus();
    await user.keyboard("{ArrowRight}");
    const march = screen.getByRole("table", { name: "March 2026" });
    expect(march.contains(document.activeElement)).toBe(true);
    expect(document.activeElement?.getAttribute("data-date")).toBe(
      "2026-03-01",
    );
  });

  it.each([
    ["0100-01-01", "ArrowLeft"],
    ["9999-12-31", "ArrowRight"],
  ])("keeps focus at the supported ISO boundary %s", async (iso, key) => {
    const user = userEvent.setup();
    render(<Calendar defaultValue={iso} />);

    const day = screen.getByRole("button", { name: calendarDay(iso) });
    day.focus();
    await user.keyboard(`{${key}}`);
    expect(document.activeElement).toBe(day);
  });

  it("keeps focus on the day if no nearby dates are enabled", async () => {
    const user = userEvent.setup();
    render(
      <Calendar
        defaultValue="2026-05-15"
        isDateDisabled={(iso) => iso !== "2026-05-15"}
      />,
    );

    const enabledDay = screen.getByRole("button", {
      name: calendarDay("2026-05-15"),
    });
    enabledDay.focus();
    await user.keyboard("{ArrowRight}{ArrowDown}{PageDown}{Home}{End}");
    expect(document.activeElement).toBe(enabledDay);
    expect(enabledDay.getAttribute("tabindex")).toBe("0");
  });

  it("does not move down to an enabled day beyond the arrow search limit", async () => {
    const user = userEvent.setup();
    render(
      <Calendar
        defaultValue="2026-01-01"
        isDateDisabled={(iso) => iso !== "2026-01-01" && iso !== "2027-01-07"}
      />,
    );

    const enabledDay = screen.getByRole("button", {
      name: calendarDay("2026-01-01"),
    });
    enabledDay.focus();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement?.getAttribute("data-date")).toBe(
      "2026-01-01",
    );
  });

  it("supports a controlled month independent of the selected value", async () => {
    const user = userEvent.setup();
    const onMonthChange = vi.fn();
    const { rerender } = render(
      <Calendar
        defaultValue="2026-05-15"
        month="2026-08"
        onMonthChange={onMonthChange}
      />,
    );
    expect(
      screen.getByRole("button", { name: calendarDay("2026-08-01") }),
    ).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(onMonthChange).toHaveBeenCalledWith("2026-09");
    // Controlled month prop hasn't changed yet, so the view stays on August.
    expect(
      screen.getByRole("button", { name: calendarDay("2026-08-01") }),
    ).toBeTruthy();

    rerender(
      <Calendar
        defaultValue="2026-05-15"
        month="2026-09"
        onMonthChange={onMonthChange}
      />,
    );
    expect(
      screen.getByRole("button", { name: calendarDay("2026-09-01") }),
    ).toBeTruthy();
  });

  it("initializes the displayed month from defaultMonth when uncontrolled", () => {
    render(<Calendar defaultValue="2026-05-15" defaultMonth="2026-11" />);
    expect(
      screen.getByRole("button", { name: calendarDay("2026-11-01") }),
    ).toBeTruthy();
  });

  it("selects a start then end date in range mode", async () => {
    const user = userEvent.setup();
    const onRangeValueChange = vi.fn();
    render(
      <Calendar
        mode="range"
        defaultMonth="2026-05"
        onRangeValueChange={onRangeValueChange}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: calendarDay("2026-05-10") }),
    );
    expect(onRangeValueChange).toHaveBeenLastCalledWith({
      start: "2026-05-10",
      end: undefined,
    });

    await user.click(
      screen.getByRole("button", { name: calendarDay("2026-05-15") }),
    );
    expect(onRangeValueChange).toHaveBeenLastCalledWith({
      start: "2026-05-10",
      end: "2026-05-15",
    });

    const start = screen.getByRole("button", {
      name: calendarDay("2026-05-10"),
    });
    const end = screen.getByRole("button", { name: calendarDay("2026-05-15") });
    const between = screen.getByRole("button", {
      name: calendarDay("2026-05-12"),
    });
    expect(start.hasAttribute("data-range-start")).toBe(true);
    expect(end.hasAttribute("data-range-end")).toBe(true);
    expect(between.hasAttribute("data-in-range")).toBe(true);
  });

  it("swaps start/end in range mode when the second click is before the first", async () => {
    const user = userEvent.setup();
    const onRangeValueChange = vi.fn();
    render(
      <Calendar
        mode="range"
        defaultMonth="2026-05"
        onRangeValueChange={onRangeValueChange}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: calendarDay("2026-05-15") }),
    );
    await user.click(
      screen.getByRole("button", { name: calendarDay("2026-05-10") }),
    );
    expect(onRangeValueChange).toHaveBeenLastCalledWith({
      start: "2026-05-10",
      end: "2026-05-15",
    });
  });

  it("starts a new range after a complete range is clicked again", async () => {
    const user = userEvent.setup();
    const onRangeValueChange = vi.fn();
    render(
      <Calendar
        mode="range"
        defaultMonth="2026-05"
        rangeValue={{ start: "2026-05-10", end: "2026-05-15" }}
        onRangeValueChange={onRangeValueChange}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: calendarDay("2026-05-20") }),
    );
    expect(onRangeValueChange).toHaveBeenLastCalledWith({
      start: "2026-05-20",
      end: undefined,
    });
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(<Calendar defaultValue="2026-05-15" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders the overridden chevron icon from IconProvider", () => {
    render(
      <IconProvider overrides={{ chevronLeft: CustomChevronIcon }}>
        <Calendar defaultValue="2026-05-15" />
      </IconProvider>,
    );
    expect(screen.getAllByTestId("custom-icon")).toHaveLength(1);
  });

  it("uses month-navigation labels from I18nProvider but lets explicit props win", () => {
    const { rerender } = render(
      <I18nProvider
        messages={{
          previousMonth: "Mois précédent",
          nextMonth: "Mois suivant",
        }}
      >
        <Calendar defaultValue="2026-05-15" />
      </I18nProvider>,
    );
    expect(screen.getByRole("button", { name: "Mois précédent" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mois suivant" })).toBeTruthy();

    rerender(
      <I18nProvider
        messages={{
          previousMonth: "Mois précédent",
          nextMonth: "Mois suivant",
        }}
      >
        <Calendar
          defaultValue="2026-05-15"
          previousMonthLabel="Back"
          nextMonthLabel="Forward"
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Forward" })).toBeTruthy();
  });

  it("clears the displayed range when controlled rangeValue is null", () => {
    const { rerender } = render(
      <Calendar
        mode="range"
        defaultMonth="2026-05"
        defaultRangeValue={{ start: "2026-05-10", end: "2026-05-15" }}
        rangeValue={{ start: "2026-05-10", end: "2026-05-15" }}
      />,
    );
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-05-10") })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    rerender(
      <Calendar
        mode="range"
        defaultMonth="2026-05"
        defaultRangeValue={{ start: "2026-05-10", end: "2026-05-15" }}
        rangeValue={null}
      />,
    );
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-05-10") })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-05-12") })
        .hasAttribute("data-in-range"),
    ).toBe(false);
  });

  it("inherits locale from I18nProvider when locale prop is omitted", () => {
    render(
      <I18nProvider messages={{ locale: "fr-FR" }}>
        <Calendar defaultValue="2026-06-17" />
      </I18nProvider>,
    );
    expect(screen.getByRole("table", { name: /juin 2026/i })).toBeTruthy();
  });

  it("clears range hover preview when pointer leaves the calendar grid", async () => {
    const user = userEvent.setup();
    render(<Calendar mode="range" defaultMonth="2026-05" />);

    await user.click(
      screen.getByRole("button", { name: calendarDay("2026-05-10") }),
    );
    await user.hover(
      screen.getByRole("button", { name: calendarDay("2026-05-15") }),
    );
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-05-12") })
        .hasAttribute("data-in-range"),
    ).toBe(true);

    fireEvent.mouseLeave(screen.getByRole("table"));
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-05-12") })
        .hasAttribute("data-in-range"),
    ).toBe(false);
  });

  it("syncs displayed month and focus when controlled rangeValue start changes", () => {
    const { rerender } = render(
      <Calendar mode="range" rangeValue={{ start: "2026-01-10" }} />,
    );
    expect(
      screen.getByRole("button", { name: calendarDay("2026-01-10") }),
    ).toBeTruthy();

    rerender(
      <Calendar
        mode="range"
        rangeValue={{ start: "2026-11-12", end: "2026-11-18" }}
      />,
    );
    const nov12 = screen.getByRole("button", {
      name: calendarDay("2026-11-12"),
    });
    expect(nov12.getAttribute("tabindex")).toBe("0");
    expect(nov12.getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps rounded corners on single-day ranges by omitting corner-flattening attributes", () => {
    render(
      <Calendar
        mode="range"
        defaultMonth="2026-05"
        rangeValue={{ start: "2026-05-10", end: "2026-05-10" }}
      />,
    );
    const day = screen.getByRole("button", { name: calendarDay("2026-05-10") });
    expect(day.getAttribute("aria-pressed")).toBe("true");
    expect(day.hasAttribute("data-selected")).toBe(true);
    expect(day.hasAttribute("data-range-start")).toBe(false);
    expect(day.hasAttribute("data-range-end")).toBe(false);
  });

  it("clamps month navigation at 0100-01 and 9999-12 and disables boundary nav buttons", () => {
    const { rerender } = render(<Calendar defaultMonth="0100-01" />);
    expect(
      (
        screen.getByRole("button", {
          name: "Previous month",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Next month" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);

    rerender(<Calendar month="9999-12" />);
    expect(
      (screen.getByRole("button", { name: "Next month" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "Previous month",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
  });

  it("does not mutate focusedIso on shiftMonth when month is controlled and preserves pending focus across async month update", async () => {
    const user = userEvent.setup();
    const onMonthChange = vi.fn();
    const { rerender } = render(
      <Calendar
        defaultValue="2026-05-15"
        month="2026-05"
        onMonthChange={onMonthChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(onMonthChange).toHaveBeenCalledWith("2026-06");
    expect(
      screen
        .getByRole("button", { name: calendarDay("2026-05-15") })
        .getAttribute("tabindex"),
    ).toBe("0");

    const may15 = screen.getByRole("button", {
      name: calendarDay("2026-05-15"),
    });
    may15.focus();
    await user.keyboard("{PageDown}");
    expect(onMonthChange).toHaveBeenLastCalledWith("2026-06");

    rerender(
      <Calendar
        defaultValue="2026-05-15"
        month="2026-06"
        onMonthChange={onMonthChange}
      />,
    );
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: calendarDay("2026-06-15") }),
    );
  });

  it("inverts ArrowLeft and ArrowRight stepping in RTL direction", async () => {
    const user = userEvent.setup();
    render(<Calendar dir="rtl" defaultValue="2026-05-15" />);
    const may15 = screen.getByRole("button", {
      name: calendarDay("2026-05-15"),
    });
    may15.focus();
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: calendarDay("2026-05-16") }),
    );
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: calendarDay("2026-05-15") }),
    );
  });
});
