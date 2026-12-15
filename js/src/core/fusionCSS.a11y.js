/**
 * fusionCSS accessibility helpers, shared by the components. No dependencies.
 *
 *   fusionCSSA11y.asButton(el)          make a div, span or link act as a
 *                                       button: role, focus, Enter and Space
 *   fusionCSSA11y.announce(text, urgent) tell screen readers something
 *   fusionCSSA11y.id(el, prefix)         el's id, given one if it has none
 *   fusionCSSA11y.focusTop()             move focus to the top of the page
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
	if (!win || !doc || win.fusionCSSA11y) {
		return;
	}

	var uid = 0;
	var regions = {};
	var timers = {};

	function id(el, prefix) {
		if (!el.id) {
			el.id = (prefix || 'fc') + '-' + (++uid);
		}
		return el.id;
	}

	function asButton(el) {
		if (!el || el.tagName === 'BUTTON' || el.tagName === 'INPUT' || el.hasAttribute('data-fc-button')) {
			return el;
		}
		el.setAttribute('data-fc-button', '');
		if (!el.hasAttribute('role')) {
			el.setAttribute('role', 'button');
		}
		if (!el.hasAttribute('tabindex') && !(el.tagName === 'A' && el.hasAttribute('href'))) {
			el.setAttribute('tabindex', '0');
		}
		el.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
				e.preventDefault();
				el.click();
			}
		});
		return el;
	}

	function region(urgent) {
		var key = urgent ? 'assertive' : 'polite';
		if (!regions[key] && doc.body) {
			var r = doc.createElement('div');
			r.className = 'sr-only';
			r.setAttribute('aria-live', key);
			r.setAttribute('aria-atomic', 'true');
			doc.body.appendChild(r);
			regions[key] = r;
		}
		return regions[key];
	}

	function announce(text, urgent) {
		var r = region(urgent), key = urgent ? 'assertive' : 'polite';
		if (!r) {
			return;
		}
		r.textContent = '';
		clearTimeout(timers[key]);
		// Cleared first, so the same words twice are still read
		timers[key] = setTimeout(function () {
			r.textContent = text;
		}, 50);
	}

	function focusTop() {
		var target = doc.querySelector('main, [role="main"], h1') || doc.body;
		if (target !== doc.body && !target.hasAttribute('tabindex')) {
			target.setAttribute('tabindex', '-1');
			target.addEventListener('blur', function () {
				target.removeAttribute('tabindex');
			}, { once: true });
		}
		if (target.focus) {
			target.focus({ preventScroll: true });
		}
	}

	// Live regions exist before the first message, so it is read
	function ready() {
		region(false);
		region(true);
	}

	if (doc.readyState === 'loading') {
		doc.addEventListener('DOMContentLoaded', ready);
	}
	else {
		ready();
	}

	win.fusionCSSA11y = {
		id: id,
		asButton: asButton,
		announce: announce,
		focusTop: focusTop,
		reducedMotion: function () {
			return !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
		}
	};
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
