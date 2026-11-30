import { CalendarIcon, InfoIcon, SearchIcon } from "@ktjn/designed-icons";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Container,
  DatePicker,
  Field,
  Grid,
  Input,
  InputGroup,
  Kbd,
  Link,
  Meter,
  Separator,
  Sidebar,
  Stack,
  Switch,
  Table,
  Tag,
  useSidebar,
} from "@ktjn/designed-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import styles from "./blocks.module.css";

const meta: Meta = {
  title: "Blocks",
};

export default meta;
type Story = StoryObj;

export const LoginForm: Story = {
  render: () => (
    <Container size="sm">
      <Card>
        <Card.Header>
          <Card.Title>Sign in</Card.Title>
          <Card.Description>
            Enter your credentials to access your workspace.
          </Card.Description>
        </Card.Header>
        <Card.Content>
          <Stack gap="md">
            <Field>
              <Field.Label>Email</Field.Label>
              <Input type="email" placeholder="you@example.com" />
            </Field>
            <Field>
              <Field.Label>Password</Field.Label>
              <Input type="password" placeholder="••••••••" />
            </Field>
            <Stack direction="horizontal" align="center" justify="between" wrap>
              {/* biome-ignore lint/a11y/noLabelWithoutControl: Checkbox renders a hidden native input */}
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  fontFamily: "var(--ds-font-family-base)",
                  fontSize: "var(--ds-font-size-100)",
                }}
              >
                <Checkbox />
                Remember me
              </label>
              <Link href="#reset">Forgot password?</Link>
            </Stack>
          </Stack>
        </Card.Content>
        <Card.Footer>
          <Button variant="primary">Sign in</Button>
        </Card.Footer>
      </Card>
    </Container>
  ),
};

export const SettingsPage: Story = {
  render: () => (
    <Container size="md">
      <Stack gap="lg">
        <Stack direction="horizontal" align="center" justify="between" wrap>
          <Stack direction="horizontal" align="center" gap="md">
            <Avatar alt="Alex Kim" fallback="AK" />
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: "var(--ds-font-size-300)",
                  fontFamily: "var(--ds-font-family-base)",
                }}
              >
                Workspace Settings
              </h1>
              <span
                style={{
                  fontSize: "var(--ds-font-size-100)",
                  color: "var(--ds-color-foreground-muted)",
                  fontFamily: "var(--ds-font-family-base)",
                }}
              >
                Manage domain, billing schedule, and notifications.
              </span>
            </div>
          </Stack>
          <Badge variant="success">Pro plan</Badge>
        </Stack>

        <h2
          style={{
            margin: 0,
            fontSize: "var(--ds-font-size-200)",
            fontFamily: "var(--ds-font-family-base)",
          }}
        >
          General
        </h2>

        <Card>
          <Card.Header>
            <Card.Title>Organization details</Card.Title>
            <Card.Description>
              Displayed on invoices and public status pages.
            </Card.Description>
          </Card.Header>
          <Card.Content>
            <Grid minItemWidth="15rem" gap="md">
              <Field className={styles.settingsField}>
                <Field.Label>Workspace URL</Field.Label>
                <InputGroup>
                  <InputGroup.Addon>https://</InputGroup.Addon>
                  <InputGroup.Input defaultValue="acme" />
                  <InputGroup.Addon align="end">.app</InputGroup.Addon>
                </InputGroup>
              </Field>
              <Field className={styles.settingsField}>
                <Field.Label>Renewal date</Field.Label>
                <DatePicker defaultValue="2026-09-01" />
              </Field>
            </Grid>
          </Card.Content>
          <Card.Footer>
            <Button variant="ghost">Discard</Button>
            <Button variant="primary">Save changes</Button>
          </Card.Footer>
        </Card>

        <Card>
          <Card.Header>
            <Card.Title>Notifications</Card.Title>
          </Card.Header>
          <Card.Content>
            <Stack gap="md">
              {/* biome-ignore lint/a11y/noLabelWithoutControl: Switch renders a hidden native input */}
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontFamily: "var(--ds-font-family-base)",
                  fontSize: "var(--ds-font-size-100)",
                }}
              >
                <span>Weekly usage digest</span>
                <Switch defaultChecked />
              </label>
              <Separator />
              <Meter value={68} label="Monthly API quota" showValue />
            </Stack>
          </Card.Content>
        </Card>
      </Stack>
    </Container>
  ),
};

function DashboardNavigation() {
  const { setMobileOpen } = useSidebar();

  return (
    <Sidebar.Content>
      <Sidebar.Group>
        <Sidebar.GroupLabel>Overview</Sidebar.GroupLabel>
        <Sidebar.Item
          href="#metrics"
          icon={<InfoIcon aria-hidden />}
          onClick={() => setMobileOpen(false)}
        >
          Metrics
        </Sidebar.Item>
        <Sidebar.Item
          href="#releases"
          icon={<CalendarIcon aria-hidden />}
          onClick={() => setMobileOpen(false)}
        >
          Releases
        </Sidebar.Item>
      </Sidebar.Group>
    </Sidebar.Content>
  );
}

const sampleComponentCount = 59;

