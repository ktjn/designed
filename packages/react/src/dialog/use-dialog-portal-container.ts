import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../shared/use-isomorphic-layout-effect.js";

const SCOPE_ATTRIBUTES = [
  "data-brand",
  "data-color-scheme",
  "data-density",
  "data-contrast",
  "dir",
] as const;

type ScopeAttr = (typeof SCOPE_ATTRIBUTES)[number];
type ResolvedScopeAttrs = Partial<Record<ScopeAttr, string>>;

interface SharedHostEntry {
  host: HTMLDivElement;
  count: number;
}

export interface PortalActivityEventDetails {
  isCanceled?: boolean;
}

const sharedHosts = new Map<HTMLElement, SharedHostEntry>();

export const PortalActivityContext = createContext<boolean | undefined>(
  undefined,
);

export function usePortalActivity(open?: boolean, defaultOpen?: boolean) {
  const isControlled = open !== undefined;
  const [mounted, setMounted] = useState(Boolean(open ?? defaultOpen));
  if (open && !mounted) {
    setMounted(true);
  }
  const active = Boolean(open) || mounted;

  const onOpenChange = useCallback(
    (next: boolean, eventDetails?: PortalActivityEventDetails) => {
      if (isControlled) {
        return;
      }
      if (next && !eventDetails?.isCanceled) {
        setMounted(true);
      }
    },
    [isControlled],
  );

  const onOpenChangeComplete = useCallback((next: boolean) => {
    if (!next) {
      setMounted(false);
    }
  }, []);

  return { active, onOpenChange, onOpenChangeComplete };
}

function collectResolvedScope(node: HTMLElement): {
  attrs: ResolvedScopeAttrs;
  nearestNestedScope: HTMLElement | null;
  ancestors: HTMLElement[];
} {
  const attrs: ResolvedScopeAttrs = {};
  const ancestors: HTMLElement[] = [];
  let nearestNestedScope: HTMLElement | null = null;
  const ownerDocument = node.ownerDocument;

  let current: HTMLElement | null = node.parentElement;
  while (current) {
    ancestors.push(current);
    const isRoot =
      current === ownerDocument.documentElement ||
      current === ownerDocument.body;
    for (const attr of SCOPE_ATTRIBUTES) {
      if (attrs[attr] === undefined && current.hasAttribute(attr)) {
        const value = current.getAttribute(attr);
        if (value !== null) {
          attrs[attr] = value;
        }
        if (!isRoot && nearestNestedScope === null) {
          nearestNestedScope = current;
        }
      }
    }
    current = current.parentElement;
  }

  return { attrs, nearestNestedScope, ancestors };
}

function applyScopeAttrs(host: HTMLElement, attrs: ResolvedScopeAttrs) {
  for (const attr of SCOPE_ATTRIBUTES) {
    const value = attrs[attr];
    if (value !== undefined) {
      host.setAttribute(attr, value);
    } else {
      host.removeAttribute(attr);
    }
  }
}

function acquireSharedHost(
  scope: HTMLElement,
  attrs: ResolvedScopeAttrs,
): HTMLDivElement {
  const ownerDocument = scope.ownerDocument;
  const existing = sharedHosts.get(scope);
  if (existing) {
    existing.count += 1;
    applyScopeAttrs(existing.host, attrs);
    if (!existing.host.isConnected) {
      ownerDocument.body.appendChild(existing.host);
    }
    return existing.host;
  }

  const host = ownerDocument.createElement("div");
  host.setAttribute("data-slot", "portal-theme-scope");
  applyScopeAttrs(host, attrs);
  ownerDocument.body.appendChild(host);
  sharedHosts.set(scope, { host, count: 1 });
  return host;
}

function releaseSharedHost(scope: HTMLElement) {
  const existing = sharedHosts.get(scope);
  if (!existing) {
    return;
  }
  existing.count -= 1;
  if (existing.count <= 0) {
    existing.host.remove();
    sharedHosts.delete(scope);
  }
}

export function useDialogPortalContainer(enabled?: boolean) {
  const contextActive = useContext(PortalActivityContext);
  const isEnabled = enabled ?? contextActive ?? true;
  const [scopeNode, setScopeNode] = useState<HTMLSpanElement | null>(null);
  const [resolvedState, setResolvedState] = useState<{
    ready: boolean;
    host: HTMLElement | undefined;
  }>({ ready: false, host: undefined });
  const pendingReleasesRef = useRef<HTMLElement[]>([]);

  const scopeRef = useCallback((node: HTMLSpanElement | null) => {
    setScopeNode(node);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (pendingReleasesRef.current.length === 0) {
      return;
    }
    const pending = pendingReleasesRef.current;
    pendingReleasesRef.current = [];
    for (const scope of pending) {
      releaseSharedHost(scope);
    }
  }, [resolvedState]);

  useIsomorphicLayoutEffect(() => {
    if (!isEnabled || !scopeNode || typeof document === "undefined") {
      setResolvedState((prev) =>
        !prev.ready && prev.host === undefined
          ? prev
          : { ready: false, host: undefined },
      );
      return;
    }

    let activeScope: HTMLElement | null = null;
    let hasSynced = false;

    const sync = () => {
      const resolved = collectResolvedScope(scopeNode);
      if (resolved.nearestNestedScope === activeScope) {
        if (activeScope) {
          const entry = sharedHosts.get(activeScope);
          if (entry) {
            applyScopeAttrs(entry.host, resolved.attrs);
          }
        } else if (!hasSynced) {
          setResolvedState((prev) =>
            prev.ready && prev.host === undefined
              ? prev
              : { ready: true, host: undefined },
          );
        }
        hasSynced = true;
        return resolved.ancestors;
      }

      if (activeScope) {
        pendingReleasesRef.current.push(activeScope);
      }

      activeScope = resolved.nearestNestedScope;
      hasSynced = true;
      if (activeScope) {
        const nextHost = acquireSharedHost(activeScope, resolved.attrs);
        setResolvedState((prev) =>
          prev.ready && prev.host === nextHost
            ? prev
            : { ready: true, host: nextHost },
        );
      } else {
        setResolvedState((prev) =>
          prev.ready && prev.host === undefined
            ? prev
            : { ready: true, host: undefined },
        );
      }
      return resolved.ancestors;
    };

    const ancestors = sync();

    const observer = new MutationObserver(() => {
      sync();
    });
    for (const target of ancestors) {
      observer.observe(target, {
        attributes: true,
        attributeFilter: [...SCOPE_ATTRIBUTES],
      });
    }

    return () => {
      observer.disconnect();
      if (pendingReleasesRef.current.length > 0) {
        const pending = pendingReleasesRef.current;
        pendingReleasesRef.current = [];
        for (const scope of pending) {
          releaseSharedHost(scope);
        }
      }
      if (activeScope) {
        releaseSharedHost(activeScope);
        activeScope = null;
      }
      setResolvedState((prev) =>
        !prev.ready && prev.host === undefined
          ? prev
          : { ready: false, host: undefined },
      );
    };
  }, [isEnabled, scopeNode]);

  const container: HTMLElement | null | undefined = isEnabled
    ? resolvedState.ready
      ? resolvedState.host
      : null
    : undefined;

  return { container, scopeRef };
}
