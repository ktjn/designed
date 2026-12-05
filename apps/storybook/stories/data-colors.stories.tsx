import { Theme } from "@ktjn/designed-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId } from "react";
import { expect, within } from "storybook/test";
import styles from "./data-colors.module.css";

const meta = {
  title: "Tokens/Data Colors",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;

const series = [
  "checkout",
  "payments",
  "search",
  "inventory",
  "auth",
  "catalog",
  "shipping",
  "gateway",
] as const;

const width = 480;
const height = 180;
const points = 12;

function seriesPath(index: number) {
  const coordinates = Array.from({ length: points }, (_, step) => {
    const wave = Math.sin(step / 2 + index) * 14;
    const trend = index * 16 + step * 2;
    const x = (step / (points - 1)) * width;
    const y = height - 20 - trend - wave;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `M${coordinates.join("L")}`;
}

function SeriesPanel({ scheme }: { scheme: "light" | "dark" }) {
  const heading = useId();
  return (
    <Theme colorScheme={scheme} className={styles.panel}>
      <section aria-labelledby={heading}>
        <h2 id={heading}>
          {scheme === "light" ? "Light" : "Dark"}: p95 latency by service
        </h2>
        <ul className={styles.legend} aria-label="Series">
          {series.map((name, index) => (
            <li key={name}>
              <span
                className={styles.swatch}
                data-testid={`${scheme}-swatch-${index + 1}`}
                style={{
                  background: `var(--ds-color-data-series-${index + 1})`,
                }}
              />
              {name}
            </li>
          ))}
          <li>
            <span
              className={styles.swatch}
              data-testid={`${scheme}-swatch-other`}
              style={{ background: "var(--ds-color-data-series-other)" }}
            />
            other
          </li>
        </ul>
        <svg
          className={styles.chart}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Line chart of p95 latency for ${series.length} services`}
        >
          {[0.25, 0.5, 0.75].map((ratio) => (
            <line
              key={ratio}
              className={styles.grid}
              x1={0}
              x2={width}
              y1={height * ratio}
              y2={height * ratio}
            />
          ))}
          {series.map((name, index) => (
            <path
              key={name}
              d={seriesPath(index)}
              fill="none"
              stroke={`var(--ds-color-data-series-${index + 1})`}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </svg>
      </section>
    </Theme>
  );
}

export const Series: StoryObj = {
  render: () => (
    <main className={styles.board}>
      <SeriesPanel scheme="light" />
      <SeriesPanel scheme="dark" />
    </main>
  ),
};

function luminance(color: string) {
  const [, red, green, blue] =
    color.match(/^rgb\((\d+), (\d+), (\d+)\)$/) ?? [];
  if (!red || !green || !blue) {
    throw new Error(`Expected an opaque RGB color, received ${color}`);
  }
  const linear = (channel: string) => {
    const value = Number(channel) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

function contrastRatio(first: string, second: string) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export const SeriesContrast: StoryObj = {
  ...Series,
  tags: ["!dev"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const scheme of ["light", "dark"] as const) {
      const colors = new Set<string>();
      for (const slot of ["1", "2", "3", "4", "5", "6", "7", "8", "other"]) {
        const swatch = canvas.getByTestId(`${scheme}-swatch-${slot}`);
        const panel = swatch.closest('[data-slot="theme"]');
        if (!panel) throw new Error("Swatch is outside a theme scope");
        const color = getComputedStyle(swatch).backgroundColor;
        colors.add(color);
        await expect(
          contrastRatio(color, getComputedStyle(panel).backgroundColor),
          `${scheme} series ${slot}`,
        ).toBeGreaterThanOrEqual(3);
      }
      await expect(colors.size, `${scheme} distinct series colors`).toBe(9);
    }
  },
};
