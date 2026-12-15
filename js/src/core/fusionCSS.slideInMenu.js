/**
 * fusionCSS JavaScript to implement slide in menus, works with jQuery or fusionLib.
 *
 * #viewSlideInMenu (or any .slideInMenuOpener) opens the menu; use a
 * <button>. Opening moves focus into the menu and makes the page behind it
 * inert, apart from the opener; Escape, the opener, the overlay or
 * #closeSlideInMenu closes it and puts focus back on the opener.
 *
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT ANY EXPRESS OR IMPLIED
 * WARRANTIES, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.
 *
 * @package fusionCSS
 * @copyright Copyright (c) 2013 - 2026 fusionCSS. All rights reserved.
 * @link http://fusionCSS.com
 */

jQuery(function () {

	/**
	 * Build the slide in menu if required
	 */
	if ($('#viewSlideInMenu').length) {
		var A = window.fusionCSSA11y,
			opener = null,
			inerted = [];

		// Add markup to body
		$('body').append('<div id="slideInMenuOverlay"></div>');

		// Build the slidein menu if not already defined
		if (!$('#slideInMenu').length) {
			$('body').append('<nav id="slideInMenu" aria-label="Menu"></nav>');

			// Copy menu HTML to slide in
			$('.slideInMenu').each(function (idx) {
				var o = '', e = '';

				if (this.nodeName.toLowerCase() == 'ul') {
					o = '<ul>';
					e = '</ul>';
				}

				if ($(this).hasClass('slideInMenuRootOnly')) {
					$('#slideInMenuOverlay')
						.html(o + $(this).html() + e)
						.find('li ul').remove();
					$('#slideInMenu').append($('#slideInMenuOverlay').html());
				}
				else
					$('#slideInMenu').append(o + $(this).html() + e);
			});
			$('#slideInMenuOverlay').empty();
		}

		var menu = $('#slideInMenu'),
			menuEl = menu[0];

		// A list of links is navigation, not an ARIA menu (which needs arrow keys)
		if (menu.attr('role') === 'menu') {
			menu.removeAttr('role');
		}
		if (!menu.is('nav') && !menu.attr('role')) {
			menu.attr('role', 'navigation');
		}
		if (!menu.attr('aria-label') && !menu.attr('aria-labelledby')) {
			menu.attr('aria-label', 'Menu');
		}
		menu.removeAttr('aria-hidden').addClass('slideInMenuLoaded');

		var openers = $('#viewSlideInMenu, .slideInMenuOpener');
		openers.each(function () {
			if (A) {
				A.asButton(this);
			}
		}).attr({ 'aria-controls': 'slideInMenu', 'aria-expanded': 'false' });
		$('#closeSlideInMenu').each(function () {
			if (A) {
				A.asButton(this);
			}
		});

		function isOpen() {
			return menu.hasClass('slideInMenuShow');
		}

		// Closed and out of sight, the menu can't be reached by Tab or a
		// screen reader. A page whose own CSS shows it anyway (a sidebar on
		// wide screens) keeps it reachable.
		function syncHidden() {
			if (isOpen()) {
				menuEl.inert = false;
				return;
			}
			var cs = window.getComputedStyle(menuEl);
			menuEl.inert = cs.display === 'none' || cs.visibility === 'hidden' ||
				parseFloat(cs.opacity) === 0 || menuEl.offsetWidth === 0;
		}

		// Everything else on the page is out of reach while the menu is open.
		// Live regions with nothing to Tab to (toasts, status text) stay live so
		// they're still read out, so a wrapper holding one is split: its other
		// parts go inert.
		var focusable = 'a[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable]';

		function keepLive(el) {
			return el.getAttribute('aria-live') != null && !el.querySelector(focusable);
		}

		function holdsLive(el) {
			return [].some.call(el.querySelectorAll('[aria-live]'), keepLive);
		}

		// The opener stays reachable too: it is a toggle (aria-expanded="true"),
		// and the only way out for a touch screen reader user, who has no Escape
		// key and can't find the empty overlay.
		function collectInert(parent, out) {
			$(parent).children().each(function () {
				if (this === menuEl || this === opener || this.id === 'slideInMenuOverlay' || this.nodeName === 'SCRIPT' ||
					this.inert || keepLive(this)) {
					return;
				}
				if ($.contains(this, menuEl) || (opener && $.contains(this, opener)) || holdsLive(this)) {
					collectInert(this, out);
				}
				else {
					out.push(this);
				}
			});
			return out;
		}

		function setInert(on) {
			if (on) {
				inerted = collectInert(document.body, []);
				inerted.forEach(function (el) {
					el.inert = true;
				});
			}
			else {
				inerted.forEach(function (el) {
					el.inert = false;
				});
				inerted = [];
			}
		}

		function closeMenu() {
			if (!isOpen()) {
				return;
			}
			var hadFocus = $.contains(menuEl, document.activeElement) || document.activeElement === document.body;
			menu.removeClass('slideInMenuShow');
			$('#slideInMenuOverlay').removeClass('slideInMenuShow');
			$('body').removeClass('disableScroll').removeClass('slideInMenuOpen');
			openers.attr('aria-expanded', 'false');
			setInert(false);
			syncHidden();
			if (hadFocus && opener && document.contains(opener)) {
				opener.focus();
			}
		}

		function openMenu(from) {
			opener = from;
			$('#slideInMenuOverlay').addClass('slideInMenuShow');
			menu.addClass('slideInMenuShow');
			$('body').addClass('disableScroll').addClass('slideInMenuOpen');
			openers.attr('aria-expanded', 'true');
			menuEl.inert = false;
			setInert(true);
			// The active page's link, else the first one
			var target = menu.find('.active a, a[aria-current="page"]').first();
			if (!target.length) {
				target = menu.find('a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])').first();
			}
			(target.length ? target : menu.attr('tabindex', '-1'))[0].focus();
		}

		menu.on('transitionend', syncHidden);
		$(window).on('resize', syncHidden);
		syncHidden();

		// Capture menu hide, click off menu
		$('body').on('click', function(e) {
			var el = $(e.target);

			if(el.closest('#closeSlideInMenu').length || (!el.closest('#slideInMenu').length && !el.closest('#viewSlideInMenu').length && !el.closest('.slideInMenuOpener').length)) {
				closeMenu();
			}
		});

		$(document).on('keydown', function (e) {
			if ((e.key === 'Escape' || e.key === 'Esc') && isOpen()) {
				e.preventDefault();
				closeMenu();
			}
		});

		// Capture menu expose
		openers.on('click', function (e) {
			if (isOpen()) {
				closeMenu();
			}
			else {
				openMenu(this);
			}
		});
	}
});
