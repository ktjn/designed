# @ktjn/designed-tokens

## 0.7.0

### Minor Changes

- 4c54a03: Add categorical chart colors: `color.data.series.1`–`8` and `color.data.series.other`, with separate light and dark values validated for color-vision-deficiency separation and 3:1 contrast against default and subtle backgrounds.
- e5f2160: Replace the color palette with cool slate neutrals, an indigo Default accent, a plum Editorial accent, and sky, green, amber, and red status ramps. The dark scheme now uses a near-black slate canvas with lifted panels, an indigo-tinted selected surface, and its own action colors: light primary and danger fills with dark labels, so the same tokens stay readable as link text, error text, and indicators. Action labels, links, and error text reach 7:1 in every brand, scheme, and contrast combination.

  Breaking changes for JSON and TypeScript consumers and custom brands:
  - Primitive ramps `color.blue` and `color.violet` are removed. Use `color.indigo`, `color.plum`, or `color.sky`. The `color.neutral` and status ramps have new values and steps.
  - In the dark scheme, `--ds-color-action-primary-foreground` and `--ds-color-action-danger-foreground` are dark. Custom brands that override primary fills must also set `--ds-color-action-primary-foreground`.

## 0.6.1

### Patch Changes

- 48d87c3: Compose nested color scheme, brand, and contrast settings with `light-dark()` so colors follow the effective theme. Preserve explicit `data-color-scheme` selections when a stylesheet also declares a native color scheme.

## 0.6.0

### Minor Changes

- acdc8a8: Rename packages to `@ktjn/designed-tokens`, `@ktjn/designed-icons`, and `@ktjn/designed-react`, and ship review fixes:
  - `@ktjn/designed-tokens`: emit ordered cascade sub-layers (`ds.tokens.base`, `ds.tokens.density`, `ds.tokens.scheme`, `ds.tokens.contrast`, `ds.tokens.brand`), remove redundant `color.border.focus` from dark scheme, add explicit default-dimension reset rules (`light`/`default`) for nested scopes, and apply `editorial` dark overrides under OS `prefers-color-scheme: dark`.
  - `@ktjn/designed-icons`: renamed from `@ktjn/design-icons`.
  - `@ktjn/designed-react`: portal overlays to `document.body` inside a theme-stamped host to prevent `overflow: hidden` clipping and `transform` stacking issues; compute `Field` `aria-describedby` dynamically from mounted `Field.Description`/`Field.Error` and add full DOM escape hatches; filter `FileUpload` drops by `accept`; add per-slot position descriptions on `OTPField`; add `render` prop on `Dialog`, `AlertDialog`, `Drawer`, `Menu`, and `Popover` triggers/close controls; keep `Button` focusable while `loading` via `aria-disabled`/`aria-busy`; standardize React 19 `ref`-as-prop across all components.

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

## 0.4.0

### Minor Changes

- f6dee9b: - `@ktjn/design-tokens`: export single-file `@ktjn/design-tokens/css/all.css` bundle combining base tokens and all theme overrides in cascade order.
  - `@ktjn/design-icons`: add `CalendarIcon` and `UploadIcon` (16 icons total).
  - `@ktjn/design-react`:
    - Add minimal layout primitives (`Stack`, `Grid`, `Container`) and shadcn-inspired components (`Kbd`, `ButtonGroup`, `InputGroup`, `AspectRatio`, `Sidebar` + `useSidebar`).
    - Add `ghost` variant and `icon` size to `Button`.
    - Extend `Menu` and `ContextMenu` with `Group`, `GroupLabel`, `CheckboxItem`, `RadioGroup`, `RadioItem`, `Separator`, and `Shortcut`.
    - Add consistent `data-slot` attributes across all components and wire `CalendarIcon` / `UploadIcon` into `DatePicker` and `FileUpload`.

## 0.3.0

### Minor Changes

- 72e6fce: Expand `@ktjn/design-icons` to 14 core monochrome icons, add platform `prefers-color-scheme` / `prefers-contrast` media queries overridable via `data-*` attributes, add `Button` `small`/`medium`/`large` sizes, `loading` state, and forced-colors styling, and integrate `@ktjn/design-icons` into `NumberField` and `Pagination`.

## 0.2.0

### Minor Changes

- a465d27: Add semantic status tokens (`info`, `success`, `warning`, `danger`), fix dark + high-contrast composition, add the `editorial` brand override, and add 17 React components (`Alert`, `Avatar`, `Badge`, `Breadcrumb`, `Card`, `Fieldset`, `NumberField`, `Pagination`, `Progress`, `Separator`, `Skeleton`, `Slider`, `Spinner`, `Table`, `Toast`/`useToast`, `Toggle`, `ToggleGroup`).

## 0.1.0

### Minor Changes

- 1b6fbbf: Visual polish: accessible control borders (3:1), hover/focus/disabled states, popup elevation, consistent control sizing and line-height, dialog/popover surfaces, accordion chevron, link underline. Adds tokens: `border.control`, `border.strong`, `background.muted`, `background.selected`, `space.stack.*`, `space.surface`, `radius.surface`, `shadow.*`, `font.line-height.*`. Default control block padding reduced to `space.200`.
