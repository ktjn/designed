import { render } from "@testing-library/react";
import { createRef, type Ref, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useMergedRefs } from "./merge-refs.js";

function Harness({
  refs,
  onMergedRef,
}: {
  refs: Array<Ref<HTMLDivElement> | undefined>;
  onMergedRef?: (callback: Ref<HTMLDivElement>) => void;
}) {
  const mergedRef = useMergedRefs(...refs);
  onMergedRef?.(mergedRef);
  return <div ref={mergedRef} data-testid="target" />;
}

function StableWrapper({
  activeRef,
  onMergedRef,
}: {
  activeRef: Ref<HTMLDivElement>;
  onMergedRef: (callback: Ref<HTMLDivElement>) => void;
}) {
  const internalRef = useRef<HTMLDivElement | null>(null);
  return <Harness refs={[activeRef, internalRef]} onMergedRef={onMergedRef} />;
}

describe("useMergedRefs", () => {
  it("assigns and clears object refs and callback refs on mount and unmount", () => {
    const objectRef = createRef<HTMLDivElement>();
    const callbackRef = vi.fn();

    const { getByTestId, unmount } = render(
      <Harness refs={[objectRef, undefined, callbackRef]} />,
    );

    const node = getByTestId("target");
    expect(objectRef.current).toBe(node);
    expect(callbackRef).toHaveBeenCalledTimes(1);
    expect(callbackRef).toHaveBeenCalledWith(node);

    unmount();
    expect(objectRef.current).toBeNull();
    expect(callbackRef).toHaveBeenCalledTimes(2);
    expect(callbackRef).toHaveBeenLastCalledWith(null);
  });

  it("forwards React 19 callback ref cleanup functions and still cleans up sibling refs", () => {
    const cleanup = vi.fn();
    const cleanupRef = vi.fn(() => cleanup);
    const objectRef = createRef<HTMLDivElement>();
    const legacyRef = vi.fn();

    const { getByTestId, unmount } = render(
      <Harness refs={[cleanupRef, objectRef, legacyRef]} />,
    );

    const node = getByTestId("target");
    expect(cleanupRef).toHaveBeenCalledTimes(1);
    expect(cleanupRef).toHaveBeenCalledWith(node);
    expect(objectRef.current).toBe(node);
    expect(legacyRef).toHaveBeenCalledWith(node);
    expect(cleanup).not.toHaveBeenCalled();

    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(cleanupRef).toHaveBeenCalledTimes(1);
    expect(objectRef.current).toBeNull();
    expect(legacyRef).toHaveBeenLastCalledWith(null);
  });

  it("returns a memoized callback reference when input refs are unchanged and updates when a ref changes", () => {
    const seen: Array<Ref<HTMLDivElement>> = [];
    const refA = createRef<HTMLDivElement>();
    const refB = createRef<HTMLDivElement>();
    const onMergedRef = (cb: Ref<HTMLDivElement>) => {
      seen.push(cb);
    };

    const { rerender, getByTestId } = render(
      <StableWrapper activeRef={refA} onMergedRef={onMergedRef} />,
    );
    rerender(<StableWrapper activeRef={refA} onMergedRef={onMergedRef} />);

    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(seen[1]);
    expect(refA.current).toBe(getByTestId("target"));

    rerender(<StableWrapper activeRef={refB} onMergedRef={onMergedRef} />);
    expect(seen).toHaveLength(3);
    expect(seen[2]).not.toBe(seen[1]);
    expect(refA.current).toBeNull();
    expect(refB.current).toBe(getByTestId("target"));
  });
});
