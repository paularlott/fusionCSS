# Changelog

## 4.0.0

fusionCSS 4 is about colour and accessibility. The grid and class names are unchanged.

### Added

- `fusionCSSSortable` (`js/fusionCSSSortable.js`, no dependencies) for reordering lists, grids and trees by mouse, pen, touch or keyboard. A handle button picks an item up (Space or Enter, then the arrow keys, Home and End, Escape to cancel); `data-sort-move` buttons move an item without dragging; every move is announced to screen readers. `data-sortable` and `data-sortable-tree` set it up without script. See the new Sortable docs page.
- `.sort-list`, `.sort-grid`, `.sort-tree`, `.sort-handle` and `.sort-move` styles, using the colour tokens.
- Rounder form controls and buttons: `@radius-control` (default `.5rem`) for text inputs, selects and buttons, and `@control-pad-x` (default `.75rem`) for the side padding inside inputs and selects. `@radius`, used by panels, fieldsets, pagination and breadcrumbs, is now 6px.
- Light and dark colour modes. Every colour the components use is a CSS custom property (`--fc-*`); see the Colour Modes page in the docs for the full list.
- Dark mode follows `prefers-color-scheme`. `data-theme="light"` or `data-theme="dark"` on `<html>` forces a mode, and the attribute also works on an element to theme one section. `color-scheme` is set to match.
- Colours can be changed without a build by overriding the `--fc-*` properties in CSS or from JavaScript. New Custom Colours docs page.
- `@fcColorModes` (`auto`, `manual`, `light`) to limit which modes a build supports.
- `@dark...` variables for every colour, so a theme can set its dark palette. Unset values are derived from the light palette.
- `@fcEnforceContrast` (on by default): the build nudges any token below 4.5:1 for text or 3:1 for control borders, focus rings and icons until it reaches that.
- `scripts/check-contrast.mjs` (`npm run check-contrast`) measures every token pair for every theme in both modes.
- `fusionCSSTheme` helper in `js/fusionCSS.js`, and alone in `js/fusionCSSTheme.js` (no jQuery): `get()`, `resolved()`, `set()`, `toggle()`, `onChange()`, plus `data-theme-toggle`, `data-theme-set` and `data-theme-select` markup hooks with `aria-pressed` kept in sync.
- Visible keyboard focus: a 2px `:focus-visible` ring in `--fc-focus`, switching to the text colour on coloured fills (app bar, navigation, alerts, toasts).
- `*Ink` variables (`@colorPrimaryInk`, `@colorAccentInk`, `@btnColorDangerInk`, ...) for a hue used as text or an icon on the page, separate from the fill.

### Removed

- `$.fn.makeDragContainer` and `js/fusionCSSDragOrder.js`. It couldn't be used from the keyboard and had no alternative to dragging. Use `fusionCSSSortable` instead; the Sortable docs page explains how to move across.
- The float grid (`less/elements/grid.less`) and its `@withFloatGrid` and `@flexRowName` options. The prebuilt CSS already used the flex grid, so it doesn't change. A custom build that turned the float grid on should use the flex grid, with the order classes in place of push and pull. The old file is kept, unbuilt, in `legacy/float-grid.less`.

### Accessibility

Keyboard, screen reader and layout fixes across the components and docs. Existing markup keeps working; the docs show the recommended markup.

