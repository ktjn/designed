import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider.js";
import { ErrorBoundary } from "./error-boundary.js";

function ThrowValue({ value }: { value: unknown }): never {
  throw value;
}

function Bomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error("boom");
  }
  return <div>ok</div>;
}

function ResetKeysHarness() {
  const [shouldThrow, setShouldThrow] = useState(true);
  return (
    <div>
      <button type="button" onClick={() => setShouldThrow(false)}>
        fix
      </button>
      <ErrorBoundary resetKeys={[shouldThrow]}>
        <Bomb shouldThrow={shouldThrow} />
      </ErrorBoundary>
    </div>
  );
}

function RetryHarness() {
  const [shouldThrow, setShouldThrow] = useState(true);
  return (
    <ErrorBoundary
      fallback={({ error, reset }) => (
        <div>
          <p>message: {error.message}</p>
          <button
            type="button"
            onClick={() => {
              setShouldThrow(false);
              reset();
            }}
          >
            retry
          </button>
        </div>
      )}
    >
      <Bomb shouldThrow={shouldThrow} />
    </ErrorBoundary>
  );
}

describe("ErrorBoundary", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("renders children when there is no error", () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("ok")).toBeTruthy();
  });

  it("renders the default fallback with the error message when a child throws", () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("Something went wrong")).toBeTruthy();
    expect(screen.getByText("boom")).toBeTruthy();
  });

  it("renders a custom fallback node instead of the default", () => {
    render(
      <ErrorBoundary fallback={<div>custom fallback</div>}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("custom fallback")).toBeTruthy();
    expect(screen.queryByText("Something went wrong")).toBeNull();
  });

  it("calls a function fallback with error and reset, and recovers on retry", async () => {
    const user = userEvent.setup();
    render(<RetryHarness />);

    expect(screen.getByText("message: boom")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "retry" }));
    expect(screen.getByText("ok")).toBeTruthy();
  });

  it("calls onError with the thrown error", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0]?.[0].message).toBe("boom");
  });

  it("automatically resets when resetKeys change", async () => {
    const user = userEvent.setup();
    render(<ResetKeysHarness />);
    expect(screen.getByText("Something went wrong")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "fix" }));
    expect(screen.getByText("ok")).toBeTruthy();
    expect(screen.queryByText("Something went wrong")).toBeNull();
  });

  it("has no automatically detectable accessibility violations in the default fallback", async () => {
    const { container } = render(
      <ErrorBoundary>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("enters fallback and normalizes falsy thrown values into Error instances", () => {
    for (const falsyValue of ["", 0, false, null, undefined]) {
      const onError = vi.fn();
      const { unmount } = render(
        <ErrorBoundary onError={onError}>
          <ThrowValue value={falsyValue} />
        </ErrorBoundary>,
      );

      expect(screen.getByRole("alert")).toBeTruthy();
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
      expect(onError.mock.calls[0]?.[0].message).toBe(String(falsyValue));
      unmount();
    }
  });

  it("normalizes non-Error string and object throws for fallback and onError", () => {
    const onError = vi.fn();
    const { rerender } = render(
      <ErrorBoundary
        onError={onError}
        fallback={({ error }) => <div data-testid="msg">{error.message}</div>}
      >
        <ThrowValue value="string failure" />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId("msg").textContent).toBe("string failure");
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0]?.[0].message).toBe("string failure");

    rerender(
      <ErrorBoundary
        key="obj"
        onError={onError}
        fallback={({ error }) => <div data-testid="msg">{error.message}</div>}
      >
        <ThrowValue value={{ code: 500 }} />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId("msg").textContent).toBe("[object Object]");
    expect(onError.mock.calls[1]?.[0]).toBeInstanceOf(Error);
  });

  it("does not loop or reset when resetKeys contains NaN across re-renders", () => {
    const onError = vi.fn();
    const { rerender } = render(
      <ErrorBoundary resetKeys={[Number.NaN]} onError={onError}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeTruthy();
    const callsAfterInitialThrow = onError.mock.calls.length;

    rerender(
      <ErrorBoundary resetKeys={[Number.NaN]} onError={onError}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(onError.mock.calls.length).toBe(callsAfterInitialThrow);
  });

  it("adds role='alert' and omits the description paragraph when error.message is empty", () => {
    const { container } = render(
      <ErrorBoundary>
        <ThrowValue value={new Error("")} />
      </ErrorBoundary>,
    );

    const fallback = screen.getByRole("alert");
    expect(fallback.getAttribute("data-slot")).toBe("error-boundary-fallback");
    expect(
      container.querySelector(
        '[data-slot="error-boundary-fallback-description"]',
      ),
    ).toBeNull();
  });

  it("reads default fallback title and retry button text from I18nProvider", () => {
    render(
      <I18nProvider
        messages={{
          somethingWentWrong: "Etwas ist schiefgelaufen",
          tryAgain: "Erneut versuchen",
        }}
      >
        <ErrorBoundary>
          <Bomb shouldThrow={true} />
        </ErrorBoundary>
      </I18nProvider>,
    );

    expect(screen.getByText("Etwas ist schiefgelaufen")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Erneut versuchen" }),
    ).toBeTruthy();
  });
});
