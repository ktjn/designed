---
"@ktjn/designed-tokens": minor
---

Replace the color palette with cool slate neutrals, an indigo Default accent, a plum Editorial accent, and sky, green, amber, and red status ramps. The dark scheme now uses a near-black slate canvas with lifted panels, an indigo-tinted selected surface, and its own action colors: light primary and danger fills with dark labels, so the same tokens stay readable as link text, error text, and indicators. Action labels, links, and error text reach 7:1 in every brand, scheme, and contrast combination.

Breaking changes for JSON and TypeScript consumers and custom brands:

- Primitive ramps `color.blue` and `color.violet` are removed. Use `color.indigo`, `color.plum`, or `color.sky`. The `color.neutral` and status ramps have new values and steps.
- In the dark scheme, `--ds-color-action-primary-foreground` and `--ds-color-action-danger-foreground` are dark. Custom brands that override primary fills must also set `--ds-color-action-primary-foreground`.
