import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import {
  type FieldsetHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useMemo,
} from "react";
import styles from "./fieldset.module.css";
import { FieldsetContext, useFieldsetDisabled } from "./fieldset-context.js";

export interface FieldsetRootProps
  extends FieldsetHTMLAttributes<HTMLFieldSetElement> {
  ref?: Ref<HTMLFieldSetElement>;
  children?: ReactNode;
}

export interface FieldsetLegendProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

function FieldsetRoot({
  disabled,
  className,
  children,
  ...rest
}: FieldsetRootProps) {
  const parentDisabled = useFieldsetDisabled();
  const resolvedDisabled = Boolean(disabled || parentDisabled);
  const contextValue = useMemo(
    () => ({ disabled: resolvedDisabled }),
    [resolvedDisabled],
  );
  const classes = [styles.root, className].filter(Boolean).join(" ");

  return (
    <FieldsetContext.Provider value={contextValue}>
      <BaseFieldset.Root
        data-slot="fieldset"
        disabled={resolvedDisabled}
        className={classes}
        {...rest}
      >
        {children}
      </BaseFieldset.Root>
    </FieldsetContext.Provider>
  );
}

function FieldsetLegend({ className, children, ...rest }: FieldsetLegendProps) {
  const classes = [styles.legend, className].filter(Boolean).join(" ");
  return (
    <BaseFieldset.Legend
      data-slot="fieldset-legend"
      className={classes}
      {...rest}
    >
      {children}
    </BaseFieldset.Legend>
  );
}

export const Fieldset = Object.assign(FieldsetRoot, {
  Legend: FieldsetLegend,
});
