import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useRender } from "@base-ui/react/use-render";
import { ChevronLeftIcon, ChevronRightIcon } from "@ktjn/designed-icons";
import {
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  cloneElement,
  createContext,
  type HTMLAttributes,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useId,
  useMemo,
  useState,
} from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import {
  useDialogPortalContainer,
  usePortalActivity,
} from "../dialog/use-dialog-portal-container.js";
import { hasRenderableContent } from "../shared/has-renderable-content.js";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.js";
import styles from "./sidebar.module.css";

export interface UseSidebarResult {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

interface SidebarIdsContextValue {
  sidebarId: string;
  mobileSidebarId: string;
  registerSidebarId: (id: string | undefined) => void;
}

const SidebarContext = createContext<UseSidebarResult | null>(null);
const SidebarIdsContext = createContext<SidebarIdsContextValue | null>(null);

export function useSidebar(): UseSidebarResult {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error("useSidebar must be used within Sidebar.Provider");
  }
  return ctx;
}

export interface SidebarProviderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  mobileOpen?: boolean;
  defaultMobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

function SidebarProvider({
  open,
  defaultOpen = true,
  onOpenChange,
  mobileOpen,
  defaultMobileOpen = false,
  onMobileOpenChange,
  className,
  children,
  ...rest
}: SidebarProviderProps) {
  const generatedSidebarId = useId();
  const mobileSidebarId = useId();
  const [customSidebarId, setCustomSidebarId] = useState<string | undefined>();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [uncontrolledMobileOpen, setUncontrolledMobileOpen] =
    useState(defaultMobileOpen);

  const currentOpen = open ?? uncontrolledOpen;
  const currentMobileOpen = mobileOpen ?? uncontrolledMobileOpen;

  const setOpen = (next: boolean) => {
    if (open === undefined) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  };

  const setMobileOpen = (next: boolean) => {
    if (mobileOpen === undefined) {
      setUncontrolledMobileOpen(next);
    }
    onMobileOpenChange?.(next);
  };

  const sidebarId = customSidebarId ?? generatedSidebarId;
  const idsContextValue = useMemo(
    () => ({
      sidebarId,
      mobileSidebarId,
      registerSidebarId: setCustomSidebarId,
    }),
    [sidebarId, mobileSidebarId],
  );

  const classes = [styles.shell, className].filter(Boolean).join(" ");

  return (
    <SidebarIdsContext.Provider value={idsContextValue}>
      <SidebarContext.Provider
        value={{
          open: currentOpen,
          setOpen,
          toggle: () => setOpen(!currentOpen),
          mobileOpen: currentMobileOpen,
          setMobileOpen,
        }}
      >
        <div
          data-slot="sidebar-provider"
          data-state={currentOpen ? "expanded" : "collapsed"}
          className={classes}
          {...rest}
        >
          {children}
        </div>
      </SidebarContext.Provider>
    </SidebarIdsContext.Provider>
  );
}

export interface SidebarRootProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement>;
  mobileTitle?: string;
  children?: ReactNode;
}

function SidebarRoot({
  id,
  mobileTitle,
  className,
  children,
  ...rest
}: SidebarRootProps) {
  const { open, mobileOpen, setMobileOpen } = useSidebar();
  const ids = useContext(SidebarIdsContext);
  const resolvedMobileTitle = useI18nMessage(
    "navigation",
    mobileTitle,
    "Navigation",
  );
  const activity = usePortalActivity(mobileOpen);
  const { container, scopeRef } = useDialogPortalContainer(activity.active);
  const classes = [styles.sidebar, className].filter(Boolean).join(" ");

  const registerSidebarId = ids?.registerSidebarId;
  useIsomorphicLayoutEffect(() => {
    registerSidebarId?.(id);
    return () => {
      registerSidebarId?.(undefined);
    };
  }, [id, registerSidebarId]);

  const resolvedId = id ?? ids?.sidebarId;

  return (
    <>
      <aside
        id={resolvedId}
        data-slot="sidebar"
        data-state={open ? "expanded" : "collapsed"}
        inert={!open || undefined}
        className={classes}
        {...rest}
      >
        {mobileOpen ? null : children}
      </aside>
      <span hidden ref={scopeRef} />
      <BaseDialog.Root
        open={mobileOpen}
        onOpenChange={(next) => {
          activity.onOpenChange(next);
          setMobileOpen(next);
        }}
        onOpenChangeComplete={activity.onOpenChangeComplete}
      >
        <BaseDialog.Portal container={container}>
          <BaseDialog.Backdrop className={styles.mobileBackdrop} />
          <BaseDialog.Popup
            id={ids?.mobileSidebarId}
            data-slot="sidebar-mobile"
            className={styles.mobilePopup}
          >
            <VisuallyHidden>
              <BaseDialog.Title>{resolvedMobileTitle}</BaseDialog.Title>
            </VisuallyHidden>
            {children}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>
    </>
  );
}

