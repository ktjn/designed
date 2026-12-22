import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { ChevronDownIcon } from "@ktjn/designed-icons";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactElement,
  ReactNode,
  Ref,
} from "react";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import styles from "./collapsible.module.css";

export interface CollapsibleRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  ref?: Ref<HTMLDivElement>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  children?: ReactNode;
}

function CollapsibleRoot({
  onOpenChange,
  className,
  ...rest
}: CollapsibleRootProps) {
  return (
    <BaseCollapsible.Root
      data-slot="collapsible"
      onOpenChange={onOpenChange ? (open) => onOpenChange(open) : undefined}
      className={className ? `${styles.root} ${className}` : styles.root}
      {...rest}
    />
  );
}

export interface CollapsibleTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  render?: ReactElement;
  nativeButton?: boolean;
  children?: ReactNode;
}

function CollapsibleTrigger({
  render,
  className,
  children,
  ...rest
}: CollapsibleTriggerProps) {
  const Icon = useIconOverride("chevronDown", ChevronDownIcon);
  const classes = render
    ? className
    : className
      ? `${styles.trigger} ${className}`
      : styles.trigger;
  return (
    <BaseCollapsible.Trigger
      data-slot="collapsible-trigger"
      render={render}
      className={classes}
      {...rest}
    >
      {render ? (
        children
      ) : (
        <>
          <span>{children}</span>
          <Icon aria-hidden className={styles.icon} />
        </>
      )}
    </BaseCollapsible.Trigger>
  );
}

export interface CollapsiblePanelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  keepMounted?: boolean;
  children?: ReactNode;
}

function CollapsiblePanel({
  className,
  children,
  ...rest
}: CollapsiblePanelProps) {
  return (
    <BaseCollapsible.Panel
      data-slot="collapsible-panel"
      className={className ? `${styles.panel} ${className}` : styles.panel}
      {...rest}
    >
      {children}
    </BaseCollapsible.Panel>
  );
}

export const Collapsible = Object.assign(CollapsibleRoot, {
  Trigger: CollapsibleTrigger,
  Panel: CollapsiblePanel,
});
