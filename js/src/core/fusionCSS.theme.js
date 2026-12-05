/**
 * fusionCSS colour mode helper. No dependencies.
 *
 * Sets data-theme="light" or "dark" on <html>, remembers the choice in
 * localStorage, and can go back to following the system setting.
 *
 *   fusionCSSTheme.get()          'light', 'dark' or 'system' (the saved choice)
 *   fusionCSSTheme.resolved()     'light' or 'dark' (what is showing now)
 *   fusionCSSTheme.set(mode)      'light', 'dark' or 'system'
 *   fusionCSSTheme.toggle()       switch between light and dark
 *   fusionCSSTheme.onChange(fn)   fn(resolved, choice) after any change
 *
 * Markup hooks, wired up automatically:
 *
 *   <button type="button" data-theme-toggle>Dark mode</button>
 *       aria-pressed="true" while dark is showing.
 *   <button type="button" data-theme-set="dark">Dark</button>
 *       aria-pressed="true" while that choice is active ("light",
 *       "dark" or "system").
 *   <select data-theme-select> with options light / dark / system.
 *
 * A "fusioncss:themechange" event is dispatched on document after a change.
 *
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT ANY EXPRESS OR IMPLIED
 * WARRANTIES, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.
 *
 * @package fusionCSS
 * @copyright Copyright (c) 2013 - 2026 fusionCSS. All rights reserved.
 * @link http://fusionCSS.com
 */

(function (win, doc) {
	if (!win || !doc || win.fusionCSSTheme) {
		return;
	}

	var KEY = 'fusionCSS.theme';
	var html = doc.documentElement;
	var media = win.matchMedia ? win.matchMedia('(prefers-color-scheme: dark)') : null;
	var listeners = [];

	function read() {
		try {
			var v = win.localStorage.getItem(api.storageKey);
			return v === 'light' || v === 'dark' ? v : 'system';
		} catch (e) {
			return 'system';
		}
	}

	function write(mode) {
		try {
			if (mode === 'system') {
				win.localStorage.removeItem(api.storageKey);
			} else {
				win.localStorage.setItem(api.storageKey, mode);
			}
		} catch (e) {
			// Storage blocked (private mode, cookies off): the choice lasts for this page only.
		}
	}

	function apply(mode) {
		if (mode === 'light' || mode === 'dark') {
			html.setAttribute('data-theme', mode);
		} else {
			html.removeAttribute('data-theme');
		}
	}

	// What is showing. The stylesheet reports its mode in --fc-mode, which
	// also covers builds where dark mode is manual only.
	function resolved() {
		var attr = html.getAttribute('data-theme');
		if (attr === 'light' || attr === 'dark') {
			return attr;
		}
		var css = win.getComputedStyle ? win.getComputedStyle(html).getPropertyValue('--fc-mode').trim() : '';
		if (css === 'light' || css === 'dark') {
			return css;
		}
		return media && media.matches ? 'dark' : 'light';
	}

	function current() {
		var attr = html.getAttribute('data-theme');
		return attr === 'light' || attr === 'dark' ? attr : 'system';
	}

	function sync() {
		var mode = resolved();
		var choice = current();
		var i, el;

		var toggles = doc.querySelectorAll('[data-theme-toggle]');
		for (i = 0; i < toggles.length; i++) {
			toggles[i].setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
		}

		var setters = doc.querySelectorAll('[data-theme-set]');
		for (i = 0; i < setters.length; i++) {
			el = setters[i];
			el.setAttribute('aria-pressed', el.getAttribute('data-theme-set') === choice ? 'true' : 'false');
		}

		var selects = doc.querySelectorAll('select[data-theme-select]');
		for (i = 0; i < selects.length; i++) {
			selects[i].value = choice;
		}
	}

	function changed() {
		sync();
		var mode = resolved();
		var choice = current();
		for (var i = 0; i < listeners.length; i++) {
			try {
				listeners[i](mode, choice);
			} catch (e) {
				if (win.console) {
					win.console.error(e);
				}
			}
		}
		var ev;
		try {
			ev = new win.CustomEvent('fusioncss:themechange', { detail: { mode: mode, choice: choice } });
		} catch (e) {
			ev = doc.createEvent('CustomEvent');
			ev.initCustomEvent('fusioncss:themechange', false, false, { mode: mode, choice: choice });
		}
		doc.dispatchEvent(ev);
	}

	var api = {
		storageKey: KEY,

		get: function () {
			return current();
		},

		resolved: resolved,

		set: function (mode) {
			if (mode !== 'light' && mode !== 'dark') {
				mode = 'system';
			}
			apply(mode);
			write(mode);
			changed();
			return mode;
		},

		toggle: function () {
			return api.set(resolved() === 'dark' ? 'light' : 'dark');
		},

		onChange: function (fn) {
			if (typeof fn === 'function') {
				listeners.push(fn);
			}
			return api;
		}
	};

	win.fusionCSSTheme = api;

	// Apply the saved choice now, in case the head snippet was left out.
	apply(read());

	doc.addEventListener('click', function (e) {
		var t = e.target;
		var el = t && t.closest ? t.closest('[data-theme-toggle], [data-theme-set]') : null;
		if (!el) {
			return;
		}
		e.preventDefault();
		if (el.hasAttribute('data-theme-toggle')) {
			api.toggle();
		} else {
			api.set(el.getAttribute('data-theme-set'));
		}
	});

	doc.addEventListener('change', function (e) {
		var t = e.target;
		if (t && t.matches && t.matches('select[data-theme-select]')) {
			api.set(t.value);
		}
	});

	// Following the system: keep pressed states right when it changes.
	if (media) {
		var onMedia = function () {
			if (current() === 'system') {
				changed();
			}
		};
		if (media.addEventListener) {
			media.addEventListener('change', onMedia);
		} else if (media.addListener) {
			media.addListener(onMedia);
		}
	}

	// Another tab changed the choice.
	win.addEventListener('storage', function (e) {
		if (e.key === api.storageKey) {
			apply(read());
			changed();
		}
	});

	if (doc.readyState === 'loading') {
		doc.addEventListener('DOMContentLoaded', sync);
	} else {
		sync();
	}
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
