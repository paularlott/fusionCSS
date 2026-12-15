/**
 * fusionCSS JavaScript to implement tabs, works with jQuery or fusionLib.
 *
 * Follows the ARIA tabs pattern: the tab list is one stop for Tab, the arrow
 * keys (and Home, End) move between tabs and show their panel, and each tab
 * names its panel. With data-tabs-hide-wrap="1" tabs that don't fit go in a
 * "More tabs" button after the list (data-tabs-more-label changes its name).
 *
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT ANY EXPRESS OR IMPLIED
 * WARRANTIES, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.
 *
 * @package fusionCSS
 * @copyright Copyright (c) 2013 - 2026 fusionCSS. All rights reserved.
 * @link http://fusionCSS.com
 */

(function() {

	/**
	 * Ident of tab.
	 *
	 * @type {number}
	 */
	var tabIdent = 0;

	function init(widget, activeTab) {
		if (widget.attr('data-tabs-enabled') === '1') {
			return;
		}
		widget.attr('data-tabs-enabled', '1');

		var ident = tabIdent++,
			saveActive = widget.attr('data-tabs-save-active') === '1',
			list = widget.find('.tabs').first(),
			tabs = {},
			order = [],
			tabActive,
			aTab,
			menu = null,
			menuBtn = null,
			menuList = null;

		// The widget around the tabs is not itself a panel
		if (widget.attr('role') === 'tabpanel') {
			widget.removeAttr('role');
		}
		list.attr('role', 'tablist');
		if (widget.hasClass('vtabs')) {
			list.attr('aria-orientation', 'vertical');
		}

		list.find('li').each(function () {
			var el = $(this),
				link = el.find('a').first(),
				tabName,
				panel;

			if (el.attr('role') !== 'tab') {
				return;
			}

			if ((tabName = el.attr('data-tabpanel')) == null) {
				tabName = (link.attr('href') || link.attr('data-tab-href') || '').replace(/^.*#/, '');
			}
			panel = $('#' + tabName);

			if (!el.attr('id')) {
				el.attr('id', 'tab-' + tabName);
			}
			el.attr({ 'aria-controls': tabName, 'data-tab-name': tabName });
			// The tab is what takes focus and is clicked, so a link inside it
			// stops being a link: otherwise it's a control inside a control
			if (link.length && link.attr('href') != null) {
				link.attr('data-tab-href', link.attr('href')).removeAttr('href tabindex');
			}
			panel
				.attr({ role: 'tabpanel', 'aria-labelledby': el.attr('id'), tabindex: '0' })
				.removeAttr('aria-expanded');

			// A list holding the panels isn't a list to a screen reader
			if (panel.parent().is('ul, ol')) {
				panel.parent().attr('role', 'presentation');
			}

			tabs[tabName] = [el, panel];
			order.push(tabName);
		});

		if (!order.length) {
			return;
		}

		// Check for active tab
		if ((aTab = widget.attr('data-tabs-active')) != null) {
			tabActive = aTab;
		}

		// Look for the session data to see if there's a previous active tab, use if found
		if (saveActive) {
			var currentState = JSON.parse(sessionStorage.getItem('flTabsState'));
			if (currentState !== null && currentState.href === window.location.href) {
				if (currentState.active[ident]) {
					tabActive = currentState.active[ident];
				}
			}
			// Tabs state not for this page
			else {
				sessionStorage.removeItem('flTabsState');
			}
		}

		if (activeTab !== undefined && tabs[activeTab]) {
			tabActive = activeTab;
		}
		if (!tabs[tabActive]) {
			tabActive = order[0];
		}

		function shown(name) {
			return tabs[name][0].css('display') !== 'none';
		}

		// One tab is in the Tab order: the active one, or the first showing
		// if the active one is in the More menu
		function roving() {
			var target = shown(tabActive) ? tabActive : (order.filter(shown)[0] || tabActive);
			order.forEach(function (n) {
				tabs[n][0].attr('tabindex', n === target ? '0' : '-1');
			});
		}

		function select(name) {
			order.forEach(function (n) {
				var on = n === name;
				tabs[n][0].toggleClass('active', on).attr('aria-selected', on ? 'true' : 'false');
				tabs[n][1].toggleClass('tabshowpanel', on).toggleClass('tabhidepanel', !on);
			});
			tabActive = name;
			if (menuList) {
				menuList.find('button').each(function () {
					if ($(this).attr('data-tab-name') === name)
						$(this).attr('aria-current', 'true');
					else
						$(this).removeAttr('aria-current');
				});
			}
			roving();
		}

		function closeMenu() {
			if (menu) {
				menuList.prop('hidden', true);
				menuBtn.attr('aria-expanded', 'false');
			}
		}

		// A tab chosen by the visitor
		function choose(name, focus) {
			select(name);
			closeMenu();

			if (focus === 'tab') {
				tabs[name][0].focus();
			}
			else if (focus === 'panel') {
				tabs[name][1].focus();
			}

			// Trigger an event for the click.
			list.trigger('fcss:tabclick', { tabName: name });

			// Save the clicked tab
			if (saveActive) {
				var currentState = JSON.parse(sessionStorage.getItem('flTabsState'));
				if (!currentState || currentState.href !== window.location.href) {
					currentState = {
						href: window.location.href,
						active: []
					};
				}

				currentState.active[ident] = name;
				sessionStorage.setItem('flTabsState', JSON.stringify(currentState));
			}
		}

		list.on('click', 'li[role="tab"]', function (evt) {
			evt.preventDefault();
			evt.stopPropagation();
			choose($(this).attr('data-tab-name'));
			return false;
		});

		list.on('keydown', 'li[role="tab"]', function (evt) {
			var vis = order.filter(shown),
				i = vis.indexOf($(this).attr('data-tab-name')),
				rtl = list.css('direction') === 'rtl',
				next = rtl ? 'ArrowLeft' : 'ArrowRight',
				prev = rtl ? 'ArrowRight' : 'ArrowLeft',
				name = null;

			switch (evt.key) {
				case next:
				case 'ArrowDown':
					name = vis[(i + 1) % vis.length];
					break;
				case prev:
				case 'ArrowUp':
					name = vis[(i - 1 + vis.length) % vis.length];
					break;
				case 'Home':
					name = vis[0];
					break;
				case 'End':
					name = vis[vis.length - 1];
					break;
				case 'Enter':
				case ' ':
				case 'Spacebar':
					name = vis[i];
					break;
				default:
					return;
			}
			evt.preventDefault();
			if (name) {
				choose(name, 'tab');
			}
		});

		// If hiding overflows
		if (widget.attr('data-tabs-hide-wrap') === '1') {
			var menuId = 'tabsMenu' + ident;

			menu = $('<div class="tabsMenu"><button type="button" class="tabsMenuButton" aria-expanded="false"></button><ul class="tabsMenuList" hidden></ul></div>');
			menuBtn = menu.find('button').attr({
				'aria-controls': menuId,
				'aria-label': widget.attr('data-tabs-more-label') || 'More tabs'
			});
			menuList = menu.find('ul').attr('id', menuId);

			order.forEach(function (n) {
				var item = $('<li><button type="button"></button></li>');
				item.find('button')
					.attr('data-tab-name', n)
					.text($.trim(tabs[n][0].text()));
				menuList.append(item);
			});

			list.after(menu);
			widget.addClass('tabsHasMenu');

			menuBtn.on('click', function (evt) {
				evt.stopPropagation();
				if (menuList.prop('hidden')) {
					menuList.prop('hidden', false);
					menuBtn.attr('aria-expanded', 'true');
				}
				else {
					closeMenu();
				}
			});

			// A tab from the menu shows its panel, which takes focus: the tab
			// itself is hidden
			menuList.on('click', 'button', function (evt) {
				evt.stopPropagation();
				choose($(this).attr('data-tab-name'), 'panel');
			});

			menu.on('keydown', function (evt) {
				if (evt.key === 'Escape' || evt.key === 'Esc') {
					if (!menuList.prop('hidden')) {
						evt.preventDefault();
						closeMenu();
						menuBtn.focus();
					}
				}
			});

			// Capture click off tabs to close menu
			$('body').on('click', function (evt) {
				if (!$(evt.target).closest(menu).length) {
					closeMenu();
				}
			});
		}

		/**
		 * update the tab visibility
		 */
		function updateVisibility() {
			var items = menuList.children(),
				hidden = 0,
				used = 0,
				max,
				reserve;

			menu.show();
			reserve = menu.outerWidth(true);
			max = list.width();

			// Make all tabs visible, then hide the overflow
			order.forEach(function (n) {
				tabs[n][0].show();
			});
			items.hide();

			order.forEach(function (n, idx) {
				used += tabs[n][0].outerWidth(true);
				if (used + reserve > max) {
					tabs[n][0].hide();
					items.eq(idx).show();
					hidden++;
				}
			});

			// Show / hide the drop down menu
			if (!hidden) {
				menu.hide();
				closeMenu();
			}
			roving();
		}

		select(tabActive);

		if (menu) {
			$(window).on('resize', updateVisibility);
			updateVisibility();
		}

		// Look to see if in a form
		var form = widget.closest('form');
		if (form.length) {
			function selectTabWithErrors() {
				for (var m in tabs) {
					if (tabs[m][1].find('.validation').hasClass('failed')) {
						choose(m);
						var e = $('label.validationError').first().attr('for');
						setTimeout(function () {
							$('#' + e).focus();
						}, 100);
						break;
					}
				}
			}

			// Capture validation failures
			form.on('formValidationFailed', selectTabWithErrors).addClass('tabwidgetcontainer');
			selectTabWithErrors();
		}
	}

	/**
	 * Enable tab functionality.
	 *
	 * @param {string} activeTab The optional name of the active tab.
	 */
	$.fn.tabWidget = function (activeTab) {
		return this.each(function () {
			init($(this), activeTab);
		});
	};
})();

jQuery(function () {
	$('.tabwidget').each(function () {
		$(this).tabWidget();
	});
});
