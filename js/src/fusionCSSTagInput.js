/**
 * JavaScript implement tag based input field using jQuery or fusionLib.
 *
 *   $('#tags').enableTagInput({ tagHTML, widgetHTML, messages });
 *   $('#tags').setTags('one,two');
 *
 * The page's <label for="tags"> labels the text box people type in. Each tag
 * has a remove button; Backspace in an empty box removes the last tag. Adding,
 * removing and duplicates are announced to screen readers.
 *
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT ANY EXPRESS OR IMPLIED
 * WARRANTIES, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.
 *
 * @package fusionCSS
 * @copyright Copyright (c) 2019 - 2026 fusionCSS. All rights reserved.
 * @link http://fusionCSS.com
 */

import {} from "./core/fusionCSS.a11y.js";

(function() {

	/**
	 * Element used for copy functions.
	 *
	 * @type {element}
	 */
	var copyElement = null;

	var DEFAULTS = {
		tagHTML: '<div class="chip tag"><span class="tagValue">{value}</span><button type="button" class="tagDelete" aria-label="{remove}">&times;</button></div>',
		widgetHTML: '<div id="{id}_tagInputWidget" class="tagInputWidget">' +
			'<input id="{id}_tagInput" class="tagInput" value="" placeholder="{placeholder}" />' +
			'</div>',
		messages: {
			instructions: 'Press Enter or type {delimiter} to add a tag. Backspace in the empty box removes the last tag.',
			remove: 'Remove {value}',
			added: '{value} added.',
			removed: '{value} removed.',
			exists: '{value} is already in the list.'
		}
	};

	/**
	 * HTML encode a string.
	 *
	 * @param {string} string
	 * @returns {string}
	 */
	function htmlEntities(string) {
		return String(string).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	}

	function fmt(s, v) {
		return String(s).replace(/\{(\w+)\}/g, function (m, k) {
			return v[k] !== undefined ? v[k] : m;
		});
	}

	function say(text, urgent) {
		if (window.fusionCSSA11y) {
			window.fusionCSSA11y.announce(text, urgent);
		}
	}

	/**
	 * Test if a tag exists.
	 *
	 * @param {object} input
	 * @param {string} tag
	 * @returns {boolean}
	 */
	function tagExists(input, tag) {
		var tagList = input.val().split(input.attr('data-delimiter'));
		return tagList.indexOf(tag) > -1;
	}

	/**
	 * Load the tags from a string.
	 *
	 * @param {object} settings
	 * @param {object} input
	 * @param {string} tagString
	 */
	function loadTags(settings, input, tagString) {
		input.val('');
		$('#' + input.attr('id') + '_tagInputWidget .tag').remove();

		var tagList = tagString.split(input.attr('data-delimiter'));
		for (var i = 0; i < tagList.length; i++)
			addTag(settings, input, tagList[i], false, true);

		return input;
	}

	/**
	 * Make the remove control of a tag a named button, whatever tagHTML used.
	 */
	function enhanceTag(settings, tag, value) {
		tag.find('.tagDelete').each(function () {
			if (window.fusionCSSA11y) {
				window.fusionCSSA11y.asButton(this);
			}
			if (!this.getAttribute('aria-label')) {
				this.setAttribute('aria-label', fmt(settings.messages.remove, { value: value }));
			}
		});
	}

	/**
	 * Add a tag.
	 *
	 * @param {object} settings
	 * @param {object} input
	 * @param {string} value
	 * @param {bool} focus
	 * @param {bool} quiet Don't announce it (loading)
	 */
	function addTag(settings, input, value, focus, quiet) {
		value = value.trim();

		if(value.length) {
			var sourceTags = value.split(input.attr('data-delimiter')),
				tagList = input.val().split(input.attr('data-delimiter')),
				tagInput = $('#' + input.attr('id') + '_tagInput'),
				added = [];

			if (tagList[0] == '')
				tagList = new Array();

			for(var i=0;i<sourceTags.length;i++) {
				value = sourceTags[i].trim();
				if (!value.length)
					continue;

				if (tagExists(input, value)) {
					tagInput.addClass('invalidTag').attr('aria-invalid', 'true');
					if (!quiet)
						say(fmt(settings.messages.exists, { value: value }), true);
				}
				else {
					tagInput
						.removeClass('invalidTag')
						.removeAttr('aria-invalid')
						.val('');

					var tag = $(fmt(settings.tagHTML, {
						value: htmlEntities(value),
						remove: htmlEntities(fmt(settings.messages.remove, { value: value }))
					}));
					enhanceTag(settings, tag, value);
					tag.insertBefore(tagInput);

					tagList.push(value);
					added.push(value);
					input.val(tagList.join(input.attr('data-delimiter')));
				}
			}

			if (focus)
				tagInput.focus();

			if (added.length && !quiet)
				say(fmt(settings.messages.added, { value: added.join(', ') }));
		}
	}

	/**
	 * Remove a tag.
	 *
	 * @param {object} settings
	 * @param {object} input
	 * @param {string} value
	 */
	function removeTag(settings, input, value) {
		var delimiter = input.attr('data-delimiter'),
			old = input.val().split(delimiter),
			idx = old.indexOf(value);

		if(idx > -1) {
			old.splice(idx, 1);
			loadTags(settings, input, old.join(delimiter));
			say(fmt(settings.messages.removed, { value: value }));
		}
	}

	$.fn.extend({
		/**
		 * Set the tags on a tag input.
		 *
		 * @param {string} tagString
		 */
		setTags: function(tagString) {
			return this.each(function () {
				var $el = $(this);
				loadTags($el.data('fcTagSettings') || DEFAULTS, $el, tagString);
			});
		},

		/**
		 * Enable tag input
		 *
		 * @param {object} options
		 */
		enableTagInput: function(options) {
			var settings = $.extend({}, DEFAULTS, options);
			settings.messages = $.extend({}, DEFAULTS.messages, options && options.messages);

			return this.each(function () {
				var $el = $(this),
					id = $el.attr('id'),
					delimiter = $el.attr('data-delimiter');

				if($el.attr('data-init-done'))
					return;

				$el
					.attr('data-init-done', '1')
					.data('fcTagSettings', settings)
					.hide();

				$(settings.widgetHTML.replace(/\{id\}/g, id).replace(/\{placeholder\}/g, htmlEntities($el.attr('data-placeholder') || '')))
					.insertAfter($el);

				var tagInput = $('#' + id + '_tagInput'),
					helpId = id + '_tagInputHelp';

				// The page's label now names the box people type in
				var label = $('label[for="' + id + '"]');
				if (label.length) {
					label.attr('for', id + '_tagInput');
				}
				else if ($el.attr('aria-label')) {
					tagInput.attr('aria-label', $el.attr('aria-label'));
				}
				else if ($el.attr('aria-labelledby')) {
					tagInput.attr('aria-labelledby', $el.attr('aria-labelledby'));
				}

				$('<span class="sr-only"></span>')
					.attr('id', helpId)
					.text(fmt(settings.messages.instructions, { delimiter: delimiter }))
					.insertAfter(tagInput);
				tagInput.attr('aria-describedby', ($.trim(($el.attr('aria-describedby') || '') + ' ' + helpId)));

				loadTags(settings, $el, $el.val());

				$('#' + id + '_tagInputWidget').on('click', function (event) {
					if ($(event.target).closest('.tagDelete').length) {
						event.preventDefault();
						removeTag(
							settings,
							$el,
							$(event.target).closest('.tag').find('.tagValue').text()
						);
						// The button went with its tag
						tagInput.focus();
					}
					else if (!$(event.target).closest('a, button, input').length) {
						tagInput.focus();
					}
				});

				tagInput.on('blur', function (event) {
					addTag(settings, $el, tagInput.val(), false);
				})
					.on('keydown', function (event) {
						var $this = $(this);
						$this.removeClass('invalidTag').removeAttr('aria-invalid');

						if (event.key === 'Enter' || event.key === delimiter) {
							event.preventDefault();
							addTag(settings, $el, $this.val(), true);
						}
						else if (event.key === 'Backspace' && $this.val() === '') {
							var last = $this.closest('.tagInputWidget').find('.tag').last().find('.tagValue').text();
							if (last) {
								event.preventDefault();
								removeTag(settings, $el, last);
								$this.focus();
							}
						}
						else if((event.ctrlKey || event.metaKey) && event.key === 'c') {
							if($this.val().length === 0) {
								event.preventDefault();

								if(!copyElement) {
									copyElement = $('<textarea style="position:absolute; left:-9999px; top:0" aria-hidden="true" tabindex="-1">');
									$('body').append(copyElement);
								}

								copyElement
									.val($el.val())
									.focus()
									[0].setSelectionRange(0, copyElement.val().length);

								try {
									document.execCommand('copy');
								} catch (e) {
									// Copy is not supported, nothing to do.
								}

								$this.focus();
							}
						}
					});
			});
		}
	});
})();
