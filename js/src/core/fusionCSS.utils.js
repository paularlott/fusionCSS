/**
 * fusionCSS JavaScript to implement various utilities, works with jQuery or fusionLib.
 *
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT ANY EXPRESS OR IMPLIED
 * WARRANTIES, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.
 *
 * @package fusionCSS
 * @copyright Copyright (c) 2013 - 2023 fusionCSS. All rights reserved.
 * @link http://fusionCSS.com
 */

jQuery(function () {

	/**
	 * Add scroll to top: a button that goes back to the top of the page and
	 * takes focus there, without the animation if reduced motion is asked for
	 */
	var toTop = $('#scrollToTop'),
		A = window.fusionCSSA11y;
	if (toTop.length) {
		if (A) {
			A.asButton(toTop[0]);
		}

		toTop.on('click', function () {
			var still = A && A.reducedMotion();
			try {
				window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
			}
			catch (e) {
				window.scrollTo(0, 0);
			}
			if (A) {
				A.focusTop();
			}
		});

		$(window).on('scroll', function () {
			if ($(this).scrollTop() > (toTop.attr('data-showat') != null ? toTop.attr('data-showat') : 600))
				toTop.removeClass('hide');
			else
				toTop.addClass('hide');
		}).trigger('scroll');
	}

	/**
	 * Find all upload buttons and set to copy file name to display
	 */
	$('.uploadButton input').on('change', function (e) {
		$(this).parent().find('span').text($(this).val().split(/(\\|\/)/g).pop());
	});

	/**
	 * Setup responsive tables. A table that scrolls sideways becomes a named
	 * region that can be focused, so it can be scrolled from the keyboard; one
	 * that fits stays a plain table. The region is named after the caption, or
	 * the table's own aria-label/aria-labelledby, else "Scrollable table" (and a
	 * number, when there's more than one, so each name is different).
	 */
	var scrollers = [];
	$("table.responsive").each(function (i, e) {
		$(e).wrap('<div class="responsiveTableWrapper" />');
		$(e).wrap('<div class="responsiveTableWrapperInner" />');
		scrollers.push({ inner: $(e).parent(), table: $(e) });
	});

	function updateScrollers() {
		var unnamed = [];

		scrollers.forEach(function (s) {
			var inner = s.inner,
				caption = s.table.children('caption').first();

			if (inner[0].scrollWidth <= inner[0].clientWidth + 1) {
				inner.removeAttr('tabindex role aria-label aria-labelledby');
				return;
			}

			inner.attr({ tabindex: '0', role: 'region' });
			if (caption.length && A) {
				inner.attr('aria-labelledby', A.id(caption[0], 'tableCaption')).removeAttr('aria-label');
			}
			else if (s.table.attr('aria-labelledby')) {
				inner.attr('aria-labelledby', s.table.attr('aria-labelledby')).removeAttr('aria-label');
			}
			else if (s.table.attr('aria-label')) {
				inner.attr('aria-label', s.table.attr('aria-label')).removeAttr('aria-labelledby');
			}
			else {
				inner.removeAttr('aria-labelledby');
				unnamed.push(inner);
			}
		});

		unnamed.forEach(function (inner, n) {
			inner.attr('aria-label', 'Scrollable table' + (unnamed.length > 1 ? ' ' + (n + 1) : ''));
		});
	}

	if (scrollers.length) {
		$(window).on('resize', updateScrollers);
		updateScrollers();
	}

});
