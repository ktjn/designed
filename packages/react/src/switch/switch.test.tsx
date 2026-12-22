import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Field } from "../field/field";
import { Fieldset } from "../fieldset/fieldset";
import { Switch } from "./switch";

describe("Switch", () => {
  it("renders as an accessible switch", () => {
    render(<Switch aria-label="Enable notifications" />);
    const control = screen.getByRole("switch", {
      name: "Enable notifications",
    });
    expect(control.getAttribute("aria-checked")).toBe("false");
  });

  it("toggles on click", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Switch
        aria-label="Enable notifications"
        onCheckedChange={onCheckedChange}
      />,
    );
    await user.click(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("toggles via keyboard when focused", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Switch
        aria-label="Enable notifications"
        onCheckedChange={onCheckedChange}
      />,
    );
    await user.tab();
    await user.keyboard(" ");
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(<Switch aria-label="Enable notifications" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("positions the checked thumb with logical CSS rather than :dir()", async () => {
    const css = await readFile(
      path.join(
        path.dirname(fileURLToPath(import.meta.url)),
        "switch.module.css",
      ),
      "utf8",
    );
    expect(css).not.toContain(":dir(");
    expect(css).toMatch(
      /\.thumb\[data-checked\]\s*\{[^}]*(?:margin|inset)-inline-start:/,
    );
  });

  it("applies the small size class", () => {
    render(<Switch aria-label="Enable notifications" size="small" />);
    expect(screen.getByRole("switch").className).toContain("small");
  });

  it("applies the large size class", () => {
    render(<Switch aria-label="Enable notifications" size="large" />);
    expect(screen.getByRole("switch").className).toContain("large");
  });

  it("supports invalid, value, uncheckedValue, merged aria-describedby, and Fieldset disabled", () => {
    const { container, rerender } = render(
      <form>
        <Field>
          <Field.Label>Marketing emails</Field.Label>
          <Switch
            name="marketing"
            value="yes"
            uncheckedValue="no"
            invalid
            aria-describedby="extra-hint"
          />
          <Field.Description>Receive product updates.</Field.Description>
          <span id="extra-hint">Extra hint</span>
        </Field>
      </form>,
    );

    const control = screen.getByRole("switch", { name: "Marketing emails" });
    expect(control.getAttribute("aria-invalid")).toBe("true");
    expect(control.hasAttribute("data-invalid")).toBe(true);
    const describedBy = control.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain("extra-hint");
    expect(describedBy).toContain(
      screen.getByText("Receive product updates.").id,
    );

    const formData = new FormData(
      container.querySelector("form") as HTMLFormElement,
    );
    expect(formData.get("marketing")).toBe("no");

    rerender(
      <Fieldset disabled>
        <Switch aria-label="Marketing emails" />
      </Fieldset>,
    );
    expect(
      screen
        .getByRole("switch", { name: "Marketing emails" })
        .getAttribute("aria-disabled"),
    ).toBe("true");
  });
});
