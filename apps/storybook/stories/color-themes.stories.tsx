import {
  Alert,
  Button,
  Dialog,
  Field,
  Input,
  Link,
  Tabs,
  Theme,
} from "@ktjn/designed-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import styles from "./color-themes.module.css";

const meta = {
  title: "Tokens/Color Themes",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;

const themes = [
  { brand: "default", scheme: "light", contrast: "default" },
  { brand: "default", scheme: "dark", contrast: "default" },
  { brand: "default", scheme: "light", contrast: "more" },
  { brand: "default", scheme: "dark", contrast: "more" },
  { brand: "editorial", scheme: "light", contrast: "default" },
  { brand: "editorial", scheme: "dark", contrast: "default" },
  { brand: "editorial", scheme: "light", contrast: "more" },
  { brand: "editorial", scheme: "dark", contrast: "more" },
] as const;

type ThemeChoice = (typeof themes)[number];

function themeLabel({ brand, scheme, contrast }: ThemeChoice) {
  return [
    brand === "default" ? "Default" : "Editorial",
    scheme === "light" ? "Light" : "Dark",
    contrast === "default" ? "Standard contrast" : "More contrast",
  ].join(" / ");
}

function SettingsPanel({ choice }: { choice: ThemeChoice }) {
  const heading = useId();
  const guide = useId();
  const [email, setEmail] = useState("ops team");
  const invalid = !email.includes("@");

  return (
    <Theme
      brand={choice.brand}
      colorScheme={choice.scheme}
      contrast={choice.contrast}
      className={styles.panel}
    >
      <section aria-labelledby={heading}>
        <h2 id={heading}>{themeLabel(choice)}</h2>
        <div className={styles.settings}>
          <h3>Alert routing</h3>
          <p className={styles.intro}>
            Decide where the on-call team receives alerts.{" "}
            <Link href={`#${guide}`}>Read the routing guide</Link>
          </p>
          <Tabs defaultValue="delivery">
            <Tabs.List aria-label="Routing settings">
              <Tabs.Tab value="delivery">Delivery</Tabs.Tab>
              <Tabs.Tab value="schedule">Schedule</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="delivery" className={styles.delivery}>
              <Field invalid={invalid}>
                <Field.Label>Notification email</Field.Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {invalid ? (
                  <Field.Error>Enter a valid email address.</Field.Error>
                ) : (
                  <Field.Description>
                    Alerts are sent to this address.
                  </Field.Description>
                )}
              </Field>
            </Tabs.Panel>
            <Tabs.Panel value="schedule">
              Alerts follow the workspace time zone.
            </Tabs.Panel>
          </Tabs>
          <div id={guide} className={styles.statuses}>
            <Alert variant="info" title="Shared settings">
              Changes apply to everyone in this workspace.
            </Alert>
            <Alert variant="success" title="Healthy">
              All 12 checks are passing.
            </Alert>
            <Alert variant="warning" title="Degraded">
              p99 latency is above the 400 ms objective.
            </Alert>
            <Alert variant="danger" title="Firing">
              Error budget burn rate is 14x.
            </Alert>
          </div>
          <div className={styles.actions}>
            <Dialog>
              <Dialog.Trigger render={<Button />}>
                Review changes
              </Dialog.Trigger>
              <Dialog.Content>
                <Dialog.Title>Review routing changes</Dialog.Title>
                <Dialog.Description>
                  This address will receive alerts for the whole workspace.
                </Dialog.Description>
                <div className={styles.actions}>
                  <Dialog.Close>Back to settings</Dialog.Close>
                  <Dialog.Close
                    render={
                      <Button
                        variant="danger"
                        onClick={() => setEmail("ops team")}
                      />
                    }
                  >
                    Discard changes
                  </Dialog.Close>
                </div>
              </Dialog.Content>
            </Dialog>
            <Button variant="secondary" onClick={() => setEmail("ops team")}>
              Reset address
            </Button>
          </div>
        </div>
      </section>
    </Theme>
  );
}

function ColorThemes() {
  return (
    <main className={styles.board}>
      <header className={styles.header}>
        <h1>Color themes</h1>
        <p>
          The same controls in every brand, color scheme, and contrast
          combination.
        </p>
      </header>
      <div className={styles.grid}>
        {themes.map((choice) => (
          <SettingsPanel key={themeLabel(choice)} choice={choice} />
        ))}
      </div>
    </main>
  );
}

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

function contrastRatio(firstColor: string, secondColor: string) {
  const first = luminance(firstColor);
  const second = luminance(secondColor);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export const Overview: StoryObj = {
  render: () => <ColorThemes />,
};

export const ContrastChecks: StoryObj = {
  ...Overview,
  tags: ["!dev"],
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    for (const choice of themes) {
      await step(themeLabel(choice), async () => {
        const region = canvas.getByRole("region", { name: themeLabel(choice) });
        const panel = within(region);
        const threshold = choice.contrast === "more" ? 7 : 4.5;
        const link = panel.getByRole("link");
        const review = panel.getByRole("button", { name: "Review changes" });
        const reset = panel.getByRole("button", { name: "Reset address" });
        const input = panel.getByRole("textbox", {
          name: "Notification email",
        });
        const error = panel.getByText("Enter a valid email address.");
        const fieldPanel = panel.getByRole("tabpanel", { name: "Delivery" });
        const delivery = panel.getByRole("tab", { name: "Delivery" });
        const schedule = panel.getByRole("tab", { name: "Schedule" });
        const intro = panel.getByText(
          "Decide where the on-call team receives alerts.",
        );
        const settings = panel.getByRole("heading", {
          name: "Alert routing",
        }).parentElement;
        if (!settings) throw new Error("Palette fixture is missing a surface");
        const surface = getComputedStyle(settings).backgroundColor;
        const fieldSurface = getComputedStyle(fieldPanel).backgroundColor;

        for (const [role, element, background] of [
          ["link", link, surface],
          ["muted text", intro, surface],
          ["error", error, fieldSurface],
          ["input text", input, getComputedStyle(input).backgroundColor],
          ["unselected tab", schedule, surface],
          ["selected tab", delivery, surface],
        ] as const) {
          await expect(
            contrastRatio(getComputedStyle(element).color, background),
            role,
          ).toBeGreaterThanOrEqual(threshold);
        }
        for (const button of [review, reset]) {
          const { color, backgroundColor } = getComputedStyle(button);
          await expect(
            contrastRatio(color, backgroundColor),
            button.textContent,
          ).toBeGreaterThanOrEqual(threshold);
        }
        await expect(
          contrastRatio(getComputedStyle(input).borderColor, fieldSurface),
          "invalid field boundary",
        ).toBeGreaterThanOrEqual(3);
        await expect(
          contrastRatio(getComputedStyle(reset).borderColor, surface),
          "secondary button boundary",
        ).toBeGreaterThanOrEqual(3);
        await expect(
          contrastRatio(getComputedStyle(delivery).borderBottomColor, surface),
          "selected tab underline",
        ).toBeGreaterThanOrEqual(3);

        for (const alert of region.querySelectorAll('[data-slot="alert"]')) {
          const { color, backgroundColor } = getComputedStyle(alert);
          await expect(
            contrastRatio(color, backgroundColor),
            alert.textContent ?? "status",
          ).toBeGreaterThanOrEqual(threshold);
        }

        await userEvent.click(review);
        const dialog = await body.findByRole("dialog", {
          name: "Review routing changes",
        });
        await expect(region.contains(dialog)).toBe(false);
        const dialogSurface = getComputedStyle(dialog).backgroundColor;
        await expect(dialogSurface).toBe(surface);
        const description = within(dialog).getByText(
          "This address will receive alerts for the whole workspace.",
        );
        await expect(
          contrastRatio(getComputedStyle(description).color, dialogSurface),
          "dialog description",
        ).toBeGreaterThanOrEqual(threshold);
        const danger = within(dialog).getByRole("button", {
          name: "Discard changes",
        });
        const dangerStyle = getComputedStyle(danger);
        await expect(
          contrastRatio(dangerStyle.color, dangerStyle.backgroundColor),
          "danger button label",
        ).toBeGreaterThanOrEqual(threshold);
        await userEvent.keyboard("{Escape}");
        await waitFor(() =>
          expect(body.queryByRole("dialog")).not.toBeInTheDocument(),
        );

        await userEvent.click(delivery);
        await userEvent.keyboard("{ArrowRight}{Enter}");
        await expect(schedule).toHaveAttribute("aria-selected", "true");
        await expect(schedule).toHaveFocus();
        await waitFor(async () => {
          const { outlineColor, outlineStyle } = getComputedStyle(schedule);
          await expect(outlineStyle).toBe("solid");
          await expect(
            contrastRatio(outlineColor, surface),
            "focus indicator",
          ).toBeGreaterThanOrEqual(3);
        });
        await userEvent.click(delivery);
      });
    }
  },
};
