import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Field } from "../field/field";
import { Textarea } from "./textarea";

describe("Textarea", () => {
  it("renders a native textarea", () => {
    render(<Textarea aria-label="Bio" />);
    expect(screen.getByRole("textbox", { name: "Bio" }).tagName).toBe(
      "TEXTAREA",
    );
  });

  it("marks itself invalid via aria-invalid", () => {
    render(<Textarea aria-label="Bio" invalid />);
    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("forwards a ref to the underlying textarea element", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea aria-label="Bio" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  it("applies the small size class", () => {
    render(<Textarea aria-label="Bio" size="small" />);
    expect(screen.getByRole("textbox").className).toContain("small");
  });

  it("applies the large size class", () => {
    render(<Textarea aria-label="Bio" size="large" />);
    expect(screen.getByRole("textbox").className).toContain("large");
  });

  it("integrates with Field for label, merged describedBy, invalid, and disabled", () => {
    render(
      <Field invalid disabled>
        <Field.Label>Bio</Field.Label>
        <Textarea aria-describedby="extra-hint" />
        <Field.Description>Tell us about yourself.</Field.Description>
        <Field.Error>Bio is required.</Field.Error>
        <span id="extra-hint">Extra hint</span>
      </Field>,
    );

    const textarea = screen.getByRole("textbox", {
      name: "Bio",
    }) as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);
    expect(textarea.getAttribute("aria-invalid")).toBe("true");
    const describedBy = textarea.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain("extra-hint");
    expect(describedBy).toContain(
      screen.getByText("Tell us about yourself.").id,
    );
    expect(describedBy).toContain(screen.getByText("Bio is required.").id);
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <Field>
        <Field.Label>Bio</Field.Label>
        <Textarea defaultValue="Hello" />
        <Field.Description>Optional short bio.</Field.Description>
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
