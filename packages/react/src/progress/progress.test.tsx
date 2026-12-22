import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { Progress } from "./progress";

describe("Progress", () => {
  it("renders determinate progress with label and percentage", () => {
    render(<Progress value={60} label="Uploading" showValue />);
    const bar = screen.getByRole("progressbar", { name: "Uploading" });
    expect(bar.getAttribute("aria-valuenow")).toBe("60");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(screen.getByText(/60\s*%/)).toBeTruthy();
  });

  it("supports indeterminate progress when value is null", () => {
    render(<Progress value={null} aria-label="Preparing files" />);
    const bar = screen.getByRole("progressbar", { name: "Preparing files" });
    expect(bar.getAttribute("aria-valuenow")).toBeNull();
  });

  it("omits empty header for indeterminate progress with showValue, renders 0 label, and forwards locale", () => {
    const { container, rerender } = render(
      <Progress value={null} showValue aria-label="Loading" />,
    );
    expect(container.querySelector('[data-slot="progress-header"]')).toBeNull();

    rerender(
      <I18nProvider messages={{ locale: "de-DE" }}>
        <Progress value={50} label={0} showValue />
      </I18nProvider>,
    );
    expect(screen.getByRole("progressbar", { name: "0" })).toBeTruthy();
    expect(
      container.querySelector('[data-slot="progress-value"]')?.textContent,
    ).toBe(
      new Intl.NumberFormat("de-DE", { style: "percent" }).format(0.5),
    );
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <Progress value={40} label="Storage used" showValue />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
