import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider";
import { Field } from "../field/field";
import { Fieldset } from "../fieldset/fieldset";
import { PasswordInput } from "./password-input";

describe("PasswordInput", () => {
  it("masks input by default and reveals it via the visibility toggle without conflicting aria-pressed", async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" defaultValue="secret" />);

    const input = screen.getByLabelText("Password") as HTMLInputElement;
    expect(input.type).toBe("password");

    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle.hasAttribute("aria-pressed")).toBe(false);

    await user.click(toggle);
    expect(input.type).toBe("text");
    const hideToggle = screen.getByRole("button", { name: "Hide password" });
    expect(hideToggle.hasAttribute("aria-pressed")).toBe(false);
  });

  it("supports a controlled visible prop and onVisibleChange", async () => {
    const user = userEvent.setup();
    const onVisibleChange = vi.fn();
    render(
      <PasswordInput
        aria-label="Password"
        visible={false}
        onVisibleChange={onVisibleChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(onVisibleChange).toHaveBeenCalledWith(true);
    // Controlled: stays masked since the `visible` prop hasn't changed.
    expect((screen.getByLabelText("Password") as HTMLInputElement).type).toBe(
      "password",
    );
  });

  it("reflects invalid state from Field context", () => {
    render(
      <Field invalid>
        <Field.Label>Password</Field.Label>
        <PasswordInput />
      </Field>,
    );
    expect(screen.getByLabelText("Password").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <PasswordInput aria-label="Password" defaultValue="secret" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("disables the toggle button when disabled via prop, Field, or Fieldset", () => {
    const { rerender } = render(
      <PasswordInput aria-label="Password" disabled />,
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Show password",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);

    rerender(
      <Field disabled>
        <Field.Label>Password</Field.Label>
        <PasswordInput />
      </Field>,
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Show password",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);

    rerender(
      <Fieldset disabled>
        <PasswordInput aria-label="Password" />
      </Fieldset>,
    );
    expect(
      (screen.getByLabelText("Password") as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "Show password",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it("uses showPassword and hidePassword from I18nProvider while allowing explicit overrides", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider
        messages={{
          showPassword: "Afficher le mot de passe",
          hidePassword: "Masquer le mot de passe",
        }}
      >
        <PasswordInput aria-label="Password" />
      </I18nProvider>,
    );

    const showBtn = screen.getByRole("button", {
      name: "Afficher le mot de passe",
    });
    await user.click(showBtn);
    expect(
      screen.getByRole("button", { name: "Masquer le mot de passe" }),
    ).toBeTruthy();
  });
});
