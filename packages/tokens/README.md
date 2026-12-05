# @ktjn/designed-tokens

Framework-independent DTCG design tokens compiled to CSS custom properties, JSON, and TypeScript types.

## Install

```sh
pnpm add @ktjn/designed-tokens
```

## Usage

Import the combined theme bundle once at your app entry point:

```ts
import "@ktjn/designed-tokens/css/all.css";
```

Or import individual dimension sheets:

- `@ktjn/designed-tokens/css/base.css`
- `@ktjn/designed-tokens/css/densities/compact.css`
- `@ktjn/designed-tokens/css/schemes/dark.css`
- `@ktjn/designed-tokens/css/contrasts/more.css`
- `@ktjn/designed-tokens/css/brands/default.css`
- `@ktjn/designed-tokens/css/brands/editorial.css`

All rules use ordered cascade sub-layers: `@layer ds.tokens.base, ds.tokens.density, ds.tokens.scheme, ds.tokens.contrast, ds.tokens.brand, ds.components;`.

With individual sheets, include `schemes/dark.css` to resolve light and dark colors for a scope. Browsers that support `light-dark()` resolve scheme-dependent tokens at the element that paints them. Read the computed CSS color on that element when you need the resolved value. An explicit `data-color-scheme` sets the native scheme for that scope and takes precedence over ordinary `color-scheme` declarations on the same element. The bundle includes legacy theme rules for browsers without `light-dark()`.

## Data Visualization

`--ds-color-data-series-1` through `--ds-color-data-series-8` are categorical colors for chart series, with separate light and dark values. `--ds-color-data-series-other` is a neutral for series folded into "Other".

- Assign slots in order by entity, not by rank, and keep an entity's slot when filters change the series count.
- Adjacent slots stay distinguishable under protanopia and deuteranopia (OKLab ΔE ≥ 10). For scatter plots and small multiples, where any two series can sit side by side, use at most the first three slots.
- Every slot reaches 3:1 against the default and subtle backgrounds in both schemes. Pair series with a legend or direct labels so identity never depends on color alone.
- Use status tokens, not series colors, when a series means good or bad.

## Custom Brands

Author custom brand themes inside `@layer ds.tokens.brand` using `[data-brand="<name>"]`:

```css
@layer ds.tokens.brand {
  [data-brand="acme"] {
    --ds-color-action-primary-default: #0f766e;
    --ds-color-action-primary-hover: #115e59;
    --ds-color-action-primary-active: #134e4a;
    --ds-color-action-primary-foreground: #ffffff;
    --ds-color-border-focus: #14b8a6;
    --ds-radius-control: 0.5rem;
  }
}
```

Set `--ds-color-action-primary-foreground` alongside the fill colors. The default dark scheme pairs a light primary fill with a dark label, so a brand that only overrides the fill inherits a label color chosen for a different background. Use `light-dark(<light>, <dark>)` values when a brand needs different colors per scheme.

Nested `[data-brand="default"]` scopes in `brands/default.css` reset brandable tokens (action colors, focus border, selected background, font families, radii, shadows, and motion) without clobbering active density or color-scheme dimensions.

In browsers with CSS `@scope` support, focus colors inherit through named brand scopes when a nested scope changes contrast. Supply a focus color for a custom brand, or add an inner `data-brand="default"` scope to use the system focus color for the effective contrast.
