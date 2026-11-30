import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import type {
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref,
} from "react";
import { createContext, useContext } from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import type { OverlayFocusTarget } from "../dialog/overlay-focus.js";
import {
  PortalActivityContext,
  useDialogPortalContainer,
  usePortalActivity,
} from "../dialog/use-dialog-portal-container.js";
import { useFieldContext, useFieldControlId } from "../field/field-context.js";
import type { ChangeEventDetails } from "../shared/change-event-details.js";
import styles from "./combobox.module.css";

const ComboboxValueSerializerContext =
  createContext<(value: unknown) => string>(String);

export interface ComboboxItem<Value> {
  label: string;
  value: Value;
  disabled?: boolean;
}

type ComboboxValue<
  Value,
  Multiple extends boolean | undefined,
> = Multiple extends true ? Value[] : Value;

export interface ComboboxRootProps<
  Value = unknown,
  Multiple extends boolean | undefined = false,
> {
  value?: ComboboxValue<Value, Multiple> | null;
  defaultValue?: ComboboxValue<Value, Multiple>;
  onValueChange?: (
    value:
      | ComboboxValue<Value, Multiple>
      | (Multiple extends true ? never : null),
    eventDetails?: ChangeEventDetails,
  ) => void;
  multiple?: Multiple;
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (inputValue: string) => void;
  disabled?: boolean;
  readOnly?: boolean;
  name?: string;
  items: ReadonlyArray<ComboboxItem<Value>>;
  itemToStringValue?: (value: Value) => string;
  filter?: ((item: ComboboxItem<Value>, query: string) => boolean) | null;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, eventDetails?: ChangeEventDetails) => void;
  children?: ReactNode;
}

function ComboboxRoot<
  Value = unknown,
  Multiple extends boolean | undefined = false,
>({
  value,
  defaultValue,
  onValueChange,
  onInputValueChange,
  disabled,
  items,
  itemToStringValue = String,
  multiple,
  filter,
  open,
  defaultOpen,
  onOpenChange,
  children,
  ...rest
}: ComboboxRootProps<Value, Multiple>) {
  const field = useFieldContext();
  const activity = usePortalActivity(open, defaultOpen);
  const findItem = (itemValue: Value) =>
    items.find((item) => item.value === itemValue) ?? null;

  const resolveValue = (
    input: ComboboxValue<Value, Multiple> | null | undefined,
  ) => {
    if (input === undefined) {
      return undefined;
    }
    if (input === null) {
      return null;
    }
    if (multiple) {
      return (input as Value[])
        .map((itemValue) => findItem(itemValue))
        .filter((item): item is ComboboxItem<Value> => item !== null);
    }
    return findItem(input as Value);
  };

  return (
    <PortalActivityContext.Provider value={activity.active}>
      <BaseCombobox.Root
        items={items}
        multiple={multiple}
        disabled={disabled ?? field?.disabled}
        itemToStringLabel={(item: ComboboxItem<Value>) => item.label}
        itemToStringValue={(item: ComboboxItem<Value>) =>
          itemToStringValue(item.value)
        }
        isItemEqualToValue={(
          item: ComboboxItem<Value>,
          other: ComboboxItem<Value>,
        ) => item.value === other.value}
        filter={
          filter === null
            ? null
            : filter
              ? (item: ComboboxItem<Value>, query: string) =>
                  filter(item, query)
              : undefined
        }
        open={open}
        defaultOpen={defaultOpen}
        value={resolveValue(value) as never}
        defaultValue={resolveValue(defaultValue) as never}
        onValueChange={(
          next: ComboboxItem<Value> | ComboboxItem<Value>[] | null,
          eventDetails,
        ) => {
          if (multiple) {
            onValueChange?.(
              (next as ComboboxItem<Value>[]).map(
                (item) => item.value,
              ) as ComboboxValue<Value, Multiple>,
              eventDetails,
            );
          } else {
            const item = next as ComboboxItem<Value> | null;
            onValueChange?.(
              (item ? item.value : null) as
                | ComboboxValue<Value, Multiple>
                | (Multiple extends true ? never : null),
              eventDetails,
            );
          }
        }}
        onInputValueChange={(inputValue) => onInputValueChange?.(inputValue)}
        onOpenChange={(next, eventDetails) => {
          activity.onOpenChange(next);
          onOpenChange?.(next, eventDetails);
        }}
        onOpenChangeComplete={activity.onOpenChangeComplete}
        {...rest}
      >
        <ComboboxValueSerializerContext
          value={itemToStringValue as (value: unknown) => string}
        >
          {children}
        </ComboboxValueSerializerContext>
      </BaseCombobox.Root>
    </PortalActivityContext.Provider>
  );
}

export type ComboboxSize = "small" | "medium" | "large";

export interface ComboboxInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  ref?: Ref<HTMLInputElement>;
  size?: ComboboxSize;
}

function ComboboxInput({
  id,
  className,
  size = "medium",
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: ComboboxInputProps) {
  const field = useFieldContext();
  const resolvedId = useFieldControlId(id);
  const classes = [styles.input, styles[size], className]
    .filter(Boolean)
    .join(" ");
  return (
    <BaseCombobox.Input
      data-slot="combobox-input"
      id={resolvedId}
      aria-describedby={ariaDescribedBy ?? field?.describedBy}
      aria-invalid={ariaInvalid ?? (field?.invalid || undefined)}
      className={classes}
      {...rest}
    />
  );
}

export type ComboboxSide = "top" | "right" | "bottom" | "left";
export type ComboboxAlign = "start" | "center" | "end";

export interface ComboboxContentProps<Value = unknown>
  extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  emptyMessage?: ReactNode;
  initialFocus?: OverlayFocusTarget;
  finalFocus?: OverlayFocusTarget;
  side?: ComboboxSide;
  sideOffset?: number;
  align?: ComboboxAlign;
  alignOffset?: number;
  collisionPadding?: number | Partial<Record<ComboboxSide, number>>;
  renderItem?: (item: ComboboxItem<Value>) => ReactNode;
}

function ComboboxContent<Value = unknown>({
  className,
  emptyMessage,
  initialFocus,
  finalFocus,
  side,
  sideOffset = 4,
  align,
  alignOffset,
  collisionPadding,
  renderItem,
  ...rest
}: ComboboxContentProps<Value>) {
  const { container, scopeRef } = useDialogPortalContainer();
  const itemToStringValue = useContext(ComboboxValueSerializerContext);
  const dictEmptyMessage = useI18nMessage("empty", undefined, "No results");
  const resolvedEmptyMessage = emptyMessage ?? dictEmptyMessage;
  return (
    <>
      <span hidden ref={scopeRef} />
      <BaseCombobox.Portal container={container}>
        <BaseCombobox.Positioner
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          className={styles.positioner}
        >
          <BaseCombobox.Popup
            data-slot="combobox-content"
            initialFocus={initialFocus}
            finalFocus={finalFocus}
            className={
              className ? `${styles.popup} ${className}` : styles.popup
            }
            {...rest}
          >
            <BaseCombobox.Empty className={styles.empty}>
              {resolvedEmptyMessage}
            </BaseCombobox.Empty>
            <BaseCombobox.List>
              {(item: ComboboxItem<Value>) => (
                <BaseCombobox.Item
                  key={itemToStringValue(item.value)}
                  value={item}
                  disabled={item.disabled}
                  data-slot="combobox-item"
                  className={styles.item}
                >
                  {renderItem ? renderItem(item) : item.label}
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </>
  );
}

export const Combobox = Object.assign(ComboboxRoot, {
  Input: ComboboxInput,
  Content: ComboboxContent,
});
