import { AlertTriangleIcon, type IconProps } from "@ktjn/designed-icons";
import { Component, type ComponentType, type ReactNode } from "react";
import { Button } from "../button/button.js";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import styles from "./error-boundary.module.css";

export interface ErrorBoundaryClassNames {
  icon?: string;
  title?: string;
  description?: string;
  action?: string;
}

export type ErrorBoundaryFallback =
  | ReactNode
  | ((props: { error: Error; reset: () => void }) => ReactNode);

export interface ErrorBoundaryProps {
  children?: ReactNode;
  fallback?: ErrorBoundaryFallback;
  onError?: (error: Error, info: { componentStack?: string | null }) => void;
  resetKeys?: readonly unknown[];
  classNames?: ErrorBoundaryClassNames;
}

interface ErrorBoundaryRootProps extends ErrorBoundaryProps {
  fallbackIcon: ComponentType<IconProps>;
  defaultTitle: string;
  defaultRetryLabel: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function normalizeError(thrown: unknown): Error {
  return thrown instanceof Error ? thrown : new Error(String(thrown));
}

function resetKeysChanged(
  previous: readonly unknown[] | undefined,
  next: readonly unknown[] | undefined,
): boolean {
  if (previous === next) return false;
  if (!previous || !next) return previous !== next;
  if (previous.length !== next.length) return true;
  return previous.some((value, index) => !Object.is(value, next[index]));
}

class ErrorBoundaryRoot extends Component<
  ErrorBoundaryRootProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(thrown: unknown): ErrorBoundaryState {
    return { hasError: true, error: normalizeError(thrown) };
  }

  componentDidCatch(thrown: unknown, info: { componentStack?: string | null }) {
    this.props.onError?.(normalizeError(thrown), info);
  }

  componentDidUpdate(prevProps: ErrorBoundaryRootProps) {
    if (
      this.state.hasError &&
      resetKeysChanged(prevProps.resetKeys, this.props.resetKeys)
    ) {
      this.reset();
    }
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    const { hasError, error } = this.state;
    const {
      children,
      fallback,
      classNames,
      fallbackIcon: FallbackIcon,
      defaultTitle,
      defaultRetryLabel,
    } = this.props;

    if (!hasError || !error) {
      return children;
    }

    if (fallback !== undefined) {
      return typeof fallback === "function"
        ? fallback({ error, reset: this.reset })
        : fallback;
    }

    const iconClasses = [styles.icon, classNames?.icon]
      .filter(Boolean)
      .join(" ");
    const titleClasses = [styles.title, classNames?.title]
      .filter(Boolean)
      .join(" ");
    const descriptionClasses = [styles.description, classNames?.description]
      .filter(Boolean)
      .join(" ");
    const actionClasses = [styles.action, classNames?.action]
      .filter(Boolean)
      .join(" ");

    return (
      <div
        role="alert"
        data-slot="error-boundary-fallback"
        className={styles.root}
      >
        <div data-slot="error-boundary-fallback-icon" className={iconClasses}>
          <FallbackIcon aria-hidden="true" />
        </div>
        <h2 data-slot="error-boundary-fallback-title" className={titleClasses}>
          {defaultTitle}
        </h2>
        {error.message ? (
          <p
            data-slot="error-boundary-fallback-description"
            className={descriptionClasses}
          >
            {error.message}
          </p>
        ) : null}
        <div
          data-slot="error-boundary-fallback-action"
          className={actionClasses}
        >
          <Button type="button" onClick={this.reset}>
            {defaultRetryLabel}
          </Button>
        </div>
      </div>
    );
  }
}

export function ErrorBoundary(props: ErrorBoundaryProps) {
  const FallbackIcon = useIconOverride("alertTriangle", AlertTriangleIcon);
  const defaultTitle = useI18nMessage(
    "somethingWentWrong",
    undefined,
    "Something went wrong",
  );
  const defaultRetryLabel = useI18nMessage("tryAgain", undefined, "Try again");

  return (
    <ErrorBoundaryRoot
      {...props}
      fallbackIcon={FallbackIcon}
      defaultTitle={defaultTitle}
      defaultRetryLabel={defaultRetryLabel}
    />
  );
}
