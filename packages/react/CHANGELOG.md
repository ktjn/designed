# @ktjn/design-react

## 0.9.0

### Minor Changes

- 8ef0407: Add `invalid`, `disabled`, `readOnly`, and `required` support to several form components (Checkbox, CheckboxCard, CheckboxGroup, PasswordInput, SearchInput, Slider, SplitButton, Switch, TagInput), wire Spinner and Table.ExpandButton labels through I18nProvider, and export `FieldsetContext`, `useFieldsetDisabled`, `hasRenderableContent`, `useMergedRefs`, `DEFAULT_I18N_MESSAGES`, and `PortalActivityEventDetails` for consumers building custom form fields. Fixes a `color-swatch.tsx` type error and a Table.ExpandButton bug where a default `aria-label` leaked out alongside a consumer-supplied `aria-labelledby`.

## 0.8.2

### Patch Changes

- ed2a59c: Name `Calendar` and `DatePicker` day buttons with the localized full date (for example "Tuesday, September 1, 2026") instead of the ISO date, so the visible day number is part of the accessible name (WCAG 2.5.3). The ISO date is available as `data-date` on each day button.
- Updated dependencies [4c54a03]
- Updated dependencies [e5f2160]
  - @ktjn/designed-tokens@0.7.0

## 0.8.1

### Patch Changes

- 7b06f00: Apply disabled-date rules to typed DatePicker values, label the calendar dialog, and keep Calendar keyboard navigation working across unavailable dates. Support stable keys and form values for object-valued Combobox items through `itemToStringValue`.

## 0.8.0

### Minor Changes

- e193d43: - Show and announce CopyButton failures, support a custom `errorLabel`, and expose transient `copied` and `error` values on `data-state`.
  - Add CommandPalette `status` for loading and error messages and `getResultsAnnouncement` for localized result-count announcements.
  - Export `useCopyToClipboard` and add `xs` and `sm` icon-only CopyButton sizes.
  - Add a compact `small` size to `Tabs.Tab`.
  - Add semantic Card roots, Stat tone accents, custom RelativeTime formatting, and per-instance StatusIndicator icons.

## 0.7.0

### Minor Changes

- 349050c: Add polymorphic `render`, Table/Resizable/PageHeader/Stat, SegmentedControl, AvatarGroup, StatusIndicator, Banner, TagGroup, TagInput, Popconfirm, ContextualHelp, Timeline, RelativeTime, ColorSwatch, ColorPicker, AnchorNav, ErrorBoundary and DesignedProvider; add a canonical `size` prop to form controls.
- **Breaking change for `Input`.** `InputProps.size` now takes `"small"`, `"medium"`, or `"large"`. The native numeric `size` attribute is no longer forwarded. Type wrappers that spread props into `Input` with `InputProps`, or omit `size` from `InputHTMLAttributes<HTMLInputElement>` if the wrapper handles sizing itself. Use a native `<input>` when you need the numeric attribute.

### Patch Changes

- Updated dependencies [28c53a2]
  - @ktjn/designed-icons@0.4.0

## 0.6.0

### Minor Changes

- acdc8a8: Rename packages to `@ktjn/designed-tokens`, `@ktjn/designed-icons`, and `@ktjn/designed-react`, and ship review fixes:
  - `@ktjn/designed-tokens`: emit ordered cascade sub-layers (`ds.tokens.base`, `ds.tokens.density`, `ds.tokens.scheme`, `ds.tokens.contrast`, `ds.tokens.brand`), remove redundant `color.border.focus` from dark scheme, add explicit default-dimension reset rules (`light`/`default`) for nested scopes, and apply `editorial` dark overrides under OS `prefers-color-scheme: dark`.
  - `@ktjn/designed-icons`: renamed from `@ktjn/design-icons`.
  - `@ktjn/designed-react`: portal overlays to `document.body` inside a theme-stamped host to prevent `overflow: hidden` clipping and `transform` stacking issues; compute `Field` `aria-describedby` dynamically from mounted `Field.Description`/`Field.Error` and add full DOM escape hatches; filter `FileUpload` drops by `accept`; add per-slot position descriptions on `OTPField`; add `render` prop on `Dialog`, `AlertDialog`, `Drawer`, `Menu`, and `Popover` triggers/close controls; keep `Button` focusable while `loading` via `aria-disabled`/`aria-busy`; standardize React 19 `ref`-as-prop across all components.

### Patch Changes

- Updated dependencies [acdc8a8]
  - @ktjn/designed-tokens@0.6.0
  - @ktjn/designed-icons@0.3.0

## 0.5.0

### Minor Changes