- **Tabs:** the tab list is one stop for the Tab key, and the arrow keys, Home and End move between tabs. Tabs are linked to their panels (`aria-controls`, `aria-labelledby`) and say which is selected; panels no longer get `aria-expanded`, and a `role="tabpanel"` on the `.tabwidget` itself is removed. Tabs that don't fit (`data-tabs-hide-wrap`) go in a "More tabs" button after the list instead of a menu inside it (`data-tabs-more-label` names it), which marks the selected tab. `tabWidget()` now works on every element it is called on.
- **Slide-in menu:** the opener is a button (a `div` is made to act as one) with `aria-expanded`. Opening moves focus into the menu (to the current page's link) and makes the page behind it inert, apart from live regions and the opener, which stays reachable so a touch screen reader user (who has no Escape key) can close the menu with it; Escape closes it and focus returns to the opener. The closed menu is inert, unless the page's own CSS shows it (a sidebar on wide screens). The menu is navigation, not `role="menu"`.
- **Toast:** errors and warnings are announced straight away, other messages politely, from live regions that exist before the first toast. A toast that closes itself stays at least 5 seconds, longer for long messages (`$.toastDelay` sets the minimum), and waits while the pointer is over it or focus is in it. Escape closes it. The action is a `<button class="toastAction">`, its label is escaped, and focus returns to where it was. A hidden toast can't be reached by Tab. A toast with an action never closes itself, and the action is read out with the message (`$.toastActionText` goes before its label). Escape closes a toast from anywhere, and while one shows the page keeps the bottom of the window clear of it (`scroll-padding-bottom`) so it doesn't cover what has focus. A new toast arriving while focus is in the old one puts focus back where it came from.
- **Tag input:** the page's `<label for>` labels the text box. Each tag has a remove button (`.tagDelete` in a custom `tagHTML` is made into one). Adding, removing and duplicates are announced, and a duplicate is marked with `aria-invalid` and a wavy underline, not only colour. Leaving the box with text in it adds the tag without pulling focus back.
- **Floating action menu:** the trigger is a button with `aria-expanded`, items without an `href` act as buttons, and Escape closes the menu. Choosing an action that closes the menu returns focus to the trigger. `.leave-open` works however deep the click lands (an icon or an SVG `<path>`). Floating buttons centre their icon with flex, so an inline SVG no longer sits low.
- **Scroll to top:** works as a button from the keyboard, moves focus to the top of the page, and doesn't animate when reduced motion is asked for.
- **Responsive tables:** only a table that scrolls sideways becomes a focusable region, so it can be scrolled from the keyboard. It is named after its caption or the table's `aria-label`, else "Scrollable table" (numbered when there are several). A table that fits stays a plain table.
- **Tabs with links inside:** the link stops being a link (its `href` moves to `data-tab-href`), so there isn't a control inside a control, and a `<ul>` holding the panels is no longer read as a list.
- **Tab panels:** use `<div class="tabpanels">` with `<div role="tabpanel">` panels (the docs now do). The panel styles apply to any child of `.tabpanels`, not only `<li>`.
- **Navigation:** the current item (`.active`, or `aria-current="page"`) has a bar as well as a colour, in `.hnav`, `.vnav` and the slide-in menu.
- **Breadcrumbs:** the separators aren't read out. Put the list in `<nav aria-label="Breadcrumb">` and mark the current page with `aria-current="page"`, which is what now makes it bold (it was the last item). The spacing either side of each separator is even.
- **Pagination:** put it in `<nav aria-label="Pagination">`, mark the current page with `aria-current="page"` and give symbol-only links (`>`, `»`) an `aria-label`.
- **Chips:** the close button is at least 24px square.
- **Upload button:** shows a focus ring (the file input inside is invisible), and the chosen file name is inserted as text, not HTML.
- **Floating action menu:** is as wide as its items and wraps instead of running off narrow screens.
- **App bar:** a fixed `.appbar` sets `scroll-padding-top` (`@appbarScrollPadding`, default 4.5rem) so it doesn't cover what is scrolled to or focused.
- **Forced colours (Windows High Contrast):** buttons get a border, the current page in navigation and the slide-in menu is underlined, the selected tab keeps its bar while the others' disappear, and Sortable's drop line stays visible.
- **Docs samples:** chips use a `<button class="chipClose">` to remove them and `alt=""` on decorative images, navigation samples mark the current page with `aria-current="page"`, and the tag input sample includes its label.
- `fusionCSSA11y` in `js/fusionCSS.js` (`asButton()`, `announce()`, `id()`, `focusTop()`, `reducedMotion()`): the helpers the components use, for your own scripts too. `fusionCSSTagInput.js` includes it.

### Fixed

- Toast timers were kept on the wrong object, so an earlier toast's timeout could hide a later toast early, and the action didn't stop the timeout.
- Floating labels replaced `$.fn.focus`, so `$(el).focus(handler)` moved focus to the element instead of binding the handler.
- `setTags()` on a tag input passed the wrong arguments and failed.
- A duplicate tag was never marked as invalid.
- `.sr-only` had `margin: -1` with no unit.
- The slide-in menu left a copy of the menu inside its overlay when built from `.slideInMenuRootOnly`.
- The Stick On Scroll docs page loaded its script from an old path.
- Docs: pages had no `<title>`, blocked pinch zoom, and some images had no `alt`; code colours and colour swatch labels had low contrast, and wide code examples couldn't be scrolled from the keyboard (now focusable).

### Changed (may affect existing sites)

- **Dark mode is on by default.** A site upgraded from 3.x goes dark for visitors whose system is set to dark. If the site's own CSS isn't ready for that, set `@fcColorModes: manual` (or `light`) in the build, or add `data-theme="light"` to `<html>`.
- `body` now gets `color` and `background-color` from `--fc-fg` and `--fc-bg`, links get `--fc-link` (at zero specificity, via `:where()`), and `accent-color` follows the primary colour.
- Default palettes were changed for contrast (4.5:1 text, 3:1 controls):
  - blue/pink: primary blue-500 to blue-700 (ink blue-800), accent pink-A200 to pink-600 (ink pink-800).
  - blue-grey/red: primary blue-grey-500 to blue-grey-600 (ink blue-grey-700), accent red-A200 to red-A700 (ink red-800).
  - Alerts: success light-green-600 to green-800, error red-600 to red-700, warning keeps amber-700 but its text is now dark.
  - Danger button red-500 to red-700, secondary grey-500 to grey-700, chip close icon grey-500 to grey-700 with white text.
  - Muted text (labels, descriptions, table headers, cite) is `rgba(0,0,0,.6)` instead of `.54`, and input borders use a new `@colorBorderControl` (`rgba(0,0,0,.5)`) instead of the 12% divider.
- Hover on filled buttons and navigation now moves the fill away from its text colour (darker under white text) instead of always lightening, so hover keeps its contrast.
- Outline buttons use the fill's own text colour on hover instead of always white.
- `$.toastShow(..., withTimeout)`: `true` no longer makes a toast with an action close itself, since a keyboard user may not reach the action in time. `false` still keeps a toast without an action until it is closed.
- `outline: none` was removed from buttons, tabs and selects. Inputs show a focus outline as well as the border colour change.
- Flat and outline buttons, `.primary` and `.accent` text, focused labels and the select arrow use the ink colour.
- `hr` uses the divider colour (12%) instead of 26%.
- Toast is light in dark mode (inverse of the page).
- `.primary-light` / `.primary-dark` (and their `-bg` forms) mean subtle and strong in dark mode: `--fc-primary-light` becomes a deep tint and `--fc-primary-dark` a pale one.

### Breaking for custom builds

- Builds that compile `less/fusionCSS.less` or the concatenated `css/fusionCSS.less` with their own copy of `variables.less` need the new variables. Start from the 4.0 `variables.less` and copy your palette across.
- The LESS needs less.js 3.5 or later (maps and mixin lookups are used to build the tokens).
- Component colours are no longer baked in at compile time. CSS that overrode a component colour still works, but changing a LESS colour variable and expecting it to apply in dark mode as well now means setting the matching `@dark...` variable too.
