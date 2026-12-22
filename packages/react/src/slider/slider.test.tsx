import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Field } from "../field/field";
import { Fieldset } from "../fieldset/fieldset";
import { Slider } from "./slider";

describe("Slider", () => {
  it("renders a single-value slider and updates via keyboard", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Slider
        aria-label="Volume"
        defaultValue={50}
        min={0}
        max={100}
        step={10}
        onValueChange={onValueChange}
      />,
    );
    const thumb = screen.getByRole("slider", { name: "Volume" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("50");
    thumb.focus();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenCalledWith(60);
  });

  it("renders two thumbs for range values", () => {
    render(
      <Slider
        aria-label="Price range"
        defaultValue={[20, 80]}
        min={0}
        max={100}
      />,
    );
    const sliders = screen.getAllByRole("slider");
    expect(sliders).toHaveLength(2);
    expect(sliders[0]?.getAttribute("aria-valuenow")).toBe("20");
    expect(sliders[1]?.getAttribute("aria-valuenow")).toBe("80");
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <Slider aria-label="Brightness" defaultValue={40} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("wires Field label, merged describedBy, and invalid only on the range input", async () => {
    const { container } = render(
      <Field invalid>
        <Field.Label>Volume</Field.Label>
        <Slider defaultValue={30} aria-describedby="extra-help" />
        <Field.Description>Adjust speaker volume.</Field.Description>
        <Field.Error>Volume is too low.</Field.Error>
        <span id="extra-help">Extra help</span>
      </Field>,
    );

    const root = container.querySelector('[data-slot="slider"]') as HTMLElement;
    const slider = screen.getByRole("slider", { name: "Volume" });

    expect(root.hasAttribute("aria-invalid")).toBe(false);
    expect(root.hasAttribute("data-invalid")).toBe(true);
    expect(slider.getAttribute("aria-invalid")).toBe("true");

    const describedBy = slider.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain("extra-help");
    expect(describedBy).toContain(
      screen.getByText("Adjust speaker volume.").id,
    );
    expect(describedBy).toContain(screen.getByText("Volume is too low.").id);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("supports explicit invalid prop, Fieldset disabled, and guards empty array values", () => {
    const { container, rerender } = render(
      <Slider aria-label="Threshold" defaultValue={[]} invalid />,
    );
    const root = container.querySelector('[data-slot="slider"]') as HTMLElement;
    const slider = screen.getByRole("slider", { name: "Threshold" });
    expect(root.hasAttribute("data-invalid")).toBe(true);
    expect(slider.getAttribute("aria-invalid")).toBe("true");

    rerender(
      <Fieldset disabled>
        <Slider aria-label="Threshold" defaultValue={50} />
      </Fieldset>,
    );
    expect(
      (screen.getByRole("slider", { name: "Threshold" }) as HTMLInputElement)
        .disabled,
    ).toBe(true);
  });
});
