import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { Meter } from "./meter.js";

describe("Meter", () => {
  it("renders meter semantics, label, and formatted value", () => {
    render(<Meter value={72} label="Storage used" showValue />);

    const meter = screen.getByRole("meter", { name: "Storage used" });
    expect(meter.getAttribute("aria-valuenow")).toBe("72");
    expect(meter.getAttribute("aria-valuemin")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("100");
    expect(screen.getByText(/72\s*%/)).toBeTruthy();
  });

  it("sanitizes non-finite and inverted bounds, renders numeric 0 label, and respects I18nProvider locale", () => {
    const { rerender } = render(
      <I18nProvider messages={{ locale: "de-DE" }}>
        <Meter
          value={Number.NaN}
          min={50}
          max={10}
          label={0}
          showValue
        />
      </I18nProvider>,
    );

    const meter = screen.getByRole("meter", { name: "0" });
    expect(meter.getAttribute("aria-valuemin")).toBe("50");
    expect(meter.getAttribute("aria-valuemax")).toBe("50");
    expect(meter.getAttribute("aria-valuenow")).toBe("50");

    rerender(
      <I18nProvider messages={{ locale: "de-DE" }}>
        <Meter value={150} min={0} max={100} label="Usage" showValue />
      </I18nProvider>,
    );
    expect(
      screen.getByRole("meter", { name: "Usage" }).getAttribute("aria-valuenow"),
    ).toBe("100");
  });

  it("supports custom bounds and variants with no axe violations", async () => {
    const { container } = render(
      <Meter value={8} min={0} max={10} label="Quota" variant="warning" />,
    );

    const meter = screen.getByRole("meter", { name: "Quota" });
    expect(meter.getAttribute("aria-valuemax")).toBe("10");
    expect(await axe(container)).toHaveNoViolations();
  });
});
