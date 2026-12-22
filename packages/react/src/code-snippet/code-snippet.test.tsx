import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { CodeSnippet } from "./code-snippet";

describe("CodeSnippet", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders inline code without a copy button by default", () => {
    render(<CodeSnippet>const x = 1;</CodeSnippet>);
    const code = screen.getByText("const x = 1;");
    expect(code.tagName).toBe("CODE");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders a block with a copy button that copies the code text and announces via live region", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });

    const { container } = render(
      <CodeSnippet variant="block">npm install</CodeSnippet>,
    );
    const pre = container.querySelector("pre");
    expect(pre?.getAttribute("tabindex")).toBe("0");
    expect(pre?.hasAttribute("data-copyable")).toBe(true);

    const button = screen.getByRole("button", { name: "Copy code" });
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith("npm install");
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Copied");
  });

  it("handles clipboard rejection gracefully and uses I18nProvider labels", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });

    render(
      <I18nProvider
        messages={{
          copyCode: "Code kopieren",
          copied: "Kopiert",
          copyFailed: "Kopieren fehlgeschlagen",
        }}
      >
        <CodeSnippet variant="block">echo hi</CodeSnippet>
      </I18nProvider>,
    );

    const button = screen.getByRole("button", { name: "Code kopieren" });
    await user.click(button);
    expect(screen.getByRole("status").textContent).toBe(
      "Kopieren fehlgeschlagen",
    );
  });

  it("omits the copy button and copyable padding attribute when showCopyButton is false", () => {
    const { container } = render(
      <CodeSnippet variant="block" showCopyButton={false}>
        no copy here
      </CodeSnippet>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("pre")?.hasAttribute("data-copyable")).toBe(
      false,
    );
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <CodeSnippet variant="block">echo hello</CodeSnippet>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
