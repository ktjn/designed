import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Field } from "../field/field";
import { Input } from "../input/input";
import { Fieldset } from "./fieldset";

describe("Fieldset", () => {
  it("groups controls under a semantic legend", () => {
    render(
      <Fieldset>
        <Fieldset.Legend>Billing details</Fieldset.Legend>
        <Input aria-label="Company" />
      </Fieldset>,
    );
    expect(screen.getByRole("group", { name: "Billing details" })).toBeTruthy();
  });

  it("propagates disabled state to child controls", () => {
    render(
      <Fieldset disabled>
        <Fieldset.Legend>Locked section</Fieldset.Legend>
        <Input aria-label="Account ID" />
      </Fieldset>,
    );
    const group = screen.getByRole("group", { name: "Locked section" });
    const input = screen.getByRole("textbox", { name: "Account ID" });
    expect((group as HTMLFieldSetElement).disabled).toBe(true);
    expect(input.matches(":disabled")).toBe(true);
  });

  it("propagates disabled state to nested Field and nested Fieldset components", () => {
    const { container } = render(
      <Fieldset disabled>
        <Fieldset.Legend>Outer</Fieldset.Legend>
        <Fieldset data-testid="inner-fieldset">
          <Fieldset.Legend>Inner</Fieldset.Legend>
          <Field>
            <Field.Label>Email</Field.Label>
            <Input name="email" />
          </Field>
        </Fieldset>
      </Fieldset>,
    );

    const innerFieldset = screen.getByTestId(
      "inner-fieldset",
    ) as HTMLFieldSetElement;
    const fieldRoot = container.querySelector('[data-slot="field"]');
    const input = screen.getByRole("textbox", {
      name: "Email",
    }) as HTMLInputElement;

    expect(innerFieldset.disabled).toBe(true);
    expect(fieldRoot?.getAttribute("data-disabled")).toBe("true");
    expect(input.disabled).toBe(true);
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <Fieldset>
        <Fieldset.Legend>Contact</Fieldset.Legend>
        <Input aria-label="Email" />
      </Fieldset>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
