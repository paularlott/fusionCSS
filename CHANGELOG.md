# Changelog

## 4.0.0

fusionCSS 4 is about colour. The grid, class names and component markup are unchanged.

### Added

- Rounder form controls and buttons: `@radius-control` (default `.5rem`) for text inputs, selects and buttons, and `@control-pad-x` (default `.75rem`) for the side padding inside inputs and selects. `@radius`, used by panels, fieldsets, pagination and breadcrumbs, is now 6px.

- Light and dark colour modes. Every colour the components use is a CSS custom property (`--fc-*`); see the Colour Modes page in the docs for the full list.
- Dark mode follows `prefers-color-scheme`. `data-theme="light"` or `data-theme="dark"` on `<html>` forces a mode, and the attribute also works on an element to theme one section. `color-scheme` is set to match.
- Colours can be changed without a build by overriding the `--fc-*` properties in CSS or from JavaScript. New Custom Colours docs page.
- `@fcColorModes` (`auto`, `manual`, `light`) to limit which modes a build supports.
- `@dark...` variables for every colour, so a theme can set its dark palette. Unset values are derived from the light palette.
- `@fcEnforceContrast` (on by default): the build nudges any token below WCAG 2.2 AA (4.5:1 text, 3:1 control borders, focus rings and icons) until it passes.
- `scripts/check-contrast.mjs` (`npm run check-contrast`) measures every token pair for every theme in both modes.
- `fusionCSSTheme` helper in `js/fusionCSS.js`, and alone in `js/fusionCSSTheme.js` (no jQuery): `get()`, `resolved()`, `set()`, `toggle()`, `onChange()`, plus `data-theme-toggle`, `data-theme-set` and `data-theme-select` markup hooks with `aria-pressed` kept in sync.
- Visible keyboard focus: a 2px `:focus-visible` ring in `--fc-focus`, switching to the text colour on coloured fills (app bar, navigation, alerts, toasts).
- `*Ink` variables (`@colorPrimaryInk`, `@colorAccentInk`, `@btnColorDangerInk`, ...) for a hue used as text or an icon on the page, separate from the fill.

### Changed (may affect existing sites)

- **Dark mode is on by default.** A site upgraded from 3.x goes dark for visitors whose system is set to dark. If the site's own CSS isn't ready for that, set `@fcColorModes: manual` (or `light`) in the build, or add `data-theme="light"` to `<html>`.
- `body` now gets `color` and `background-color` from `--fc-fg` and `--fc-bg`, links get `--fc-link` (at zero specificity, via `:where()`), and `accent-color` follows the primary colour.
- Default palettes were changed to meet WCAG 2.2 AA:
  - blue/pink: primary blue-500 to blue-700 (ink blue-800), accent pink-A200 to pink-600 (ink pink-800).
  - blue-grey/red: primary blue-grey-500 to blue-grey-600 (ink blue-grey-700), accent red-A200 to red-A700 (ink red-800).
  - Alerts: success light-green-600 to green-800, error red-600 to red-700, warning keeps amber-700 but its text is now dark.
  - Danger button red-500 to red-700, secondary grey-500 to grey-700, chip close icon grey-500 to grey-700 with white text.
  - Muted text (labels, descriptions, table headers, cite) is `rgba(0,0,0,.6)` instead of `.54`, and input borders use a new `@colorBorderControl` (`rgba(0,0,0,.5)`) instead of the 12% divider.
- Hover on filled buttons and navigation now moves the fill away from its text colour (darker under white text) instead of always lightening, so hover keeps its contrast.
- Outline buttons use the fill's own text colour on hover instead of always white.
- `outline: none` was removed from buttons, tabs and selects. Inputs show a focus outline as well as the border colour change.
- Flat and outline buttons, `.primary` and `.accent` text, focused labels and the select arrow use the ink colour.
- `hr` uses the divider colour (12%) instead of 26%.
- Toast is light in dark mode (inverse of the page).
- `.primary-light` / `.primary-dark` (and their `-bg` forms) mean subtle and strong in dark mode: `--fc-primary-light` becomes a deep tint and `--fc-primary-dark` a pale one.

### Breaking for custom builds

- Builds that compile `less/fusionCSS.less` or the concatenated `css/fusionCSS.less` with their own copy of `variables.less` need the new variables. Start from the 4.0 `variables.less` and copy your palette across.
- The LESS needs less.js 3.5 or later (maps and mixin lookups are used to build the tokens).
- Component colours are no longer baked in at compile time. CSS that overrode a component colour still works, but changing a LESS colour variable and expecting it to apply in dark mode as well now means setting the matching `@dark...` variable too.
