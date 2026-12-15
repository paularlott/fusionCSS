<a href="http://fusioncss.com/"><img src="artwork/logo.png" alt="fusionCSS" /></a>

fusionCSS V4.0.0
====

[http://fusioncss.com](http://fusioncss.com)

[fusionCSS](http://fusioncss.com) is a simple responsive HTML5 and CSS toolkit supporting nested grids created by [@paularlott](http://twitter.com/paularlott).

You can use fusionCSS to rapidly prototype and build responsive web pages and apps that work across a wide range of devices. The key features of fusionCSS are:

* Nestable fluid grid system
* Light and dark colour modes from CSS custom properties, with contrast checked in the build (4.5:1 text, 3:1 controls)
* Works on virtually anything
* Built with [LESS](http://lesscss.org/)
* Minimal, fusionCSS doesn't try to do design for you
* Native support for fusionCSS in [fusionLib](http://fusionlib.com) and [clearFusionCMS](http://clearfusioncms.com)

Getting Started with fusionCSS
====

Default Build
----

The easiest way to start using fusionCSS within your projects is to copy the pre-compiled CSS and JavaScript files into your project and reference them:

* css/fusioncss.blue.pink.css
* js/fusionCSS.js

Within the head section of your HTML document you should have:

```html
<script>
(function () {
	try {
		var t = localStorage.getItem('fusionCSS.theme');
		if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
	} catch (e) {}
})();
</script>
<link href="css/fusioncss.blue.pink.css" rel="stylesheet" type="text/css" />
<script src="https://code.jquery.com/jquery-3.6.4.min.js"></script>
<script type="text/javascript" src="js/fusionCSS.js"></script>
```

The inline script applies a saved light/dark choice before the first paint. It is optional; without it the page follows the system setting.

Custom Build
----

To build a fusionCSS, edit the .less files within the less folder and then:

```shell
npm install
npm run build
```

Colour Modes
----

Every colour comes from a CSS custom property (`--fc-bg`, `--fc-fg`, `--fc-primary`, `--fc-on-primary`, ...). The LESS variables set the light values, and the `@dark...` variables set the dark ones (derived from the light palette when a theme doesn't set them).

* Dark applies under `prefers-color-scheme: dark` unless the page says otherwise.
* `data-theme="light"` or `data-theme="dark"` on `<html>` forces a mode.
* `@fcColorModes` in `variables.less` can be `auto` (default), `manual` (dark only with `data-theme="dark"`) or `light`.

A toggle needs no script of your own:

```html
<button type="button" data-theme-toggle aria-pressed="false">Dark mode</button>
```

`fusionCSSTheme.set('light' | 'dark' | 'system')`, `.toggle()`, `.get()`, `.resolved()` and `.onChange(fn)` are available from `js/fusionCSS.js`, or from `js/fusionCSSTheme.js` alone for pages without jQuery.

Colours can be set in a LESS theme (see `less/themes/`), by overriding the `--fc-*` properties in your own CSS, or at runtime with `style.setProperty`. The Custom Colours page in the docs covers all three.

Contrast is checked numerically for every theme in both modes:

```shell
npm run check-contrast
```

See [CHANGELOG.md](CHANGELOG.md) for the changes from 3.x.
