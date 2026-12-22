import { type Ref, type RefCallback, useRef } from "react";

interface MergedRefsCache<T> {
  refs: Array<Ref<T> | undefined>;
  callback: RefCallback<T>;
}

function createMergedRefCallback<T>(
  refs: Array<Ref<T> | undefined>,
): RefCallback<T> {
  return (node: T | null) => {
    const cleanups: Array<() => void> = [];
    let hasCleanup = false;

    for (const ref of refs) {
      if (!ref) {
        continue;
      }
      if (typeof ref === "function") {
        const cleanup = ref(node);
        if (node !== null && typeof cleanup === "function") {
          hasCleanup = true;
          cleanups.push(cleanup);
        } else if (node !== null) {
          cleanups.push(() => {
            ref(null);
          });
        }
      } else {
        ref.current = node;
        if (node !== null) {
          cleanups.push(() => {
            ref.current = null;
          });
        }
      }
    }

    if (hasCleanup) {
      return () => {
        for (const cleanup of cleanups) {
          cleanup();
        }
      };
    }
  };
}

export function useMergedRefs<T>(
  ...refs: Array<Ref<T> | undefined>
): RefCallback<T> {
  const cacheRef = useRef<MergedRefsCache<T> | null>(null);

  if (
    cacheRef.current === null ||
    cacheRef.current.refs.length !== refs.length ||
    cacheRef.current.refs.some((prev, index) => !Object.is(prev, refs[index]))
  ) {
    cacheRef.current = {
      refs,
      callback: createMergedRefCallback(refs),
    };
  }

  return cacheRef.current.callback;
}
