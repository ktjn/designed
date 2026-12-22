import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Field } from "../field/field";
import { Fieldset } from "../fieldset/fieldset";
import { Toggle } from "../toggle/toggle";
import { ToggleGroup } from "./toggle-group";

describe("ToggleGroup", () => {
  it("manages single selection by default", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        aria-label="Text alignment"
        defaultValue={["left"]}
        onValueChange={onValueChange}
      >
        <Toggle value="left">Left</Toggle>
        <Toggle value="center">Center</Toggle>
        <Toggle value="right">Right</Toggle>
      </ToggleGroup>,
    );

    const left = screen.getByRole("button", { name: "Left" });
    const center = screen.getByRole("button", { name: "Center" });
    expect(left.getAttribute("aria-pressed")).toBe("true");
    expect(center.getAttribute("aria-pressed")).toBe("false");

    await user.click(center);
    expect(onValueChange).toHaveBeenCalledWith(["center"]);
    expect(left.getAttribute("aria-pressed")).toBe("false");
    expect(center.getAttribute("aria-pressed")).toBe("true");
  });

  it("supports multiple selection", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        aria-label="Text formatting"
        multiple
        defaultValue={["bold"]}
        onValueChange={onValueChange}
      >
        <Toggle value="bold">Bold</Toggle>
        <Toggle value="italic">Italic</Toggle>
      </ToggleGroup>,
    );

    await user.click(screen.getByRole("button", { name: "Italic" }));
    expect(onValueChange).toHaveBeenCalledWith(["bold", "italic"]);
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <ToggleGroup aria-label="View mode" defaultValue={["list"]}>
        <Toggle value="list">List</Toggle>
        <Toggle value="grid">Grid</Toggle>
      </ToggleGroup>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("integrates with Field and Fieldset contexts", () => {
    const { rerender } = render(
      <Field invalid>
        <Field.Label>Formatting</Field.Label>
        <ToggleGroup defaultValue={["bold"]} aria-describedby="extra-help">
          <Toggle value="bold">Bold</Toggle>
          <Toggle value="italic">Italic</Toggle>
        </ToggleGroup>
        <Field.Description>Select text styles.</Field.Description>
        <Field.Error>Choose at least one.</Field.Error>
        <span id="extra-help">Extra help</span>
      </Field>,
    );

    const group = screen.getByRole("group", { name: "Formatting" });
    expect(group.getAttribute("aria-invalid")).toBe("true");
    const describedBy = group.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain("extra-help");
    expect(describedBy).toContain(screen.getByText("Select text styles.").id);
    expect(describedBy).toContain(screen.getByText("Choose at least one.").id);

    rerender(
      <Fieldset disabled>
        <ToggleGroup aria-label="Formatting" defaultValue={["bold"]}>
          <Toggle value="bold">Bold</Toggle>
          <Toggle value="italic">Italic</Toggle>
        </ToggleGroup>
      </Fieldset>,
    );
    expect(
      (screen.getByRole("button", { name: "Bold" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});
