import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider";
import { Field } from "../field/field";
import { Fieldset } from "../fieldset/fieldset";
import { SearchInput } from "./search-input";

describe("SearchInput", () => {
  it("reports typed value and shows a clear button once there is text", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<SearchInput aria-label="Search" onValueChange={onValueChange} />);

    const input = screen.getByRole("searchbox", { name: "Search" });
    expect(screen.queryByRole("button")).toBeNull();

    await user.type(input, "hello");
    expect(onValueChange).toHaveBeenLastCalledWith("hello");
    expect(screen.getByRole("button", { name: "Clear search" })).toBeTruthy();
  });

  it("clears the value when the clear button is clicked and calls onClear", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(
      <SearchInput
        aria-label="Search"
        defaultValue="hello"
        onClear={onClear}
      />,
    );
    const input = screen.getByRole("searchbox", {
      name: "Search",
    }) as HTMLInputElement;
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(input.value).toBe("");
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("clears the value on Escape", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(
      <SearchInput
        aria-label="Search"
        defaultValue="hello"
        onClear={onClear}
      />,
    );
    const input = screen.getByRole("searchbox", {
      name: "Search",
    }) as HTMLInputElement;
    input.focus();
    await user.keyboard("{Escape}");
    expect(input.value).toBe("");
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("reflects invalid state from Field context", () => {
    render(
      <Field invalid>
        <Field.Label>Search</Field.Label>
        <SearchInput />
      </Field>,
    );
    expect(
      screen
        .getByRole("searchbox", { name: "Search" })
        .getAttribute("aria-invalid"),
    ).toBe("true");
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <SearchInput aria-label="Search" defaultValue="hello" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("returns focus to the input when cleared via the clear button and forwards ref", async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();
    render(<SearchInput ref={ref} aria-label="Search" defaultValue="hello" />);
    const input = screen.getByRole("searchbox", { name: "Search" });
    expect(ref.current).toBe(input);

    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(document.activeElement).toBe(input);
  });

  it("hides the clear button and blocks Escape clearing when disabled, in disabled Field/Fieldset, or readOnly", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    const onValueChange = vi.fn();

    const { rerender } = render(
      <SearchInput
        aria-label="Search"
        defaultValue="hello"
        readOnly
        onClear={onClear}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    const readOnlyInput = screen.getByRole("searchbox", {
      name: "Search",
    }) as HTMLInputElement;
    readOnlyInput.focus();
    await user.keyboard("{Escape}");
    expect(readOnlyInput.value).toBe("hello");
    expect(onClear).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();

    rerender(
      <Field disabled>
        <Field.Label>Search</Field.Label>
        <SearchInput defaultValue="hello" onClear={onClear} />
      </Field>,
    );
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    expect(
      (screen.getByRole("searchbox", { name: "Search" }) as HTMLInputElement)
        .disabled,
    ).toBe(true);

    rerender(
      <Fieldset disabled>
        <SearchInput
          aria-label="Search"
          defaultValue="hello"
          onClear={onClear}
        />
      </Fieldset>,
    );
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    expect(
      (screen.getByRole("searchbox", { name: "Search" }) as HTMLInputElement)
        .disabled,
    ).toBe(true);
  });

  it("resets uncontrolled value on parent form reset", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <SearchInput aria-label="Search" defaultValue="initial" />
      </form>,
    );
    const input = screen.getByRole("searchbox", {
      name: "Search",
    }) as HTMLInputElement;
    await user.type(input, " updated");
    expect(input.value).toBe("initial updated");

    fireEvent.reset(input.form as HTMLFormElement);
    expect(input.value).toBe("initial");
  });

  it("uses clearSearch from I18nProvider while allowing explicit clearLabel override", () => {
    const { rerender } = render(
      <I18nProvider messages={{ clearSearch: "Effacer la recherche" }}>
        <SearchInput aria-label="Search" defaultValue="hello" />
      </I18nProvider>,
    );
    expect(
      screen.getByRole("button", { name: "Effacer la recherche" }),
    ).toBeTruthy();

    rerender(
      <I18nProvider messages={{ clearSearch: "Effacer la recherche" }}>
        <SearchInput
          aria-label="Search"
          defaultValue="hello"
          clearLabel="Reset query"
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("button", { name: "Reset query" })).toBeTruthy();
  });
});