export interface SidebarHeaderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

function SidebarHeader({ className, ...rest }: SidebarHeaderProps) {
  return (
    <div
      data-slot="sidebar-header"
      className={className ? `${styles.header} ${className}` : styles.header}
      {...rest}
    />
  );
}

export interface SidebarContentProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
}

function SidebarContent({ className, ...rest }: SidebarContentProps) {
  return (
    <nav
      data-slot="sidebar-content"
      className={className ? `${styles.content} ${className}` : styles.content}
      {...rest}
    />
  );
}

export interface SidebarFooterProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

function SidebarFooter({ className, ...rest }: SidebarFooterProps) {
  return (
    <div
      data-slot="sidebar-footer"
      className={className ? `${styles.footer} ${className}` : styles.footer}
      {...rest}
    />
  );
}

export interface SidebarGroupProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

function SidebarGroup({ className, ...rest }: SidebarGroupProps) {
  return (
    <div
      data-slot="sidebar-group"
      className={className ? `${styles.group} ${className}` : styles.group}
      {...rest}
    />
  );
}

export interface SidebarGroupLabelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

function SidebarGroupLabel({ className, ...rest }: SidebarGroupLabelProps) {
  return (
    <div
      data-slot="sidebar-group-label"
      className={
        className ? `${styles.groupLabel} ${className}` : styles.groupLabel
      }
      {...rest}
    />
  );
}

export interface SidebarItemProps
  extends Omit<HTMLAttributes<HTMLElement>, "onClick"> {
  ref?: Ref<HTMLAnchorElement> | Ref<HTMLButtonElement> | Ref<HTMLElement>;
  render?: ReactElement;
  nativeButton?: boolean;
  active?: boolean;
  icon?: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  disabled?: boolean;
  type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
  onClick?: MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;
  children?: ReactNode;
}