export const DashboardShell: Story = {
  render: () => (
    <div style={{ border: "1px solid var(--ds-color-border-default)" }}>
      <Sidebar.Provider defaultOpen>
        <Sidebar
          className={styles.dashboardSidebar}
          aria-label="Dashboard navigation"
        >
          <Sidebar.Header>Design Ops</Sidebar.Header>
          <DashboardNavigation />
          <Sidebar.Footer>v0.3.0</Sidebar.Footer>
        </Sidebar>
        <Sidebar.Inset>
          <div style={{ padding: "1.25rem" }}>
            <Stack gap="lg">
              <Stack
                direction="horizontal"
                align="center"
                justify="between"
                gap="md"
                wrap
              >
                <Stack direction="horizontal" align="center" gap="md">
                  <span className={styles.desktopTrigger}>
                    <Sidebar.Trigger />
                  </span>
                  <span className={styles.mobileTrigger}>
                    <Sidebar.Trigger mobile />
                  </span>
                  <h1
                    style={{
                      margin: 0,
                      fontSize: "var(--ds-font-size-200)",
                      fontFamily: "var(--ds-font-family-base)",
                    }}
                  >
                    Component Health
                  </h1>
                </Stack>
                <div className={styles.dashboardFilter}>
                  <InputGroup>
                    <InputGroup.Addon>
                      <SearchIcon aria-hidden />
                    </InputGroup.Addon>
                    <InputGroup.Input
                      aria-label="Filter components"
                      placeholder="Filter..."
                    />
                    <InputGroup.Addon align="end">
                      <Kbd size="sm">⌘K</Kbd>
                    </InputGroup.Addon>
                  </InputGroup>
                </div>
              </Stack>

              <h2
                id="metrics"
                style={{
                  margin: 0,
                  fontSize: "var(--ds-font-size-100)",
                  fontFamily: "var(--ds-font-family-base)",
                  color: "var(--ds-color-foreground-muted)",
                }}
              >
                Sample metrics
              </h2>

              <Grid minItemWidth="12rem" gap="md">
                <Card>
                  <Card.Header>
                    <Card.Title>{sampleComponentCount}</Card.Title>
                    <Card.Description>Published components</Card.Description>
                  </Card.Header>
                </Card>
                <Card>
                  <Card.Header>
                    <Card.Title>100%</Card.Title>
                    <Card.Description>Component checks passed</Card.Description>
                  </Card.Header>
                </Card>
                <Card>
                  <Card.Header>
                    <Card.Title>853 B</Card.Title>
                    <Card.Description>Single Button import</Card.Description>
                  </Card.Header>
                </Card>
              </Grid>

              <Stack direction="horizontal" gap="sm" wrap>
                <Tag variant="info">Base UI 1.9</Tag>
                <Tag variant="success">TypeScript 7</Tag>
                <Tag variant="neutral">Forced Colors</Tag>
              </Stack>

              <Table id="releases" className={styles.releaseTable}>
                <Table.Caption>Sample package releases</Table.Caption>
                <Table.Header>
                  <Table.Row>
                    <Table.Head>Package</Table.Head>
                    <Table.Head>Status</Table.Head>
                    <Table.Head>Exports</Table.Head>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  <Table.Row>
                    <Table.Cell>@ktjn/designed-tokens</Table.Cell>
                    <Table.Cell>
                      <Badge variant="success">Published</Badge>
                    </Table.Cell>
                    <Table.Cell>CSS, JSON, TS</Table.Cell>
                  </Table.Row>
                  <Table.Row>
                    <Table.Cell>@ktjn/designed-react</Table.Cell>
                    <Table.Cell>
                      <Badge variant="success">Published</Badge>
                    </Table.Cell>
                    <Table.Cell>{sampleComponentCount} components</Table.Cell>
                  </Table.Row>
                </Table.Body>
              </Table>
            </Stack>
          </div>
        </Sidebar.Inset>
      </Sidebar.Provider>
    </div>
  ),
};

const narrowViewports = {
  compactPhone: {
    name: "Compact phone",
    styles: { width: "320px", height: "760px" },
  },
  phone: {
    name: "Phone",
    styles: { width: "375px", height: "760px" },
  },
};

async function expectPageToFit(width: number) {
  const { clientWidth, scrollWidth } = document.documentElement;
  await expect(window.innerWidth).toBe(width);
  await expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

export const SettingsPageCompactPhone: Story = {
  ...SettingsPage,
  globals: { viewport: { value: "compactPhone" } },
  parameters: { viewport: { options: narrowViewports } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectPageToFit(320);
    const url = canvas.getByRole("textbox", { name: "Workspace URL" });
    const date = canvas.getByRole("textbox", { name: "Renewal date" });
    await expect(date.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      url.getBoundingClientRect().bottom,
    );
    await userEvent.click(canvas.getByRole("button", { name: "Choose date" }));
    const picker = await within(document.body).findByRole("dialog", {
      name: "Choose date",
    });
    const calendar = within(picker).getByRole("table", {
      name: "September 2026",
    });
    await expect(calendar).toBeVisible();
    const { left, right } = calendar.getBoundingClientRect();
    await expect(left).toBeGreaterThanOrEqual(0);
    await expect(right).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const DashboardShellPhone: Story = {
  ...DashboardShell,
  globals: { viewport: { value: "phone" }, colorScheme: "dark" },
  parameters: { viewport: { options: narrowViewports } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectPageToFit(375);
    const count = canvas.getByText("Published components");
    const checks = canvas.getByText("Component checks passed");
    await expect(checks.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      count.getBoundingClientRect().bottom,
    );
    const trigger = canvas.getByRole("button", { name: "Toggle sidebar" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(
      canvas.getByRole("textbox", { name: "Filter components" }),
    ).toBeVisible();
    await userEvent.click(trigger);
    const navigation = await within(document.body).findByRole("dialog", {
      name: "Navigation",
    });
    await expect(
      within(navigation).getByRole("link", { name: "Metrics" }),
    ).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(trigger);
    const reopened = await within(document.body).findByRole("dialog", {
      name: "Navigation",
    });
    const releasesLink = within(reopened).getByRole("link", {
      name: "Releases",
    });
    await expect(releasesLink).toHaveAttribute("href", "#releases");
    releasesLink.addEventListener("click", (event) => event.preventDefault(), {
      once: true,
    });
    await userEvent.click(releasesLink);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  },
};
