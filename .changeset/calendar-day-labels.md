---
"@ktjn/designed-react": patch
---

Name `Calendar` and `DatePicker` day buttons with the localized full date (for example "Tuesday, September 1, 2026") instead of the ISO date, so the visible day number is part of the accessible name (WCAG 2.5.3). The ISO date is available as `data-date` on each day button.