function SidebarItem({
  ref,
  render,
  nativeButton = render?.type === "button",
  active = false,
  icon,
  href,
  target,
  rel,
  disabled,
  type = "button",
  className,
  children,
  onClick,
  onClickCapture,
  ...rest
}: SidebarItemProps) {
  const classes = [styles.item, className].filter(Boolean).join(" ");
  const content = (
    <>
      {icon ? (
        <span className={styles.itemIcon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </>
  );
  const resolvedRender =
    render && disabled
      ? cloneElement(render as ReactElement<{ href?: string }>, {
          href: undefined,
        })
      : render;
  const composedItem = useRender({
    enabled: Boolean(resolvedRender),
    ref: ref as Ref<HTMLElement> | undefined,
    render: resolvedRender,
    props: {
      "data-slot": "sidebar-item",
      "data-active": active ? "true" : undefined,
      ...rest,
      ...(disabled
        ? { href: undefined }
        : href !== undefined
          ? { href }
          : {}),
      ...(target !== undefined && { target }),
      ...(rel !== undefined && { rel }),
      ...(nativeButton && { type, disabled }),
      ...(!nativeButton && disabled && { "aria-disabled": true, tabIndex: -1 }),
      "aria-current": active ? "page" : rest["aria-current"],
      className: classes,
      children: content,
      onClick: disabled
        ? (event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
            event.preventDefault();
            event.stopPropagation();
          }
        : onClick,
      onClickCapture: disabled
        ? (event: React.MouseEvent<HTMLElement>) => {
            event.preventDefault();
            event.stopPropagation();
            onClickCapture?.(event);
          }
        : onClickCapture,
    },
  });

  if (render) {
    return composedItem;
  }

  if (href !== undefined) {
    const linkProps: AnchorHTMLAttributes<HTMLAnchorElement> = {
      ...(rest as AnchorHTMLAttributes<HTMLAnchorElement>),
      ...(disabled ? {} : { href }),
      target,
      rel,
      "aria-disabled": disabled ? "true" : rest["aria-disabled"],
      tabIndex: disabled ? -1 : rest.tabIndex,
      onClickCapture: disabled
        ? (event) => {
            event.preventDefault();
            event.stopPropagation();
            (
              onClickCapture as
                | MouseEventHandler<HTMLAnchorElement>
                | undefined
            )?.(event);
          }
        : (onClickCapture as
            | MouseEventHandler<HTMLAnchorElement>
            | undefined),
      onClick: disabled
        ? (event) => {
            event.preventDefault();
            event.stopPropagation();
          }
        : (onClick as MouseEventHandler<HTMLAnchorElement> | undefined),
      "aria-current": active ? "page" : rest["aria-current"],
      className: classes,
    };
    return (
      <a
        ref={ref as Ref<HTMLAnchorElement> | undefined}
        data-slot="sidebar-item"
        data-active={active ? "true" : undefined}
        {...linkProps}
      >
        {content}
      </a>
    );
  }

  const buttonProps: ButtonHTMLAttributes<HTMLButtonElement> = {
    ...(rest as ButtonHTMLAttributes<HTMLButtonElement>),
    type,
    disabled,
    onClickCapture: onClickCapture as
      | MouseEventHandler<HTMLButtonElement>
      | undefined,
    onClick: onClick as MouseEventHandler<HTMLButtonElement> | undefined,
    "aria-current": active ? "page" : rest["aria-current"],
    className: classes,
  };
  return (
    <button
      ref={ref as Ref<HTMLButtonElement> | undefined}
      data-slot="sidebar-item"
      data-active={active ? "true" : undefined}
      {...buttonProps}
    >
      {content}
    </button>
  );
}

export interface SidebarInsetProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

function SidebarInset({ className, ...rest }: SidebarInsetProps) {
  return (
    <div
      data-slot="sidebar-inset"
      className={className ? `${styles.inset} ${className}` : styles.inset}
      {...rest}
    />
  );
}

export interface SidebarTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  mobile?: boolean;
}

function SidebarTrigger({
  mobile = false,
  className,
  onClick,
  "aria-label": ariaLabel,
  "aria-controls": ariaControls,
  children,
  ...rest
}: SidebarTriggerProps) {
  const { open, toggle, mobileOpen, setMobileOpen } = useSidebar();
  const ids = useContext(SidebarIdsContext);
  const resolvedAriaLabel = useI18nMessage(
    "toggleSidebar",
    ariaLabel,
    "Toggle sidebar",
  );
  const expanded = mobile ? mobileOpen : open;
  const CollapseIcon = useIconOverride("chevronLeft", ChevronLeftIcon);
  const ExpandIcon = useIconOverride("chevronRight", ChevronRightIcon);
  const resolvedControls =
    ariaControls ??
    (mobile ? (mobileOpen ? ids?.mobileSidebarId : undefined) : ids?.sidebarId);
  const computedAriaLabel =
    ariaLabel !== undefined
      ? ariaLabel
      : rest["aria-labelledby"] !== undefined || hasRenderableContent(children)
        ? undefined
        : resolvedAriaLabel;

  return (
    <button
      type="button"
      data-slot="sidebar-trigger"
      aria-label={computedAriaLabel}
      aria-controls={resolvedControls}
      aria-expanded={expanded}
      className={className ? `${styles.trigger} ${className}` : styles.trigger}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) {
          return;
        }
        if (mobile) {
          setMobileOpen(!mobileOpen);
        } else {
          toggle();
        }
      }}
      {...rest}
    >
      {children ??
        (expanded ? <CollapseIcon aria-hidden /> : <ExpandIcon aria-hidden />)}
    </button>
  );
}

export const Sidebar = Object.assign(SidebarRoot, {
  Provider: SidebarProvider,
  Header: SidebarHeader,
  Content: SidebarContent,
  Footer: SidebarFooter,
  Group: SidebarGroup,
  GroupLabel: SidebarGroupLabel,
  Item: SidebarItem,
  Inset: SidebarInset,
  Trigger: SidebarTrigger,
});
