# Designed

[![Build and Deploy](https://github.com/ktjn/designed/actions/workflows/build.yml/badge.svg)](https://github.com/ktjn/designed/actions/workflows/build.yml)
[![Storybook](https://img.shields.io/badge/Storybook-Live-ff4785?logo=storybook&logoColor=white)](https://ktjn.github.io/designed/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js >= 26](https://img.shields.io/badge/Node.js-%3E%3D26-339933?logo=node.js&logoColor=white)](.nvmrc)

Framework-independent DTCG design tokens, monochrome SVG icons, and an accessible client-side React 19 component library built on native HTML and Base UI.

**[Explore Live Storybook ->](https://ktjn.github.io/designed/)**

## Packages

| Package                 | Description                                                                               | Docs                                |
| ----------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------- |
| `@ktjn/designed-tokens` | Zero-JS DTCG design tokens compiled to CSS custom properties, JSON, and TypeScript types  | [README](packages/tokens/README.md) |
| `@ktjn/designed-react`  | 102 accessible client-side React 19 components styled with CSS Modules and Cascade Layers | [README](packages/react/README.md)  |
| `@ktjn/designed-icons`  | 36 tree-shakeable monochrome SVG icons using `currentColor`                               | [README](packages/icons/README.md)  |

## Requirements & Scope

- **Client-side React 19 only**: targets client-rendered React 19 apps (`react >= 19`). Does not ship `"use client"` directives or React Server Components (RSC) exports.
- **CSS Modules bundler**: ships unprocessed `.module.css` alongside ESM JS; requires a CSS-Modules-aware bundler (Vite, webpack, Rollup, Parcel).
- **Private Base UI internals**: Base UI powers complex interactive behavior internally (`@base-ui/react` `^1.9.0`) and never appears in public types (`packages/react/api-report.d.ts`). Apps using `@base-ui/react` directly on a compatible `1.x` version (`>=1.9.0 <2.0.0`) share a single resolved installation.

## Quick Start

Configure `@ktjn` in `.npmrc` (GitHub token with `read:packages`):

```ini
@ktjn:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Install the packages:

```sh
pnpm add @ktjn/designed-tokens @ktjn/designed-react
pnpm add @ktjn/designed-icons
```

Import tokens once at your entry point and render components:

```tsx
import "@ktjn/designed-tokens/css/all.css";
import { Button, Dialog, Field, Input } from "@ktjn/designed-react";

export function Example() {
  return (
    <Dialog>
      <Dialog.Trigger render={<Button variant="primary">Edit</Button>} />
      <Dialog.Content>
        <Dialog.Title>Profile</Dialog.Title>
        <Field>
          <Field.Label>Name</Field.Label>
          <Input name="name" />
        </Field>
        <Dialog.Close>Done</Dialog.Close>
      </Dialog.Content>
    </Dialog>
  );
}
```

## Custom elements and router links

Pass a React element to `render` to use it as the component's root. Custom
components must forward the received DOM props and ref to their interactive
element.

```tsx
<Button render={<RouterLink to="/settings" />}>Settings</Button>
<Breadcrumb.Link render={<RouterLink to="/docs" />}>Docs</Breadcrumb.Link>
<Sidebar.Item active render={<RouterLink to="/home" />}>Home</Sidebar.Item>
```

For button-like wrappers such as `Toggle` and `Collapsible.Trigger`, set
`nativeButton={false}` if the replacement does not render a native button.
Set `nativeButton` on `Menu.Item` and `ContextMenu.Item` when their
replacement renders a native button.

## CSS Cascade Layers & Tailwind Coexistence

Token and component rules declare an explicit sub-layer order under `ds`:

```css
@layer ds.tokens.base,
  ds.tokens.density,
  ds.tokens.scheme,
  ds.tokens.contrast,
  ds.tokens.brand,
  ds.components;
```

- Unlayered consumer CSS overrides `@layer ds.components` without `!important`.
- With **Tailwind CSS**, declare the global layer order on the first line of your main stylesheet so Tailwind `base` (preflight) stays below `ds` while Tailwind `utilities` override `ds.components`:

```css
@layer theme, base, ds, components, utilities;
@import "tailwindcss";
@import "@ktjn/designed-tokens/css/all.css";
```

## Theming

Compose four independent dimensions on `<html>` or any nested container:

```html
<html
  data-brand="default"
  data-color-scheme="dark"
  data-density="compact"
  data-contrast="more"
>
```

- `data-brand`: `"default"` | `"editorial"`
- `data-color-scheme`: `"light"` | `"dark"` (follows `prefers-color-scheme: dark` when unset)
- `data-density`: `"default"` | `"compact"`
- `data-contrast`: `"default"` | `"more"` (follows `prefers-contrast: more` when unset)
- Nested scopes can reset back to any default value (for example `<div data-color-scheme="light">` inside a dark page).
- Overlays portal to `document.body` inside a theme-stamped host to prevent `overflow: hidden` clipping or `transform` stacking bugs.
- `Theme` sets these attributes from its props. `useTheme()` reads the settings declared by enclosing `Theme` components. Unset settings follow the surrounding CSS and browser preferences.
- `DirectionProvider` sets the subtree's `dir` attribute and Base UI direction. Its `direction` defaults to `"ltr"`.

## Component Catalog

Every public export from `@ktjn/designed-react` links to its live Storybook story (verified by `packages/react/tests/readme-catalog.test.ts`):

- **Layout**: [AspectRatio](https://ktjn.github.io/designed/?path=/story/aspectratio--sixteen-by-nine), [Container](https://ktjn.github.io/designed/?path=/story/container--default), [Grid](https://ktjn.github.io/designed/?path=/story/grid--three-columns), [Resizable](https://ktjn.github.io/designed/?path=/story/resizable--default), [ScrollArea](https://ktjn.github.io/designed/?path=/story/scrollarea--default), [Separator](https://ktjn.github.io/designed/?path=/story/separator--horizontal), [Sidebar](https://ktjn.github.io/designed/?path=/story/sidebar--default), [Stack](https://ktjn.github.io/designed/?path=/story/stack--vertical)
- **Actions & Forms**: [Autocomplete](https://ktjn.github.io/designed/?path=/story/autocomplete--default), [Button](https://ktjn.github.io/designed/?path=/story/button--primary), [ButtonGroup](https://ktjn.github.io/designed/?path=/story/buttongroup--horizontal), [Calendar](https://ktjn.github.io/designed/?path=/story/calendar--default), [Checkbox](https://ktjn.github.io/designed/?path=/story/checkbox--unchecked), [CheckboxCard](https://ktjn.github.io/designed/?path=/story/checkboxcard--default), [CheckboxGroup](https://ktjn.github.io/designed/?path=/story/checkboxgroup--default), [ColorPicker](https://ktjn.github.io/designed/?path=/story/colorpicker--default), [Combobox](https://ktjn.github.io/designed/?path=/story/combobox--default), [CopyButton](https://ktjn.github.io/designed/?path=/story/copybutton--default), [DatePicker](https://ktjn.github.io/designed/?path=/story/datepicker--default), [Field](https://ktjn.github.io/designed/?path=/story/field--default), [Fieldset](https://ktjn.github.io/designed/?path=/story/fieldset--default), [FileUpload](https://ktjn.github.io/designed/?path=/story/fileupload--default), [Input](https://ktjn.github.io/designed/?path=/story/input--default), [InputGroup](https://ktjn.github.io/designed/?path=/story/inputgroup--default), [Link](https://ktjn.github.io/designed/?path=/story/link--default), [NumberField](https://ktjn.github.io/designed/?path=/story/numberfield--default), [OTPField](https://ktjn.github.io/designed/?path=/story/otpfield--default), [PasswordInput](https://ktjn.github.io/designed/?path=/story/passwordinput--default), [RadioCard](https://ktjn.github.io/designed/?path=/story/radiocard--default), [RadioGroup](https://ktjn.github.io/designed/?path=/story/radiogroup--default), [SearchInput](https://ktjn.github.io/designed/?path=/story/searchinput--default), [SegmentedControl](https://ktjn.github.io/designed/?path=/story/segmentedcontrol--default), [Select](https://ktjn.github.io/designed/?path=/story/select--default), [Slider](https://ktjn.github.io/designed/?path=/story/slider--default), [SplitButton](https://ktjn.github.io/designed/?path=/story/splitbutton--default), [Switch](https://ktjn.github.io/designed/?path=/story/switch--off), [TagInput](https://ktjn.github.io/designed/?path=/story/taginput--default), [Textarea](https://ktjn.github.io/designed/?path=/story/textarea--default), [TimePicker](https://ktjn.github.io/designed/?path=/story/timepicker--default), [Toggle](https://ktjn.github.io/designed/?path=/story/toggle--default), [ToggleGroup](https://ktjn.github.io/designed/?path=/story/togglegroup--single), [Toolbar](https://ktjn.github.io/designed/?path=/story/toolbar--default)
- **Overlays & Disclosure**: [Accordion](https://ktjn.github.io/designed/?path=/story/accordion--default), [AlertDialog](https://ktjn.github.io/designed/?path=/story/alertdialog--default), [Collapsible](https://ktjn.github.io/designed/?path=/story/collapsible--default), [CommandPalette](https://ktjn.github.io/designed/?path=/story/commandpalette--default), [ContextMenu](https://ktjn.github.io/designed/?path=/story/contextmenu--default), [ContextualHelp](https://ktjn.github.io/designed/?path=/story/contextualhelp--default), [Dialog](https://ktjn.github.io/designed/?path=/story/dialog--default), [Drawer](https://ktjn.github.io/designed/?path=/story/drawer--right), [Menu](https://ktjn.github.io/designed/?path=/story/menu--default), [Menubar](https://ktjn.github.io/designed/?path=/story/menubar--default), [NavigationMenu](https://ktjn.github.io/designed/?path=/story/navigationmenu--default), [Popconfirm](https://ktjn.github.io/designed/?path=/story/popconfirm--default), [Popover](https://ktjn.github.io/designed/?path=/story/popover--default), [PreviewCard](https://ktjn.github.io/designed/?path=/story/previewcard--default), [Tabs](https://ktjn.github.io/designed/?path=/story/tabs--default), [Tooltip](https://ktjn.github.io/designed/?path=/story/tooltip--default), [TreeView](https://ktjn.github.io/designed/?path=/story/treeview--default)
- **Navigation, Feedback & Display**: [Alert](https://ktjn.github.io/designed/?path=/story/alert--info), [AnchorNav](https://ktjn.github.io/designed/?path=/story/anchornav--default), [Avatar](https://ktjn.github.io/designed/?path=/story/avatar--sizes), [AvatarGroup](https://ktjn.github.io/designed/?path=/story/avatargroup--default), [Badge](https://ktjn.github.io/designed/?path=/story/badge--all-variants), [Banner](https://ktjn.github.io/designed/?path=/story/banner--default), [Breadcrumb](https://ktjn.github.io/designed/?path=/story/breadcrumb--default), [Card](https://ktjn.github.io/designed/?path=/story/card--default), [ColorSwatch](https://ktjn.github.io/designed/?path=/story/colorswatch--default), [DescriptionList](https://ktjn.github.io/designed/?path=/story/descriptionlist--default), [EmptyState](https://ktjn.github.io/designed/?path=/story/emptystate--default), [ErrorBoundary](https://ktjn.github.io/designed/?path=/story/errorboundary--default), [Kbd](https://ktjn.github.io/designed/?path=/story/kbd--default), [List](https://ktjn.github.io/designed/?path=/story/list--default), [LiveRegion](https://ktjn.github.io/designed/?path=/story/liveregion--search-update), [Meter](https://ktjn.github.io/designed/?path=/story/meter--default), [PageHeader](https://ktjn.github.io/designed/?path=/story/pageheader--default), [Pagination](https://ktjn.github.io/designed/?path=/story/pagination--default), [Progress](https://ktjn.github.io/designed/?path=/story/progress--determinate), [RelativeTime](https://ktjn.github.io/designed/?path=/story/relativetime--default), [Skeleton](https://ktjn.github.io/designed/?path=/story/skeleton--card-placeholder), [Spinner](https://ktjn.github.io/designed/?path=/story/spinner--sizes), [Stat](https://ktjn.github.io/designed/?path=/story/stat--default), [StatusIndicator](https://ktjn.github.io/designed/?path=/story/statusindicator--default), [Stepper](https://ktjn.github.io/designed/?path=/story/stepper--horizontal), [Table](https://ktjn.github.io/designed/?path=/story/table--default), [Tag](https://ktjn.github.io/designed/?path=/story/tag--variants), [TagGroup](https://ktjn.github.io/designed/?path=/story/taggroup--default), [TagOverflow](https://ktjn.github.io/designed/?path=/story/tagoverflow--default), [Timeline](https://ktjn.github.io/designed/?path=/story/timeline--default), [Toast](https://ktjn.github.io/designed/?path=/story/toast--default), [VisuallyHidden](https://ktjn.github.io/designed/?path=/story/visuallyhidden--icon-only-button)

- **Theme & Direction**: [Theme](https://ktjn.github.io/designed/?path=/story/theme--nested-scopes), [DirectionProvider](https://ktjn.github.io/designed/?path=/story/directionprovider--right-to-left-tabs)
- **Configuration**: [DesignedProvider](https://ktjn.github.io/designed/?path=/story/designedprovider--default), [CSPProvider](https://ktjn.github.io/designed/?path=/story/designedprovider--with-csp-nonce), [IconProvider](https://ktjn.github.io/designed/?path=/story/designedprovider--icon-override), [I18nProvider](https://ktjn.github.io/designed/?path=/story/designedprovider--message-override)
- **Typography**: [Heading](https://ktjn.github.io/designed/?path=/story/heading--default), [HeadingSection](https://ktjn.github.io/designed/?path=/story/heading--contextual-levels-interaction), [Text](https://ktjn.github.io/designed/?path=/story/text--default), [TruncatedText](https://ktjn.github.io/designed/?path=/story/truncatedtext--default), [CodeSnippet](https://ktjn.github.io/designed/?path=/story/codesnippet--inline)

Guides: [Overview](https://ktjn.github.io/designed/?path=/story/overview--getting-started) · [Tokens](https://ktjn.github.io/designed/?path=/story/tokens--specimen) · [Icons](https://ktjn.github.io/designed/?path=/story/icons--gallery) · [Blocks](https://ktjn.github.io/designed/?path=/story/blocks--login-form)

## Local validation before push

Run `pnpm run ci` from the repository root before every push (requires Node.js `>=26` and `pnpm`).

- Checks: locked install, Biome lint/format, package builds, TypeScript typecheck, unit tests, headless Chromium Storybook + axe tests, `publint` + `attw`, `size-limit` budgets, and packed tarball installs (`scripts/check-tarballs.ts`).
- This is not re-run in CI; GitHub Actions (`.github/workflows/build.yml`) only runs least-privilege, commit-SHA-pinned jobs for GitHub Pages Storybook deploys, Chromatic visual regression, and GitHub Packages releases via Changesets — push `pnpm run ci` passes before pushing to `main`.

## Contributing & Governance

- [Contributing Guide](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Architecture Log](docs/architecture-log.md)
- [MIT License](LICENSE)
