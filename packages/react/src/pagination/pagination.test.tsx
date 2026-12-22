import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { Pagination } from "./pagination";

describe("Pagination", () => {
  it("marks current page and fires onPageChange for page, next, and previous", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={2} totalPages={5} onPageChange={onPageChange} />);

    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "2" }).getAttribute("aria-current"),
    ).toBe("page");

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    await user.click(screen.getByRole("button", { name: "5" }));
    expect(onPageChange).toHaveBeenCalledWith(5);
  });

  it("disables previous on page 1 and next on last page, and shows ellipsis for large ranges", () => {
    const { rerender } = render(
      <Pagination page={1} totalPages={10} onPageChange={vi.fn()} />,
    );
    expect(
      (screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(screen.getByText("…")).toBeTruthy();

    rerender(<Pagination page={10} totalPages={10} onPageChange={vi.fn()} />);
    expect(
      (screen.getByRole("button", { name: "Next" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it("sanitizes NaN, Infinity, fractional, and negative props without NaN buttons or loops", () => {
    const { rerender } = render(
      <Pagination
        page={Number.NaN}
        totalPages={Number.POSITIVE_INFINITY}
        siblingCount={Number.NaN}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "1" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "NaN" })).toBeNull();

    rerender(
      <Pagination
        page={2.8}
        totalPages={5.9}
        siblingCount={-2}
        onPageChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: "2" }).getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByRole("button", { name: "5" })).toBeTruthy();
  });

  it("does not render single-page ellipses hiding page 2 or totalPages - 1", () => {
    const { rerender } = render(
      <Pagination page={4} totalPages={10} onPageChange={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "2" })).toBeTruthy();
    expect(screen.getAllByText("…")).toHaveLength(1);

    rerender(<Pagination page={7} totalPages={10} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "9" })).toBeTruthy();
    expect(screen.getAllByText("…")).toHaveLength(1);
  });

  it("uses I18nProvider labels and omits default aria-label when aria-labelledby is set", () => {
    render(
      <I18nProvider
        messages={{
          previous: "Zurück",
          next: "Weiter",
          pagination: "Seitennummerierung",
        }}
      >
        <Pagination page={2} totalPages={5} onPageChange={vi.fn()} />
        <h2 id="pages-heading">Result pages</h2>
        <Pagination
          aria-labelledby="pages-heading"
          page={2}
          totalPages={5}
          onPageChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(
      screen.getByRole("navigation", { name: "Seitennummerierung" }),
    ).toBeTruthy();
    const labelled = screen.getByRole("navigation", { name: "Result pages" });
    expect(labelled.hasAttribute("aria-label")).toBe(false);
    expect(screen.getAllByRole("button", { name: "Zurück" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Weiter" })).toHaveLength(2);
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <Pagination page={4} totalPages={9} onPageChange={vi.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
