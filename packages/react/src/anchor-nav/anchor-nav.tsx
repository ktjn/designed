import { useRender } from "@base-ui/react/use-render";
import {
  type AnchorHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type LiHTMLAttributes,
  type MouseEvent,
  type OlHTMLAttributes,
  type ReactElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import styles from "./anchor-nav.module.css";

interface AnchorNavContextValue {
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  smoothScroll: boolean;
  registerLink: (href: string) => void;
  unregisterLink: (href: string) => void;
}

const AnchorNavContext = createContext<AnchorNavContextValue | null>(null);

function extractFragmentId(href: string): string | null {
  if (!href.startsWith("#") || href.length <= 1) {
    return null;
  }
  const raw = href.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function compareDocumentOrder(a: Element, b: Element): number {
  if (a === b) return 0;
  const position = a.compareDocumentPosition(b);
  if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
  if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
  return 0;
}

export interface AnchorNavRootProps extends HTMLAttributes<HTMLElement> {
  ref?: React.Ref<HTMLElement>;
  smoothScroll?: boolean;
}

export interface AnchorNavListProps extends OlHTMLAttributes<HTMLOListElement> {
  ref?: React.Ref<HTMLOListElement>;
}

export interface AnchorNavItemProps extends LiHTMLAttributes<HTMLLIElement> {
  ref?: React.Ref<HTMLLIElement>;
}

export interface AnchorNavLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  ref?: React.Ref<HTMLAnchorElement>;
  render?: ReactElement;
  href: string;
}

function AnchorNavRoot({
  ref,
  "aria-label": ariaLabel,
  smoothScroll = true,
  className,
  ...rest
}: AnchorNavRootProps) {
  const classes = [styles.root, className].filter(Boolean).join(" ");
  const resolvedAriaLabel = useI18nMessage(
    "tableOfContents",
    ariaLabel,
    "Table of contents",
  );
  const computedAriaLabel =
    ariaLabel !== undefined
      ? ariaLabel
      : rest["aria-labelledby"] !== undefined
        ? undefined
        : resolvedAriaLabel;

  const [activeId, setActiveId] = useState<string | null>(null);
  const linkCountsRef = useRef<Map<string, number>>(new Map());
  const observedElementsRef = useRef<Map<string, Element>>(new Map());
  const intersectingRef = useRef<Set<Element>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);

  const pickFirstIntersectingId = useCallback((): string | null => {
    const candidates = Array.from(intersectingRef.current).filter(
      (element) => element.isConnected && linkCountsRef.current.has(element.id),
    );
    if (candidates.length === 0) {
      return null;
    }
    candidates.sort(compareDocumentOrder);
    return candidates[0]?.id ?? null;
  }, []);

  const ensureObserver = useCallback((): IntersectionObserver | null => {
    if (observerRef.current) {
      return observerRef.current;
    }
    if (typeof IntersectionObserver === "undefined") {
      return null;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersectingRef.current.add(entry.target);
          } else {
            intersectingRef.current.delete(entry.target);
          }
        }
        const nextActiveId = pickFirstIntersectingId();
        if (nextActiveId !== null) {
          setActiveId(nextActiveId);
        }
      },
      { rootMargin: "-10% 0px -80% 0px" },
    );
    observerRef.current = observer;
    return observer;
  }, [pickFirstIntersectingId]);

  const registerLink = useCallback(
    (href: string) => {
      const id = extractFragmentId(href);
      if (!id) return;
      const previousCount = linkCountsRef.current.get(id) ?? 0;
      linkCountsRef.current.set(id, previousCount + 1);
      if (previousCount > 0) return;

      const observer = ensureObserver();
      if (!observer) return;
      const target = document.getElementById(id);
      if (target) {
        observedElementsRef.current.set(id, target);
        observer.observe(target);
      }
    },
    [ensureObserver],
  );

  const unregisterLink = useCallback(
    (href: string) => {
      const id = extractFragmentId(href);
      if (!id) return;
      const previousCount = linkCountsRef.current.get(id) ?? 0;
      if (previousCount <= 1) {
        linkCountsRef.current.delete(id);
        const element = observedElementsRef.current.get(id);
        if (element) {
          observerRef.current?.unobserve(element);
          intersectingRef.current.delete(element);
          observedElementsRef.current.delete(id);
        }
        setActiveId((current) =>
          current === id ? pickFirstIntersectingId() : current,
        );
      } else {
        linkCountsRef.current.set(id, previousCount - 1);
      }
    },
    [pickFirstIntersectingId],
  );

  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
      observedElementsRef.current.clear();
      intersectingRef.current.clear();
    };
  }, []);

  const contextValue = useMemo(
    () => ({
      activeId,
      setActiveId,
      smoothScroll,
      registerLink,
      unregisterLink,
    }),
    [activeId, smoothScroll, registerLink, unregisterLink],
  );

  return (
    <AnchorNavContext.Provider value={contextValue}>
      <nav
        ref={ref}
        data-slot="anchor-nav"
        aria-label={computedAriaLabel}
        className={classes}
        {...rest}
      />
    </AnchorNavContext.Provider>
  );
}

function AnchorNavList({ className, ...rest }: AnchorNavListProps) {
  const classes = [styles.list, className].filter(Boolean).join(" ");
  return <ol data-slot="anchor-nav-list" className={classes} {...rest} />;
}

function AnchorNavItem({ className, ...rest }: AnchorNavItemProps) {
  const classes = [styles.item, className].filter(Boolean).join(" ");
  return <li data-slot="anchor-nav-item" className={classes} {...rest} />;
}

function AnchorNavLink({
  ref,
  render,
  href,
  className,
  onClick,
  "aria-current": ariaCurrentProp,
  ...rest
}: AnchorNavLinkProps) {
  const context = useContext(AnchorNavContext);
  if (!context) {
    throw new Error("AnchorNav.Link must be used within AnchorNav");
  }
  const { activeId, setActiveId, smoothScroll, registerLink, unregisterLink } =
    context;

  useEffect(() => {
    registerLink(href);
    return () => unregisterLink(href);
  }, [href, registerLink, unregisterLink]);

  const fragmentId = extractFragmentId(href);
  const active = fragmentId !== null && activeId === fragmentId;
  const classes = [styles.link, className].filter(Boolean).join(" ");

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      if (event.defaultPrevented) return;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }
      if (!fragmentId) return;
      const target = document.getElementById(fragmentId);
      if (!target) return;
      event.preventDefault();
      setActiveId(fragmentId);
      const prefersReducedMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ??
        false;
      target.scrollIntoView({
        behavior: !smoothScroll || prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [fragmentId, onClick, setActiveId, smoothScroll],
  );

  const props = {
    ...rest,
    "data-slot": "anchor-nav-link",
    "data-active": active ? "" : undefined,
    "aria-current": active ? ("location" as const) : ariaCurrentProp,
    href,
    className: classes,
    onClick: handleClick,
  };

  const link = useRender({
    enabled: Boolean(render),
    ref,
    render,
    props,
  });

  return render ? link : <a ref={ref} {...props} />;
}

export const AnchorNav = Object.assign(AnchorNavRoot, {
  List: AnchorNavList,
  Item: AnchorNavItem,
  Link: AnchorNavLink,
});
