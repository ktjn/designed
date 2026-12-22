import { CloseIcon } from "@ktjn/designed-icons";
import {
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useI18nMessage } from "../designed-provider/i18n-provider.js";
import { useIconOverride } from "../designed-provider/icon-provider.js";
import {
  mergeAriaDescribedBy,
  useFieldContext,
  useFieldControlId,
} from "../field/field-context.js";
import { useFieldsetDisabled } from "../fieldset/fieldset-context.js";
import { useMergedRefs } from "../shared/merge-refs.js";
import styles from "./tag-input.module.css";

export type TagInputRejectReason = "duplicate" | "invalid" | "max";

export interface TagInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange"
  > {
  ref?: Ref<HTMLInputElement>;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (inputValue: string) => void;
  suggestions?: readonly string[];
  suggestionsLabel?: string;
  delimiters?: readonly string[];
  allowDuplicates?: boolean;
  maxTags?: number;
  validate?: (tag: string) => boolean;
  onReject?: (tag: string, reason: TagInputRejectReason) => void;
  invalid?: boolean;
  getRemoveLabel?: (tag: string) => string;
  wrapperClassName?: string;
}

const DEFAULT_DELIMITERS: readonly string[] = [","];

function defaultGetRemoveLabel(tag: string): string {
  return `Remove ${tag}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createDelimiterRegExp(delimiters: readonly string[]): RegExp | null {
  const nonEmpty = delimiters.filter((d) => d.length > 0);
  if (nonEmpty.length === 0) return null;
  const sorted = [...nonEmpty].sort((a, b) => b.length - a.length);
  return new RegExp(sorted.map(escapeRegExp).join("|"));
}

export function TagInput({
  ref,
  value,
  defaultValue,
  onValueChange,
  inputValue,
  defaultInputValue = "",
  onInputValueChange,
  suggestions,
  suggestionsLabel,
  delimiters = DEFAULT_DELIMITERS,
  allowDuplicates = false,
  maxTags,
  validate,
  onReject,
  invalid,
  disabled,
  readOnly,
  name,
  required,
  id,
  className,
  wrapperClassName,
  getRemoveLabel,
  onKeyDown,
  onPaste,
  onFocus,
  onBlur,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: TagInputProps) {
  const Icon = useIconOverride("close", CloseIcon);
  const resolvedGetRemoveLabel = useI18nMessage(
    "getRemoveLabel",
    getRemoveLabel,
    defaultGetRemoveLabel,
  );
  const resolvedSuggestionsLabel = useI18nMessage(
    "suggestions",
    suggestionsLabel,
    "Suggestions",
  );
  const field = useFieldContext();
  const fieldsetDisabled = useFieldsetDisabled();
  const resolvedId = useFieldControlId(id);
  const resolvedInvalid = invalid ?? field?.invalid ?? false;
  const resolvedDisabled = Boolean(
    disabled ?? field?.disabled ?? fieldsetDisabled,
  );
  const resolvedDescribedBy = mergeAriaDescribedBy(
    ariaDescribedBy,
    field?.describedBy,
  );
  const isReadOnly = Boolean(readOnly);
  const isEditable = !resolvedDisabled && !isReadOnly;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mergedInputRef = useMergedRefs(inputRef, ref);
  const listboxId = useId();

  const isTagsControlled = value !== undefined;
  const [internalTags, setInternalTags] = useState<string[]>(() =>
    defaultValue ? Array.from(defaultValue) : [],
  );
  const tags = isTagsControlled ? value : internalTags;

  const isInputControlled = inputValue !== undefined;
  const [internalInputValue, setInternalInputValue] =
    useState<string>(defaultInputValue);
  const currentInputValue = isInputControlled ? inputValue : internalInputValue;

  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

  const delimiterRegex = useMemo(
    () => createDelimiterRegExp(delimiters),
    [delimiters],
  );
  const primaryDelimiter = delimiters.find((d) => d.length > 0) ?? ",";

  const commitTags = useCallback(
    (nextTags: string[]) => {
      if (!isTagsControlled) {
        setInternalTags(nextTags);
      }
      onValueChange?.(nextTags);
    },
    [isTagsControlled, onValueChange],
  );

  const commitInputValue = useCallback(
    (next: string) => {
      if (!isInputControlled) {
        setInternalInputValue(next);
      }
      onInputValueChange?.(next);
    },
    [isInputControlled, onInputValueChange],
  );

  const addCandidates = useCallback(
    (
      rawCandidates: readonly string[],
    ): { addedAny: boolean; rejected: string[] } => {
      if (!isEditable) return { addedAny: false, rejected: [] };
      const nextTags = [...tags];
      const rejected: string[] = [];
      let addedAny = false;

      for (const raw of rawCandidates) {
        const candidate = raw.trim();
        if (candidate === "") continue;

        if (!allowDuplicates && nextTags.includes(candidate)) {
          onReject?.(candidate, "duplicate");
          rejected.push(candidate);
          continue;
        }
        if (validate && !validate(candidate)) {
          onReject?.(candidate, "invalid");
          rejected.push(candidate);
          continue;
        }
        if (maxTags !== undefined && nextTags.length >= maxTags) {
          onReject?.(candidate, "max");
          rejected.push(candidate);
          continue;
        }

        nextTags.push(candidate);
        addedAny = true;
      }

      if (addedAny) {
        commitTags(nextTags);
      }
      return { addedAny, rejected };
    },
    [
      allowDuplicates,
      commitTags,
      isEditable,
      maxTags,
      onReject,
      tags,
      validate,
    ],
  );

  const removeTagAt = useCallback(
    (index: number) => {
      if (!isEditable) return;
      const nextTags = tags.filter((_, i) => i !== index);
      commitTags(nextTags);
      inputRef.current?.focus();
    },
    [commitTags, isEditable, tags],
  );

  const hasSuggestions = suggestions !== undefined;
  const isAtMaxTags = maxTags !== undefined && tags.length >= maxTags;

  const filteredSuggestions = useMemo(() => {
    if (!suggestions) return [];
    const query = currentInputValue.trim().toLowerCase();
    return suggestions.filter((item) => {
      if (!allowDuplicates && tags.includes(item)) return false;
      if (query === "") return true;
      return item.toLowerCase().includes(query);
    });
  }, [allowDuplicates, currentInputValue, suggestions, tags]);

  const canShowSuggestions =
    hasSuggestions &&
    isEditable &&
    !isAtMaxTags &&
    filteredSuggestions.length > 0;

  const showSuggestions = canShowSuggestions && isSuggestionsOpen;

  const resolvedActiveIndex =
    showSuggestions &&
    activeSuggestionIndex >= 0 &&
    activeSuggestionIndex < filteredSuggestions.length
      ? activeSuggestionIndex
      : -1;

  const activeOptionId =
    resolvedActiveIndex >= 0
      ? `${listboxId}-option-${resolvedActiveIndex}`
      : undefined;

  const selectSuggestion = useCallback(
    (suggestion: string) => {
      if (addCandidates([suggestion]).addedAny) {
        commitInputValue("");
        setActiveSuggestionIndex(-1);
      }
      inputRef.current?.focus();
    },
    [addCandidates, commitInputValue],
  );

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!isEditable) return;
    const nextValue = event.target.value;

    if (delimiterRegex?.test(nextValue)) {
      const parts = nextValue.split(delimiterRegex);
      const remainder = parts.pop() ?? "";
      const { rejected } = addCandidates(parts);
      const preservedParts =
        remainder.trim() !== "" ? [...rejected, remainder] : rejected;
      commitInputValue(
        preservedParts.length > 0
          ? preservedParts.join(primaryDelimiter)
          : remainder,
      );
      setActiveSuggestionIndex(-1);
      return;
    }

    commitInputValue(nextValue);
    if (hasSuggestions) {
      setIsSuggestionsOpen(true);
      setActiveSuggestionIndex(-1);
    }
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    if (showSuggestions) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveSuggestionIndex((prev) =>
          prev < 0 ? 0 : (prev + 1) % filteredSuggestions.length,
        );
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveSuggestionIndex((prev) =>
          prev <= 0 ? filteredSuggestions.length - 1 : prev - 1,
        );
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setIsSuggestionsOpen(false);
        setActiveSuggestionIndex(-1);
        return;
      }
    } else if (event.key === "ArrowDown" && canShowSuggestions) {
      event.preventDefault();
      setIsSuggestionsOpen(true);
      setActiveSuggestionIndex(0);
      return;
    }

    if (!isEditable) return;

    if (event.key === "Enter") {
      if (showSuggestions && resolvedActiveIndex >= 0) {
        const chosen = filteredSuggestions[resolvedActiveIndex];
        if (chosen !== undefined) {
          event.preventDefault();
          selectSuggestion(chosen);
          return;
        }
      }

      if (currentInputValue.trim() !== "") {
        event.preventDefault();
        if (addCandidates([currentInputValue]).addedAny) {
          commitInputValue("");
          setActiveSuggestionIndex(-1);
        }
      }
      return;
    }

    if (delimiters.includes(event.key)) {
      event.preventDefault();
      if (currentInputValue.trim() === "") {
        if (currentInputValue !== "") {
          commitInputValue("");
        }
        return;
      }
      if (addCandidates([currentInputValue]).addedAny) {
        commitInputValue("");
        setActiveSuggestionIndex(-1);
      }
      return;
    }

    if (
      event.key === "Backspace" &&
      currentInputValue === "" &&
      tags.length > 0
    ) {
      event.preventDefault();
      commitTags(tags.slice(0, -1));
    }
  };

  const handleInputPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || !isEditable || !delimiterRegex) return;

    const pastedText = event.clipboardData.getData("text");
    if (!delimiterRegex.test(pastedText)) return;

    event.preventDefault();
    const input = event.currentTarget;
    const start = input.selectionStart ?? currentInputValue.length;
    const end = input.selectionEnd ?? currentInputValue.length;
    const combined =
      currentInputValue.slice(0, start) +
      pastedText +
      currentInputValue.slice(end);
    const parts = combined.split(delimiterRegex);
    const { rejected } = addCandidates(parts);
    commitInputValue(rejected.join(primaryDelimiter));
    setActiveSuggestionIndex(-1);
  };

  const handleInputFocus = (event: FocusEvent<HTMLInputElement>) => {
    onFocus?.(event);
    if (hasSuggestions && isEditable) {
      setIsSuggestionsOpen(true);
    }
  };

  const handleInputBlur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    const related = event.relatedTarget as Node | null;
    if (!containerRef.current?.contains(related)) {
      setIsSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }
  };

  const handleWrapperClick = (event: MouseEvent<HTMLDivElement>) => {
    if (resolvedDisabled) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, [role='option'], input")) return;
    inputRef.current?.focus();
  };

  const rootClasses = [
    styles.root,
    resolvedInvalid ? styles.invalid : "",
    wrapperClassName,
  ]
    .filter(Boolean)
    .join(" ");
  const inputClasses = [styles.input, className].filter(Boolean).join(" ");

  const tagCounts = new Map<string, number>();
  const hiddenTagCounts = new Map<string, number>();
  const suggestionCounts = new Map<string, number>();

  return (
    <div ref={containerRef} className={styles.container}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: Clicking the visual input wrapper forwards focus to the native input inside */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Keyboard users interact directly with the focusable input and tag remove buttons inside */}
      <div
        data-slot="tag-input"
        data-disabled={resolvedDisabled ? "" : undefined}
        data-invalid={resolvedInvalid ? "" : undefined}
        data-readonly={isReadOnly ? "" : undefined}
        className={rootClasses}
        onClick={handleWrapperClick}
      >
        {tags.map((tag, index) => {
          const occurrence = tagCounts.get(tag) ?? 0;
          tagCounts.set(tag, occurrence + 1);
          const tagKey = `${tag}-${occurrence}`;

          return (
            <span key={tagKey} data-slot="tag-input-tag" className={styles.tag}>
              <span data-slot="tag-input-tag-label">{tag}</span>
              {isEditable ? (
                <button
                  type="button"
                  data-slot="tag-input-tag-remove"
                  className={styles.tagRemove}
                  aria-label={resolvedGetRemoveLabel(tag)}
                  onClick={() => removeTagAt(index)}
                >
                  <Icon aria-hidden />
                </button>
              ) : null}
            </span>
          );
        })}
        {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role is set dynamically to "combobox" when suggestions are enabled, which supports aria-expanded */}
        <input
          {...rest}
          ref={mergedInputRef}
          id={resolvedId}
          type="text"
          data-slot="tag-input-input"
          className={inputClasses}
          value={currentInputValue}
          disabled={resolvedDisabled}
          readOnly={readOnly}
          required={Boolean(required && tags.length === 0)}
          role={hasSuggestions ? "combobox" : undefined}
          aria-autocomplete={hasSuggestions ? "list" : undefined}
          aria-expanded={hasSuggestions ? showSuggestions : undefined}
          aria-controls={showSuggestions ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={ariaInvalid ?? (resolvedInvalid || undefined)}
          aria-required={ariaRequired ?? (required || undefined)}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          onPaste={handleInputPaste}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
        />
      </div>
      {name
        ? tags.map((tag) => {
            const occurrence = hiddenTagCounts.get(tag) ?? 0;
            hiddenTagCounts.set(tag, occurrence + 1);
            return (
              <input
                key={`${tag}-${occurrence}`}
                type="hidden"
                name={name}
                value={tag}
                disabled={resolvedDisabled}
              />
            );
          })
        : null}
      {showSuggestions ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={resolvedSuggestionsLabel}
          data-slot="tag-input-listbox"
          className={styles.listbox}
        >
          {filteredSuggestions.map((suggestion, index) => {
            const occurrence = suggestionCounts.get(suggestion) ?? 0;
            suggestionCounts.set(suggestion, occurrence + 1);
            const isHighlighted = index === resolvedActiveIndex;
            return (
              // biome-ignore lint/a11y/useKeyWithClickEvents: Keyboard navigation is handled on the combobox input via aria-activedescendant
              // biome-ignore lint/a11y/useFocusableInteractive: Options stay unfocusable by design; the combobox input owns focus and drives selection via aria-activedescendant
              <div
                key={`${suggestion}-${occurrence}`}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={isHighlighted}
                data-slot="tag-input-option"
                data-highlighted={isHighlighted ? "" : undefined}
                className={styles.option}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectSuggestion(suggestion)}
              >
                {suggestion}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
