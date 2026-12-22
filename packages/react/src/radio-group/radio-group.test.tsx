import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Field } from "../field/field";
import { Fieldset } from "../fieldset/fieldset";
import { RadioGroup } from "./radio-group";

describe("RadioGroup", () => {
  it("renders a group of accessible radio buttons", () => {
    render(
      <RadioGroup aria-label="Plan">
        <RadioGroup.Item value="basic">Basic</RadioGroup.Item>
        <RadioGroup.Item value="pro">Pro</RadioGroup.Item>
      </RadioGroup>,
    );
    expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
  });

  it("selects an item on click and reports the value via onValueChange", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Plan" onValueChange={onValueChange}>
        <RadioGroup.Item value="basic">Basic</RadioGroup.Item>
        <RadioGroup.Item value="pro">Pro</RadioGroup.Item>
      </RadioGroup>,
    );
    await user.click(screen.getByText("Pro"));
    expect(onValueChange).toHaveBeenCalledWith("pro", expect.anything());
  });

  it("moves selection between items with arrow keys", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Plan" onValueChange={onValueChange}>
        <RadioGroup.Item value="basic">Basic</RadioGroup.Item>
        <RadioGroup.Item value="pro">Pro</RadioGroup.Item>
      </RadioGroup>,
    );
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(onValueChange).toHaveBeenCalledWith("pro", expect.anything());
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <RadioGroup aria-label="Plan">
        <RadioGroup.Item value="basic">Basic</RadioGroup.Item>
        <RadioGroup.Item value="pro">Pro</RadioGroup.Item>
      </RadioGroup>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("integrates with Field label, merged describedBy, invalid prop, and Fieldset disabled", async () => {
    const { container, rerender } = render(
      <Field invalid>
        <Field.Label>Plan</Field.Label>
        <RadioGroup aria-describedby="extra-hint">
          <RadioGroup.Item value="basic">Basic</RadioGroup.Item>
          <RadioGroup.Item value="pro">Pro</RadioGroup.Item>
        </RadioGroup>
        <Field.Description>Select a plan.</Field.Description>
        <Field.Error>Plan is required.</Field.Error>
        <span id="extra-hint">Extra hint</span>
      </Field>,
    );

    const group = screen.getByRole("radiogroup", { name: "Plan" });
    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(group.hasAttribute("data-invalid")).toBe(true);
    const describedBy = group.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain("extra-hint");
    expect(describedBy).toContain(screen.getByText("Select a plan.").id);
    expect(describedBy).toContain(screen.getByText("Plan is required.").id);
    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <Fieldset disabled>
        <RadioGroup aria-label="Plan" invalid>
          <RadioGroup.Item value="basic">Basic</RadioGroup.Item>
          <RadioGroup.Item value="pro">Pro</RadioGroup.Item>
        </RadioGroup>
      </Fieldset>,
    );
    const disabledGroup = screen.getByRole("radiogroup", { name: "Plan" });
    expect(disabledGroup.hasAttribute("data-invalid")).toBe(true);
    expect(disabledGroup.getAttribute("aria-invalid")).toBe("true");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio.getAttribute("aria-disabled")).toBe("true");
    }
  });
});
