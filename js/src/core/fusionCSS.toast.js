/**
 * fusionCSS JavaScript helpers to implement toast popups, works with jQuery or fusionLib.
 *
 *   $.toastShow(type, msg, actionLabel, callback, withTimeout)
 *   $.toastHide()
 *
 * msg is HTML: escape anything a visitor typed before passing it in.
 *
 * The message is read by screen readers (errors and warnings straight away,
 * others politely). A toast that closes itself stays at least 5 seconds,
 * longer for long messages ($.toastDelay sets the minimum), and waits while
 * the pointer is over it or focus is in it. Escape closes it from inside.
 *
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT ANY EXPRESS OR IMPLIED
 * WARRANTIES, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.
 *
 * @package fusionCSS
 * @copyright Copyright (c) 2013 - 2026 fusionCSS. All rights reserved.
 * @link http://fusionCSS.com
 */

(function () {
	var TYPES = 'success error warning accent primary',
		state = {
			timer: 0,
			type: '',
			auto: false,
			held: false,
			returnTo: null
		};

	function escapeHTML(s) {
		return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	}

	function toastEl() {
		var toast = $('#toast');
		if (!toast.length) {
			toast = $('<div id="toast"></div>').appendTo('body');

			// Wait while it is being read or used
			toast
				.on('mouseenter focusin', function () {
					state.held = true;
					stopTimer();
				})
				.on('mouseleave focusout', function (e) {
					if (e.type === 'focusout' && e.relatedTarget && $.contains(toast[0], e.relatedTarget)) {
						return;
					}
					state.held = toast.is(':hover') || $.contains(toast[0], document.activeElement);
					if (!state.held && state.auto) {
						startTimer(state.delay);
					}
				})
				.on('keydown', function (e) {
					if (e.key === 'Escape' || e.key === 'Esc') {
						e.preventDefault();
						hide();
					}
				});
		}
		// Older pages: the live region now lives elsewhere, and hidden is CSS
		return toast.removeAttr('role aria-hidden');
	}

	function stopTimer() {
		if (state.timer) {
			clearTimeout(state.timer);
			state.timer = 0;
		}
	}

	function startTimer(delay) {
		stopTimer();
		state.timer = setTimeout(function () {
			state.timer = 0;
			hide();
		}, delay);
	}

	// Close it; focus that was in it goes back where it came from
	function hide() {
		var toast = $('#toast');
		stopTimer();
		if (!toast.length) {
			return;
		}
		var hadFocus = $.contains(toast[0], document.activeElement);
		toast.removeClass('exposed').removeClass(TYPES);
		state.auto = false;
		state.held = false;
		if (hadFocus && state.returnTo && document.contains(state.returnTo)) {
			state.returnTo.focus();
		}
	}

	function show(type, msg, actionLabel, callback, withTimeout) {
		var toast = toastEl(),
			delay = 0;

		if (state.timer || toast.hasClass('exposed')) {
			delay = 300;
		}
		stopTimer();
		state.type = type || '';
		state.returnTo = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;

		toast.removeClass('exposed').removeClass(TYPES);

		setTimeout(function () {
			toast.html(msg);
			var text = $.trim(toast.text());

			if (actionLabel) {
				$('<button type="button" class="toastAction"></button>')
					.html(escapeHTML(actionLabel))
					.on('click', function (e) {
						e.preventDefault();
						hide();
						if (callback) {
							callback();
						}
					})
					.prependTo(toast);
			}

			toast.addClass('exposed');
			if (state.type) {
				toast.addClass(state.type);
			}

			if (window.fusionCSSA11y) {
				window.fusionCSSA11y.announce(text, state.type === 'error' || state.type === 'warning');
			}

			// Timeout toast: long enough to read, and never while in use
			state.auto = (!actionLabel && withTimeout !== false) || withTimeout === true;
			if (state.auto) {
				state.delay = Math.min(20000, Math.max($.toastDelay || 5000, text.length * 70));
				state.held = toast.is(':hover') || $.contains(toast[0], document.activeElement);
				if (!state.held) {
					startTimer(state.delay);
				}
			}
		}, delay);
	}

	$.fn.extend({
		/**
		 * Display a message in the toast popup.
		 *
		 * @param {string} type The toast type, success, warning, error, primary, accent
		 * @param {string} msg The message to display in the toast popup (HTML).
		 * @param {string} actionLabel The label to show on the action e.g. dismiss.
		 * @param {function} callback The function to call if the action is clicked.
		 * @param {bool} withTimeout true to auto dismiss the popup.
		 */
		toastShow: function (type, msg, actionLabel, callback, withTimeout) {
			show(type, msg, actionLabel, callback, withTimeout);
			return this;
		},

		/**
		 * Hide any visible toast messages.
		 */
		toastHide: function () {
			hide();
			return this;
		}
	});

	$.toastDelay = 5000;
	$.toastShow = $.fn.toastShow;
	$.toastHide = $.fn.toastHide;
})();