- fb134e8: - `@ktjn/design-tokens`:
  - Wrap emitted token stylesheets in `@layer ds.tokens` (`@layer ds.tokens, ds.components;`).
  - Fix OS dark mode (`prefers-color-scheme: dark`) combined with explicit `data-contrast="more"` to apply dark high-contrast token overrides instead of light high-contrast overrides.
  - `@ktjn/design-react`:
    - Wrap built component CSS Modules in `@layer ds.components`.
    - Sync `FileUpload` removals and drops into the native `<input type="file">` via `DataTransfer` so `FormData` submits the exact visible file list, and add `getRemoveLabel` for localization.
    - Validate `DatePicker` typed values against ISO calendar validity and `min`/`max` on commit and native form submission, and enforce `readOnly` on both input and calendar popover.
    - Preserve a keyboard tab stop across `Calendar` month navigation, clamp `PageUp`/`PageDown` month-end jumps, and add locale-aware `weekStartsOn` (with `Home`/`End` aligned to the resolved week boundaries).
    - Sync explicit child control `id` / `Field controlId` with `Field.Label`, expose `htmlFor` on `Field.Label`, and propagate `Field disabled` to form controls.
    - Scope `Select`, `Combobox`, `Popover`, and `Tooltip` portals to the nearest theme container so popups inherit scoped dark/brand/contrast themes.
    - Support `className` escape hatches consistently across inputs, buttons, links, and overlay triggers/contents, and widen the `@ktjn/design-tokens` peer range (`^0.3.0`) for independent patch/minor upgrades.

### Patch Changes

- Updated dependencies [fb134e8]
  - @ktjn/design-tokens@0.5.0

## 0.4.0

### Minor Changes

- f6dee9b: - `@ktjn/design-tokens`: export single-file `@ktjn/design-tokens/css/all.css` bundle combining base tokens and all theme overrides in cascade order.
  - `@ktjn/design-icons`: add `CalendarIcon` and `UploadIcon` (16 icons total).
  - `@ktjn/design-react`:
    - Add minimal layout primitives (`Stack`, `Grid`, `Container`) and shadcn-inspired components (`Kbd`, `ButtonGroup`, `InputGroup`, `AspectRatio`, `Sidebar` + `useSidebar`).
    - Add `ghost` variant and `icon` size to `Button`.
    - Extend `Menu` and `ContextMenu` with `Group`, `GroupLabel`, `CheckboxItem`, `RadioGroup`, `RadioItem`, `Separator`, and `Shortcut`.
    - Add consistent `data-slot` attributes across all components and wire `CalendarIcon` / `UploadIcon` into `DatePicker` and `FileUpload`.

### Patch Changes

- Updated dependencies [f6dee9b]
  - @ktjn/design-tokens@0.4.0
  - @ktjn/design-icons@0.2.0

## 0.3.0

### Minor Changes

- d7a16d4: Add 17 standard components (`Autocomplete`, `Calendar`, `Collapsible`, `CommandPalette`, `ContextMenu`, `DatePicker`, `Drawer`, `EmptyState`, `FileUpload`, `Meter`, `OTPField`, `PreviewCard`, `ScrollArea`, `Stepper`, `Tag`, `Toolbar`, `VisuallyHidden`) and extend `@media (forced-colors: active)` styling across interactive form controls and overlays.
- 72e6fce: Expand `@ktjn/design-icons` to 14 core monochrome icons, add platform `prefers-color-scheme` / `prefers-contrast` media queries overridable via `data-*` attributes, add `Button` `small`/`medium`/`large` sizes, `loading` state, and forced-colors styling, and integrate `@ktjn/design-icons` into `NumberField` and `Pagination`.

### Patch Changes

- Updated dependencies [72e6fce]
  - @ktjn/design-icons@0.1.0
  - @ktjn/design-tokens@0.3.0

## 0.2.0

### Minor Changes

- a465d27: Add semantic status tokens (`info`, `success`, `warning`, `danger`), fix dark + high-contrast composition, add the `editorial` brand override, and add 17 React components (`Alert`, `Avatar`, `Badge`, `Breadcrumb`, `Card`, `Fieldset`, `NumberField`, `Pagination`, `Progress`, `Separator`, `Skeleton`, `Slider`, `Spinner`, `Table`, `Toast`/`useToast`, `Toggle`, `ToggleGroup`).

### Patch Changes

- c28416e: Keep dialogs within the viewport and preserve scoped themes. Improve the visibility of selected and invalid states, correct RTL switch positioning, and honor reduced-motion preferences.
- Updated dependencies [a465d27]
  - @ktjn/design-tokens@0.2.0

## 0.1.0

### Minor Changes

- 1b6fbbf: Visual polish: accessible control borders (3:1), hover/focus/disabled states, popup elevation, consistent control sizing and line-height, dialog/popover surfaces, accordion chevron, link underline. Adds tokens: `border.control`, `border.strong`, `background.muted`, `background.selected`, `space.stack.*`, `space.surface`, `radius.surface`, `shadow.*`, `font.line-height.*`. Default control block padding reduced to `space.200`.

### Patch Changes

- Updated dependencies [1b6fbbf]
  - @ktjn/design-tokens@0.1.0
