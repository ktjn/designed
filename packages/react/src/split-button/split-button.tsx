import { ChevronDownIcon } from "@ktjn/designed-icons";
import type { ReactNode } from "react";
import { Button, type ButtonProps } from "../button/button.js";
import { ButtonGroup } from "../button-group/button-group.js";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import { Menu } from "../menu/menu.js";
import styles from "./split-button.module.css";

export interface SplitButtonProps
  extends Omit<ButtonProps, "render" | "children"> {
  menuLabel?: string;
  menu: ReactNode;
  children?: ReactNode;
}

export function SplitButton({
  menuLabel,
  variant = "primary",
  size = "medium",
  disabled,
  loading,
  menu,
  children,
  className,
  ...rest
}: SplitButtonProps) {
  const Icon = useIconOverride("chevronDown", ChevronDownIcon);
  const resolvedMenuLabel = useI18nMessage(
    "moreActions",
    menuLabel,
    "More actions",
  );
  const triggerDisabled = Boolean(disabled || loading);
  const groupClasses = [styles.root, className].filter(Boolean).join(" ");

  return (
    <Menu>
      <ButtonGroup data-slot="split-button" className={groupClasses}>
        <Button
          variant={variant}
          size={size}
          disabled={disabled}
          loading={loading}
          {...rest}
        >
          {children}
        </Button>
        <Menu.Trigger
          disabled={triggerDisabled}
          render={
            <Button
              variant={variant}
              size={size}
              disabled={triggerDisabled}
              aria-label={resolvedMenuLabel}
              className={size === "icon" ? undefined : styles.trigger}
            />
          }
        >
          <Icon aria-hidden />
        </Menu.Trigger>
      </ButtonGroup>
      <Menu.Content>{menu}</Menu.Content>
    </Menu>
  );
}
