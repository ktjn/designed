import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Fieldset } from "../fieldset/fieldset";
import { Input } from "../input/input";
import { Field } from "./field";
import { mergeAriaDescribedBy, useFieldContext } from "./field-context";

function LabelIdProbe() {
  const field = useFieldContext();
  return <output data-testid="label-id">{field?.labelId ?? ""}</output>;
}

describe("Field", () => {
  it("associates the label with the control via generated ids", () => {
    render(
      <Field>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
      </Field>,
    );
    const input = screen.getByRole("textbox", {
      name: "Email",
    }) as HTMLInputElement;
    expect(input.id).toBeTruthy();
  });

  it("associates the description and error with the control via aria-describedby", () => {
    render(
      <Field invalid>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Description>Used for account notifications.</Field.Description>
        <Field.Error>Required</Field.Error>
      </Field>,
    );
    const input = screen.getByRole("textbox") as HTMLInputElement;
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    const description = screen.getByText("Used for account notifications.");
    const error = screen.getByText("Required");
    expect(describedBy).toContain(description.id);
    expect(describedBy).toContain(error.id);
  });

  it("marks the control invalid via aria-invalid when the field is invalid", () => {
    render(
      <Field invalid>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
      </Field>,
    );
    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("does not render Field.Error when there is no error", () => {
    render(
      <Field>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Error>{undefined}</Field.Error>
      </Field>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps Field.Label linked when a child control supplies an explicit id", () => {
    render(
      <Field>
        <Field.Label>Email</Field.Label>
        <Input name="email" id="custom-id" />
      </Field>,
    );
    const input = screen.getByRole("textbox", {
      name: "Email",
    }) as HTMLInputElement;
    expect(input.id).toBe("custom-id");
    expect(screen.getByText("Email").getAttribute("for")).toBe("custom-id");
  });

  it("supports Field controlId and propagates disabled to controls and FormData", () => {
    render(
      <form data-testid="disabled-form">
        <Field controlId="account-email" disabled>
          <Field.Label>Account email</Field.Label>
          <Input name="email" defaultValue="user@example.com" />
        </Field>
      </form>,
    );

    const input = screen.getByRole("textbox", {
      name: "Account email",
    }) as HTMLInputElement;
    expect(input.id).toBe("account-email");
    expect(input.disabled).toBe(true);
    const form = screen.getByTestId("disabled-form") as HTMLFormElement;
    expect(new FormData(form).get("email")).toBeNull();
  });

  it("omits aria-describedby when no description or error is rendered", () => {
    render(
      <Field>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Error>{undefined}</Field.Error>
      </Field>,
    );
    const input = screen.getByRole("textbox");
    expect(input.getAttribute("aria-describedby")).toBeNull();
  });

  it("includes only mounted description or error ids in aria-describedby", () => {
    const { rerender } = render(
      <Field>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Description>Helper text</Field.Description>
        <Field.Error>{undefined}</Field.Error>
      </Field>,
    );
    const input = screen.getByRole("textbox");
    const description = screen.getByText("Helper text");
    expect(input.getAttribute("aria-describedby")).toBe(description.id);

    rerender(
      <Field invalid>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Description>Helper text</Field.Description>
        <Field.Error>Invalid email</Field.Error>
      </Field>,
    );
    const error = screen.getByText("Invalid email");
    expect(input.getAttribute("aria-describedby")).toBe(
      `${description.id} ${error.id}`,
    );
  });

  it("forwards className, ref, and DOM attributes on Field.Description and Field.Error", () => {
    const descRef = createRef<HTMLParagraphElement>();
    const errRef = createRef<HTMLParagraphElement>();
    render(
      <Field invalid>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Description
          ref={descRef}
          className="custom-desc"
          data-testid="desc"
        >
          Helper
        </Field.Description>
        <Field.Error ref={errRef} className="custom-err" data-testid="err">
          Required
        </Field.Error>
      </Field>,
    );
    expect(descRef.current).toBe(screen.getByTestId("desc"));
    expect(descRef.current?.className).toContain("custom-desc");
    expect(errRef.current).toBe(screen.getByTestId("err"));
    expect(errRef.current?.className).toContain("custom-err");
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <Field invalid>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Description>Used for account notifications.</Field.Description>
        <Field.Error>Required</Field.Error>
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("inherits disabled state from an enclosing Fieldset", () => {
    const { container } = render(
      <Fieldset disabled>
        <Field>
          <Field.Label>Username</Field.Label>
          <Input name="username" />
        </Field>
      </Fieldset>,
    );

    const fieldRoot = container.querySelector('[data-slot="field"]');
    const input = screen.getByRole("textbox", {
      name: "Username",
    }) as HTMLInputElement;
    expect(fieldRoot?.getAttribute("data-disabled")).toBe("true");
    expect(input.disabled).toBe(true);
  });

  it("points Field.Label to a control's explicit id even when Field also receives controlId", () => {
    render(
      <Field controlId="field-control">
        <Field.Label>Email</Field.Label>
        <Input name="email" id="explicit-input-id" />
      </Field>,
    );

    const input = screen.getByRole("textbox", {
      name: "Email",
    }) as HTMLInputElement;
    expect(input.id).toBe("explicit-input-id");
    expect(screen.getByText("Email").getAttribute("for")).toBe(
      "explicit-input-id",
    );
  });

  it("uses custom ids on Field.Description and Field.Error in aria-describedby", () => {
    render(
      <Field invalid>
        <Field.Label>Email</Field.Label>
        <Input name="email" />
        <Field.Description id="email-hint">Work email only</Field.Description>
        <Field.Error id="email-error">Invalid address</Field.Error>
      </Field>,
    );

    const input = screen.getByRole("textbox");
    expect(screen.getByText("Work email only").id).toBe("email-hint");
    expect(screen.getByText("Invalid address").id).toBe("email-error");
    expect(input.getAttribute("aria-describedby")).toBe(
      "email-hint email-error",
    );
  });

  it("supports multiple descriptions and errors with unique ids ordered descriptions before errors", () => {
    render(
      <Field invalid>
        <Field.Label>Password</Field.Label>
        <Input name="password" />
        <Field.Error>Too short</Field.Error>
        <Field.Description>At least 8 characters</Field.Description>
        <Field.Error>Needs a number</Field.Error>
        <Field.Description>Avoid common words</Field.Description>
      </Field>,
    );

    const input = screen.getByRole("textbox");
    const desc1 = screen.getByText("At least 8 characters");
    const desc2 = screen.getByText("Avoid common words");
    const err1 = screen.getByText("Too short");
    const err2 = screen.getByText("Needs a number");
    const ids = [desc1.id, desc2.id, err1.id, err2.id];

    expect(new Set(ids).size).toBe(4);
    expect(input.getAttribute("aria-describedby")).toBe(
      `${desc1.id} ${desc2.id} ${err1.id} ${err2.id}`,
    );
  });

  it("omits Field.Error for empty arrays and renders it for 0", () => {
    const { rerender } = render(
      <Field invalid>
        <Field.Label>Quantity</Field.Label>
        <Input name="quantity" />
        <Field.Error>{[]}</Field.Error>
      </Field>,
    );

    const input = screen.getByRole("textbox");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBeNull();

    rerender(
      <Field invalid>
        <Field.Label>Quantity</Field.Label>
        <Input name="quantity" />
        <Field.Error>{0}</Field.Error>
      </Field>,
    );

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("0");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
  });

  it("registers Field.Label id into field context", () => {
    const { rerender } = render(
      <Field>
        <Field.Label>Display name</Field.Label>
        <LabelIdProbe />
      </Field>,
    );

    const generatedLabel = screen.getByText("Display name");
    expect(generatedLabel.id).toBeTruthy();
    expect(screen.getByTestId("label-id").textContent).toBe(generatedLabel.id);

    rerender(
      <Field>
        <Field.Label id="custom-label-id">Display name</Field.Label>
        <LabelIdProbe />
      </Field>,
    );

    expect(screen.getByText("Display name").id).toBe("custom-label-id");
    expect(screen.getByTestId("label-id").textContent).toBe("custom-label-id");
  });

  it("merges and deduplicates aria-describedby tokens with mergeAriaDescribedBy", () => {
    expect(mergeAriaDescribedBy()).toBeUndefined();
    expect(mergeAriaDescribedBy(undefined, "", "   ")).toBeUndefined();
    expect(
      mergeAriaDescribedBy("desc-1 desc-2", "desc-2 err-1", undefined, "err-1"),
    ).toBe("desc-1 desc-2 err-1");
  });
});
