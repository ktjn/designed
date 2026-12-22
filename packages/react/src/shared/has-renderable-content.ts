import { Children, type ReactNode } from "react";

export function hasRenderableContent(node: ReactNode): boolean {
  if (node === null || node === undefined || typeof node === "boolean") {
    return false;
  }
  if (typeof node === "string") {
    return node.length > 0;
  }
  if (typeof node === "number") {
    return true;
  }
  return Children.toArray(node).some((child) => child !== "");
}
