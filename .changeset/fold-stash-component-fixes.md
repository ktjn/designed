---
"@ktjn/designed-react": minor
---

Add `invalid`, `disabled`, `readOnly`, and `required` support to several form components (Checkbox, CheckboxCard, CheckboxGroup, PasswordInput, SearchInput, Slider, SplitButton, Switch, TagInput), wire Spinner and Table.ExpandButton labels through I18nProvider, and export `FieldsetContext`, `useFieldsetDisabled`, `hasRenderableContent`, `useMergedRefs`, `DEFAULT_I18N_MESSAGES`, and `PortalActivityEventDetails` for consumers building custom form fields. Fixes a `color-swatch.tsx` type error and a Table.ExpandButton bug where a default `aria-label` leaked out alongside a consumer-supplied `aria-labelledby`.
