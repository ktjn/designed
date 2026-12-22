import { useDirection } from "@base-ui/react/direction-provider";
import { ChevronRightIcon } from "@ktjn/designed-icons";
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from "react";
import { isValidElement, useEffect, useId, useRef, useState } from "react";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import styles from "./tree-view.module.css";

export interface TreeViewNode<T = unknown> {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  children?: readonly TreeViewNode<T>[];
  hasChildren?: boolean;
  data?: T;
}

export interface TreeViewProps<T = unknown>
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  ref?: Ref<HTMLDivElement>;
  items: readonly TreeViewNode<T>[];
  multiple?: boolean;
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (selected: string[]) => void;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  onLoadChildren?: (node: TreeViewNode<T>) => void;
  renderItem?: (node: TreeViewNode<T>) => ReactNode;
  getItemLabel?: (node: TreeViewNode<T>) => string;
}

interface FlatNode<T> {
  node: TreeViewNode<T>;
  level: number;
  parentId: string | null;
  setSize: number;
  posInSet: number;
}

function extractNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function defaultGetItemLabel(node: TreeViewNode): string {
  return extractNodeText(node.label);
}

function flatten<T>(
  items: readonly TreeViewNode<T>[],
  expanded: ReadonlySet<string>,
  level: number,
  parentId: string | null,
  out: FlatNode<T>[],
): void {
  const setSize = items.length;
  for (let index = 0; index < items.length; index += 1) {
    const node = items[index];
    if (!node) continue;
    out.push({ node, level, parentId, setSize, posInSet: index + 1 });
    if (node.children && expanded.has(node.id)) {
      flatten(node.children, expanded, level + 1, node.id, out);
    }
  }
}

