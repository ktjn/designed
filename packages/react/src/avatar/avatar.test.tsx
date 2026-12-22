import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Avatar } from "./avatar";

describe("Avatar", () => {
  it("renders fallback initials when no image has loaded", () => {
    render(<Avatar alt="Ada Lovelace" fallback="AL" />);
    const fallback = screen.getByRole("img", { name: "Ada Lovelace" });
    expect(fallback.textContent).toBe("AL");
    expect(fallback.hasAttribute("aria-hidden")).toBe(false);
  });

  it("hides fallback from assistive technology when alt is empty", () => {
    const { container } = render(<Avatar alt="" fallback="DE" />);
    const fallback = container.querySelector('[data-slot="avatar-fallback"]');
    expect(fallback?.getAttribute("aria-hidden")).toBe("true");
    expect(fallback?.hasAttribute("role")).toBe(false);
    expect(fallback?.hasAttribute("aria-label")).toBe(false);
  });

  it("supports small, medium, and large sizes", () => {
    render(
      <div>
        <Avatar alt="Small user" fallback="SM" size="small" />
        <Avatar alt="Medium user" fallback="MD" size="medium" />
        <Avatar alt="Large user" fallback="LG" size="large" />
      </div>,
    );
    expect(screen.getByText("SM")).toBeTruthy();
    expect(screen.getByText("MD")).toBeTruthy();
    expect(screen.getByText("LG")).toBeTruthy();
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(<Avatar alt="Grace Hopper" fallback="GH" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
