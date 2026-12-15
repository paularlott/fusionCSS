/**
 * fusionCSS JavaScript to implement Floating Action Menus, works with jQuery or fusionLib.
 *
 * The first link or button in .fam opens its menu; use a <button> with an
 * aria-label. It says whether the menu is open (aria-expanded), and Escape
 * closes the menu and returns focus to it.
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

	var A = window.fusionCSSA11y;

	function closeAll(except) {
		$('.fam').each(function () {
			var fam = $(this),
				menu = fam.find('ul').first();

			if (this !== except && !menu.hasClass('alwaysOpen')) {
				menu.removeClass('exposed');
				fam.find('[data-fam-menu]').attr('aria-expanded', 'false');
			}
		});
	}

	/**
	 * Floating action menu
	 */
	var hasFAMs = false;
	$('.fam').each(function () {
		var fam = $(this),
			menu = fam.find('ul').first(),
			trigger = fam.find('a, button').first();

		// Hidden menus are hidden by CSS (visibility), which screen readers follow
		menu.removeAttr('aria-hidden');

		// Menu items without an href are buttons
		menu.find('a').each(function () {
			if (!this.hasAttribute('href') && A) {
				A.asButton(this);
			}
		});

		// Attach click handler to menu button
		if (!menu.hasClass('alwaysOpen') && trigger.length) {
			if (A) {
				A.asButton(trigger[0]);
				trigger.attr('aria-controls', A.id(menu[0], 'famMenu'));
			}
			trigger.attr({ 'aria-expanded': menu.hasClass('exposed') ? 'true' : 'false', 'data-fam-menu': 1 });

			trigger.on('click', function (e) {
				if (menu.hasClass('exposed')) {
					menu.removeClass('exposed');
					trigger.attr('aria-expanded', 'false');
				}
				else {
					// Close any open
					closeAll(fam[0]);
					menu.addClass('exposed');
					trigger.attr('aria-expanded', 'true');
				}
				e.preventDefault();
			});

			fam.on('keydown', function (e) {
				if ((e.key === 'Escape' || e.key === 'Esc') && menu.hasClass('exposed')) {
					e.preventDefault();
					menu.removeClass('exposed');
					trigger.attr('aria-expanded', 'false').focus();
				}
			});
		}

		hasFAMs = true;
	});

	// Close FAMs on click off menu
	if (hasFAMs) {
		$(document).on('click', function (e) {
			var el = $(e.target),
				menu = el.closest('.fam ul');

			// .leave-open on the item or anything around the click (an icon, an SVG <path>)
			if (e.target.nodeName !== 'HTML' && (el.closest('[data-fam-menu]').length || el.closest('.leave-open').length)) {
				return;
			}

			closeAll(null);

			// An action that closed its menu was holding focus: once the action has
			// run, hand focus back to the menu button rather than losing it to the page
			if (menu.length && !menu.hasClass('exposed') && !menu.hasClass('alwaysOpen')) {
				setTimeout(function () {
					var active = document.activeElement;
					if (!active || active === document.body || $.contains(menu[0], active)) {
						menu.closest('.fam').find('[data-fam-menu]').first().focus();
					}
				}, 0);
			}
		});
	}

});