export function TreeView<T = unknown>({
  ref,
  items,
  multiple = false,
  selected,
  defaultSelected = [],
  onSelectedChange,
  expanded,
  defaultExpanded = [],
  onExpandedChange,
  onLoadChildren,
  renderItem,
  getItemLabel = defaultGetItemLabel,
  className,
  ...rest
}: TreeViewProps<T>) {
  const ToggleIcon = useIconOverride("chevronRight", ChevronRightIcon);
  const providerDirection = useDirection();
  const treeId = useId();
  const [internalSelected, setInternalSelected] = useState<string[]>(
    Array.from(defaultSelected),
  );
  const currentSelected = selected ?? internalSelected;
  const [internalExpanded, setInternalExpanded] = useState<string[]>(
    Array.from(defaultExpanded),
  );
  const currentExpanded = expanded ?? internalExpanded;
  const expandedSet = new Set(currentExpanded);

  const flat: FlatNode<T>[] = [];
  flatten(items, expandedSet, 0, null, flat);
  const flatById = new Map<string, FlatNode<T>>(
    flat.map((entry) => [entry.node.id, entry]),
  );
  const enabledFlat = flat.filter((entry) => !entry.node.disabled);

  const [activeId, setActiveId] = useState<string | undefined>(
    enabledFlat[0]?.node.id,
  );
  const effectiveActiveId = enabledFlat.some(
    (entry) => entry.node.id === activeId,
  )
    ? activeId
    : enabledFlat[0]?.node.id;

  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const typeaheadBuffer = useRef("");
  const typeaheadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    return () => {
      clearTimeout(typeaheadTimer.current);
    };
  }, []);

  function setExpanded(next: string[]) {
    if (expanded === undefined) {
      setInternalExpanded(next);
    }
    onExpandedChange?.(next);
  }

  function setSelected(next: string[]) {
    if (selected === undefined) {
      setInternalSelected(next);
    }
    onSelectedChange?.(next);
  }

  function toggleExpanded(node: TreeViewNode<T>) {
    if (node.disabled) return;
    const isExpanded = expandedSet.has(node.id);
    if (!isExpanded && node.hasChildren && !node.children) {
      onLoadChildren?.(node);
    }
    const next = isExpanded
      ? currentExpanded.filter((id) => id !== node.id)
      : [...currentExpanded, node.id];
    setExpanded(next);
  }

  function toggleSelected(node: TreeViewNode<T>) {
    if (node.disabled) return;
    if (multiple) {
      const next = currentSelected.includes(node.id)
        ? currentSelected.filter((id) => id !== node.id)
        : [...currentSelected, node.id];
      setSelected(next);
    } else {
      setSelected([node.id]);
    }
  }

  function focusItem(id: string) {
    setActiveId(id);
    itemRefs.current.get(id)?.focus();
  }

  function findNearestEnabledAncestor(parentId: string | null): string | null {
    let currentId = parentId;
    while (currentId) {
      const parent = flatById.get(currentId);
      if (!parent) return null;
      if (!parent.node.disabled) return parent.node.id;
      currentId = parent.parentId;
    }
    return null;
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
    entry: FlatNode<T>,
  ) {
    const index = enabledFlat.findIndex((e) => e.node.id === entry.node.id);
    const hasChildren = Boolean(
      entry.node.children?.length || entry.node.hasChildren,
    );
    const isExpanded = expandedSet.has(entry.node.id);
    const nearestDir = event.currentTarget
      .closest("[dir]")
      ?.getAttribute("dir");
    const resolvedDirection =
      nearestDir === "rtl" || nearestDir === "ltr"
        ? nearestDir
        : providerDirection;
    const expandKey = resolvedDirection === "rtl" ? "ArrowLeft" : "ArrowRight";
    const collapseKey =
      resolvedDirection === "rtl" ? "ArrowRight" : "ArrowLeft";

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = enabledFlat[index + 1];
      if (next) focusItem(next.node.id);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = enabledFlat[index - 1];
      if (prev) focusItem(prev.node.id);
      return;
    }
    if (event.key === expandKey) {
      event.preventDefault();
      if (hasChildren && !isExpanded) {
        toggleExpanded(entry.node);
      } else if (hasChildren && isExpanded) {
        const next = enabledFlat[index + 1];
        if (next?.parentId === entry.node.id) focusItem(next.node.id);
      }
      return;
    }
    if (event.key === collapseKey) {
      event.preventDefault();
      if (hasChildren && isExpanded) {
        toggleExpanded(entry.node);
      } else if (entry.parentId) {
        const ancestorId = findNearestEnabledAncestor(entry.parentId);
        if (ancestorId) focusItem(ancestorId);
      }
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const first = enabledFlat[0];
      if (first) focusItem(first.node.id);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      const last = enabledFlat[enabledFlat.length - 1];
      if (last) focusItem(last.node.id);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleSelected(entry.node);
      if (hasChildren) toggleExpanded(entry.node);
      return;
    }

    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key.length === 1 &&
      /\S/.test(event.key)
    ) {
      const char = event.key.toLowerCase();
      const isRepeatedSingleChar =
        typeaheadBuffer.current.length === 1 &&
        typeaheadBuffer.current === char;
      const nextBuffer = isRepeatedSingleChar
        ? char
        : typeaheadBuffer.current + char;
      typeaheadBuffer.current = nextBuffer;
      clearTimeout(typeaheadTimer.current);
      typeaheadTimer.current = setTimeout(() => {
        typeaheadBuffer.current = "";
      }, 500);
      const startOffset =
        nextBuffer.length === 1 ? index + 1 : Math.max(index, 0);
      for (let step = 0; step < enabledFlat.length; step += 1) {
        const candidate =
          enabledFlat[(startOffset + step) % enabledFlat.length];
        if (
          candidate &&
          getItemLabel(candidate.node)
            .trim()
            .toLowerCase()
            .startsWith(nextBuffer)
        ) {
          focusItem(candidate.node.id);
          break;
        }
      }
    }
  }

  const classes = [styles.root, className].filter(Boolean).join(" ");

  return (
    <div
      ref={ref}
      role="tree"
      data-slot="tree-view"
      aria-multiselectable={multiple || undefined}
      className={classes}
      {...rest}
    >
      {flat.map((entry) => {
        const { node, level, setSize, posInSet } = entry;
        const isExpanded = expandedSet.has(node.id);
        const hasChildren = Boolean(node.children?.length || node.hasChildren);
        const isSelected = currentSelected.includes(node.id);
        const isActive = node.id === effectiveActiveId;

        return (
          <div
            key={node.id}
            ref={(el) => {
              if (el) itemRefs.current.set(node.id, el);
              else itemRefs.current.delete(node.id);
            }}
            role="treeitem"
            data-slot="tree-view-item"
            id={`${treeId}-${node.id}`}
            aria-level={level + 1}
            aria-setsize={setSize}
            aria-posinset={posInSet}
            aria-expanded={hasChildren ? isExpanded : undefined}
            aria-selected={isSelected}
            aria-disabled={node.disabled || undefined}
            data-active={isActive ? "" : undefined}
            data-selected={isSelected ? "" : undefined}
            tabIndex={isActive && !node.disabled ? 0 : -1}
            style={{ "--level": level } as never}
            className={styles.item}
            onClick={() => {
              if (node.disabled) return;
              setActiveId(node.id);
              toggleSelected(node);
              if (hasChildren) toggleExpanded(node);
            }}
            onKeyDown={(event) => handleKeyDown(event, entry)}
          >
            {hasChildren ? (
              <span
                aria-hidden="true"
                data-slot="tree-view-toggle"
                className={styles.toggle}
                onClick={(event) => {
                  event.stopPropagation();
                  if (node.disabled) return;
                  focusItem(node.id);
                  toggleExpanded(node);
                }}
              >
                <ToggleIcon aria-hidden />
              </span>
            ) : (
              <span className={styles.togglePlaceholder} />
            )}
            {node.icon ? (
              <span data-slot="tree-view-item-icon" className={styles.icon}>
                {node.icon}
              </span>
            ) : null}
            <span data-slot="tree-view-item-label" className={styles.label}>
              {renderItem ? renderItem(node) : node.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
