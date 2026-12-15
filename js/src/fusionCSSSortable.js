/**
 * Reordering lists, grids and trees, with a mouse, pen, finger or keyboard.
 * No dependencies.
 *
 *   var sorter = fusionCSSSortable(root, {
 *       items:    'li',              what can be moved (default: the root's children)
 *       handle:   '[data-sort-handle]', what it is picked up by
 *       axis:     'y' | 'x' | 'grid',  a column, a row or a grid
 *       label:    function(item) {}  its name in announcements (default:
 *                                    data-sort-label, else its text)
 *       messages: {}                 announcement text, see LIST_MESSAGES
 *       onChange: function(item, detail) {}
 *   });
 *
 *   var tree = fusionCSSSortable.tree(root, {
 *       items:    'li',
 *       row:      function(item) {}  the part of an item that is its row
 *                                    (default: its .sort-row child)
 *       canMove:  function(item, parent) {}  may item go into parent (an item,
 *                                    or null for the top level)
 *       nest:     true               allow moving into another item
 *       ...label, messages, onChange as above
 *   });
 *
 * Each item needs a handle: a <button> with data-sort-handle. With a pointer
 * the handle picks the item up. From the keyboard Space or Enter picks it up,
 * the arrow keys move it (Home and End too), Space or Enter drops it and
 * Escape puts it back. In a tree Right moves it into the item above and Left
 * moves it out of its parent.
 *
 * Buttons with data-sort-move="up", "down", "first" or "last" (and "in" or
 * "out" in a tree) move the item they are in, so the order can be changed
 * without dragging. They are disabled where they can't move.
 *
 * Every move is announced to screen readers. A "fusioncss:sortchange" event
 * bubbles from the root after the order changes, with the same detail as
 * onChange: { item, method ('pointer', 'keyboard' or 'button'), items, ids,
 * parent }.
 *
 * <ul data-sortable> (or data-sortable="grid") and <ul data-sortable-tree>
 * are set up automatically. The returned object has refresh(), cancel() and
 * destroy(); it is also root.fusionCSSSortable.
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
	'use strict';

	if (!win || !doc || win.fusionCSSSortable) {
		return;
	}

	var HANDLE = '[data-sort-handle]';
	var MOVE = '[data-sort-move]';
	var EASE = 'cubic-bezier(.2,.8,.2,1)';
	var reduced = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
	var uid = 0;
	var region = null;
	var announceTimer = null;

	var LIST_MESSAGES = {
		instructions: 'Press Space or Enter to pick up. Use the arrow keys to move, Space or Enter to drop, Escape to cancel.',
		handle: 'Move {item}',
		picked: 'Picked up {item}, position {pos} of {total}.',
		moved: '{item}, position {pos} of {total}.',
		dropped: 'Dropped {item} at position {pos} of {total}.',
		cancelled: 'Move cancelled. {item} is back at position {pos} of {total}.',
		noButtons: 'fusionCSSSortable: add data-sort-move buttons so the order can be changed without dragging.'
	};

	var TREE_MESSAGES = extend(LIST_MESSAGES, {
		instructions: 'Press Space or Enter to pick up. Use up and down to move, right to move into the item above, left to move out of its parent, Space or Enter to drop, Escape to cancel.',
		picked: 'Picked up {item}, position {pos} of {total} in {parent}.',
		moved: '{item}, position {pos} of {total} in {parent}.',
		dropped: 'Dropped {item} at position {pos} of {total} in {parent}.',
		cancelled: 'Move cancelled. {item} is back at position {pos} of {total} in {parent}.',
		top: 'the top level'
	});

	function extend(a, b) {
		var o = {}, k;
		for (k in a) {
			o[k] = a[k];
		}
		if (b) {
			for (k in b) {
				o[k] = b[k];
			}
		}
		return o;
	}

	function still() {
		return !!(reduced && reduced.matches);
	}

	function fmt(s, v) {
		return String(s).replace(/\{(\w+)\}/g, function (m, k) {
			return v[k] !== undefined ? v[k] : m;
		});
	}

	function toArray(list) {
		return Array.prototype.slice.call(list);
	}

	function liveRegion() {
		if (!region) {
			region = doc.createElement('div');
			region.className = 'sr-only';
			region.setAttribute('aria-live', 'assertive');
			region.setAttribute('aria-atomic', 'true');
			doc.body.appendChild(region);
		}
		return region;
	}

	function announce(text) {
		var r = liveRegion();
		r.textContent = '';
		clearTimeout(announceTimer);
		// Cleared first, so the same words twice are still read
		announceTimer = setTimeout(function () {
			r.textContent = text;
		}, 30);
	}

	// The nearest ancestor that scrolls, or the page
	function scroller(el) {
		for (var p = el.parentElement; p && p !== doc.body; p = p.parentElement) {
			var oy = getComputedStyle(p).overflowY;
			if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) {
				return p;
			}
		}
		return doc.scrollingElement || doc.documentElement;
	}

	// The visible part of a scroller: a sticky or fixed bar over its edge (an
	// app bar) hides content, so the scroll zones start where content shows
	function visibleEdges(sc, ghost) {
		var page = sc === doc.scrollingElement || sc === doc.documentElement;
		var box = page ? { top: 0, bottom: win.innerHeight, left: 0, right: win.innerWidth } : sc.getBoundingClientRect();
		var x = Math.max(box.left + 1, Math.min(box.right - 1, (box.left + box.right) / 2));
		var top = box.top, bottom = box.bottom;

		function covering(y) {
			var out = [];
			(doc.elementsFromPoint ? doc.elementsFromPoint(x, y) : []).forEach(function (el) {
				for (var e = el; e && e !== sc && e !== doc.body; e = e.parentElement) {
					if (e === ghost) {
						return;
					}
					var pos = getComputedStyle(e).position;
					if (pos === 'sticky' || pos === 'fixed') {
						out.push(e.getBoundingClientRect());
						return;
					}
				}
			});
			return out;
		}

		covering(box.top + 1).forEach(function (r) {
			if (r.top <= box.top + 1 && r.bottom < box.top + (box.bottom - box.top) / 3) {
				top = Math.max(top, r.bottom);
			}
		});
		covering(box.bottom - 1).forEach(function (r) {
			if (r.bottom >= box.bottom - 1 && r.top > box.bottom - (box.bottom - box.top) / 3) {
				bottom = Math.min(bottom, r.top);
			}
		});
		return { top: top, bottom: bottom };
	}

	// A copy that is not a live part of the page
	function inertCopy(el) {
		var copy = el.cloneNode(true);
		copy.removeAttribute('id');
		['id', 'name', 'for'].forEach(function (a) {
			toArray(copy.querySelectorAll('[' + a + ']')).forEach(function (e) {
				e.removeAttribute(a);
			});
		});
		copy.setAttribute('aria-hidden', 'true');
		copy.inert = true;
		copy.classList.add('sort-ghost');
		return copy;
	}

	// A copy of a list item that looks the same outside its list
	function listGhost(item, rect) {
		var ghost = inertCopy(item);
		var cs = getComputedStyle(item);
		for (var i = 0; i < cs.length; i++) {
			ghost.style.setProperty(cs[i], cs.getPropertyValue(cs[i]));
		}
		// The lift (shadow and ring) and cursor come from .sort-ghost
		['box-shadow', 'cursor', 'outline', 'outline-color', 'outline-style', 'outline-width', 'outline-offset', 'animation', 'transition'].forEach(function (p) {
			ghost.style.removeProperty(p);
		});
		if (cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent') {
			ghost.style.backgroundColor = 'var(--fc-surface)';
		}
		var s = ghost.style;
		s.position = 'fixed';
		s.left = rect.left + 'px';
		s.top = rect.top + 'px';
		s.width = rect.width + 'px';
		s.height = rect.height + 'px';
		s.margin = '0';
		s.zIndex = '1000';
		s.pointerEvents = 'none';
		s.transition = 'none';
		s.transform = 'none';
		s.opacity = '1';
		doc.body.appendChild(ghost);
		return ghost;
	}

	// Change the order with the elements sliding from where they were (FLIP)
	function flip(els, change, done) {
		var first = els.map(function (el) {
			return el.getBoundingClientRect();
		});
		change();
		if (still() || !els.length || !els[0].animate) {
			if (done) {
				done();
			}
			return;
		}
		var running = 0;
		els.forEach(function (el, i) {
			var r = el.getBoundingClientRect();
			var dx = first[i].left - r.left, dy = first[i].top - r.top;
			if (!dx && !dy) {
				return;
			}
			running++;
			var a = el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 160, easing: EASE });
			a.onfinish = a.oncancel = function () {
				if (--running === 0 && done) {
					done();
				}
			};
		});
		if (!running && done) {
			done();
		}
	}

	function sameList(a, b) {
		if (a.length !== b.length) {
			return false;
		}
		for (var i = 0; i < a.length; i++) {
			if (a[i] !== b[i]) {
				return false;
			}
		}
		return true;
	}

	function create(root, opts, isTree) {
		if (root.fusionCSSSortable) {
			root.fusionCSSSortable.destroy();
		}

		opts = extend({ axis: 'y', handle: HANDLE, nest: true }, opts);
		var msgs = extend(isTree ? TREE_MESSAGES : LIST_MESSAGES, opts.messages);
		var listeners = [];
		var drag = null;		// Pointer drag
		var grab = null;		// Keyboard move
		var line = null;
		var observer = null;
		var refreshQueued = false;
		var warned = false;

		// Instructions for the handles, read after their name
		var help = doc.createElement('div');
		help.id = 'fcSortHelp' + (++uid);
		help.hidden = true;
		help.textContent = msgs.instructions;
		doc.body.appendChild(help);
		liveRegion();

		function on(el, type, fn, o) {
			el.addEventListener(type, fn, o);
			listeners.push([el, type, fn, o]);
		}

		/* -------------------------------------------------------- structure */

		function isItem(el) {
			if (opts.items) {
				return el.matches(opts.items);
			}
			return isTree ? el.tagName === 'LI' : el.parentElement === root;
		}

		function itemOf(el) {
			for (var e = el; e && e !== root; e = e.parentElement) {
				if (e.nodeType === 1 && isItem(e)) {
					return e;
				}
			}
			return null;
		}

		function siblings(item) {
			return toArray(item.parentElement.children).filter(isItem);
		}

		function rowOf(item) {
			if (!isTree) {
				return item;
			}
			if (opts.row) {
				return opts.row(item) || item;
			}
			var kids = toArray(item.children);
			for (var i = 0; i < kids.length; i++) {
				if (kids[i].classList.contains('sort-row')) {
					return kids[i];
				}
			}
			for (i = 0; i < kids.length; i++) {
				if (kids[i].tagName !== 'UL' && kids[i].tagName !== 'OL') {
					return kids[i];
				}
			}
			return item;
		}

		function parentItem(item) {
			var list = item.parentElement;
			return list === root ? null : itemOf(list.parentElement);
		}

		function childList(item, make) {
			var kids = toArray(item.children);
			for (var i = 0; i < kids.length; i++) {
				if (kids[i].tagName === 'UL' || kids[i].tagName === 'OL') {
					return kids[i];
				}
			}
			if (!make) {
				return null;
			}
			var list = doc.createElement(item.parentElement.tagName === 'OL' ? 'ol' : 'ul');
			list.setAttribute('data-sort-created', '');
			item.appendChild(list);
			return list;
		}

		// Children of an item that show (not in a closed branch)
		function shownChildren(item) {
			var list = childList(item);
			if (!list || !list.getClientRects().length) {
				return [];
			}
			return toArray(list.children).filter(isItem);
		}

		function canMove(item, parent) {
			if (parent && (parent === item || item.contains(parent))) {
				return false;
			}
			if (parent && !opts.nest) {
				return parentItem(item) === parent;
			}
			return opts.canMove ? opts.canMove(item, parent) !== false : true;
		}

		// Lists the tree made that are empty again
		function prune() {
			toArray(root.querySelectorAll('[data-sort-created]')).forEach(function (l) {
				if (!l.children.length) {
					l.remove();
				}
			});
		}

		function handleOf(item) {
			var h = toArray(item.querySelectorAll(opts.handle));
			for (var i = 0; i < h.length; i++) {
				if (itemOf(h[i]) === item) {
					return h[i];
				}
			}
			return null;
		}

		function labelOf(item) {
			var l = opts.label ? opts.label(item) : null;
			if (l) {
				return l;
			}
			l = item.getAttribute('data-sort-label');
			if (l) {
				return l;
			}
			var copy = rowOf(item).cloneNode(true);
			toArray(copy.querySelectorAll(HANDLE + ',' + MOVE + ',' + opts.handle + ',ul,ol,[aria-hidden="true"]')).forEach(function (e) {
				e.remove();
			});
			var t = copy.textContent.replace(/\s+/g, ' ').trim();
			return t.length > 80 ? t.slice(0, 77) + '…' : t;
		}

		function say(key, item) {
			var list = siblings(item);
			var p = isTree ? parentItem(item) : null;
			announce(fmt(msgs[key], {
				item: labelOf(item),
				pos: list.indexOf(item) + 1,
				total: list.length,
				parent: p ? labelOf(p) : msgs.top
			}));
		}

		// Where an item is, to tell whether a move changed anything
		function place(item) {
			return [item.parentElement].concat(siblings(item));
		}

		function changed(item, method) {
			var list = siblings(item);
			var detail = {
				item: item,
				method: method,
				items: list,
				ids: list.map(function (el) {
					return el.getAttribute('data-id');
				}),
				parent: isTree ? parentItem(item) : null
			};
			if (opts.onChange) {
				opts.onChange(item, detail);
			}
			var evt;
			try {
				evt = new CustomEvent('fusioncss:sortchange', { bubbles: true, detail: detail });
			} catch (e) {
				evt = doc.createEvent('CustomEvent');
				evt.initCustomEvent('fusioncss:sortchange', true, false, detail);
			}
			root.dispatchEvent(evt);
		}

		/* ------------------------------------------------------------ moves */

		// Can an item move this way (for the buttons and keys)
		function possible(item, action) {
			var list = siblings(item), i = list.indexOf(item);
			switch (action) {
				case 'up':
				case 'first':
					return i > 0;
				case 'down':
				case 'last':
					return i < list.length - 1;
				case 'in':
					return isTree && opts.nest && i > 0 && canMove(item, list[i - 1]);
				case 'out':
					var p = isTree ? parentItem(item) : null;
					return !!p && canMove(item, parentItem(p));
			}
			return false;
		}

		// Move a list item to index t among its siblings. The others move round
		// it, so the item (and the focus in it) stays put in the document.
		function moveListTo(item, t) {
			var list = siblings(item), i = list.indexOf(item), k;
			t = Math.max(0, Math.min(list.length - 1, t));
			if (t === i) {
				return false;
			}
			var parent = item.parentElement;
			flip(list, function () {
				if (t < i) {
					for (k = i - 1; k >= t; k--) {
						parent.insertBefore(list[k], item.nextSibling);
					}
				}
				else {
					for (k = i + 1; k <= t; k++) {
						parent.insertBefore(list[k], item);
					}
				}
			});
			return true;
		}

		// Items per row in a grid
		function columns(item) {
			var list = siblings(item);
			if (!list.length) {
				return 1;
			}
			var top = Math.round(list[0].getBoundingClientRect().top), n = 0;
			while (n < list.length && Math.abs(Math.round(list[n].getBoundingClientRect().top) - top) < 2) {
				n++;
			}
			return Math.max(1, n);
		}

		// A tree item moves itself, so focus goes back to what had it
		function moveTree(item, action, keep) {
			if (!possible(item, action)) {
				return false;
			}
			var list = siblings(item), i = list.indexOf(item), parent = item.parentElement;
			if (grab) {
				grab.moving = true;
			}
			switch (action) {
				case 'up':
					parent.insertBefore(item, list[i - 1]);
					break;
				case 'down':
					parent.insertBefore(item, list[i + 1].nextSibling);
					break;
				case 'first':
					parent.insertBefore(item, list[0]);
					break;
				case 'last':
					parent.insertBefore(item, list[list.length - 1].nextSibling);
					break;
				case 'in':
					childList(list[i - 1], true).appendChild(item);
					break;
				case 'out':
					var p = parentItem(item);
					p.parentElement.insertBefore(item, p.nextSibling);
					break;
			}
			if (keep && doc.activeElement !== keep) {
				keep.focus();
			}
			if (grab) {
				grab.moving = false;
			}
			return true;
		}

		function act(item, action, keep) {
			if (isTree) {
				return moveTree(item, action, keep);
			}
			var list = siblings(item), i = list.indexOf(item);
			if (!possible(item, action)) {
				return false;
			}
			var t = { up: i - 1, down: i + 1, first: 0, last: list.length - 1 }[action];
			return t === undefined ? false : moveListTo(item, t);
		}

		function reveal(item) {
			var r = rowOf(item);
			if (r.scrollIntoView) {
				r.scrollIntoView({ block: 'nearest', inline: 'nearest' });
			}
		}

		/* ---------------------------------------------- buttons and handles */

		function refresh() {
			refreshQueued = false;
			var handles = toArray(root.querySelectorAll(opts.handle));
			handles.forEach(function (h) {
				var item = itemOf(h);
				if (!item) {
					return;
				}
				if (h.tagName === 'BUTTON' && !h.hasAttribute('type')) {
					h.type = 'button';
				}
				var ids = (h.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
				if (ids.indexOf(help.id) < 0) {
					ids.push(help.id);
					h.setAttribute('aria-describedby', ids.join(' '));
				}
				// A handle with no name of its own (an icon) is named after its item
				if (h.hasAttribute('data-sort-auto-label') || (!h.hasAttribute('aria-label') && !h.textContent.trim())) {
					h.setAttribute('aria-label', fmt(msgs.handle, { item: labelOf(item) }));
					h.setAttribute('data-sort-auto-label', '');
				}
			});

			var buttons = toArray(root.querySelectorAll(MOVE));
			buttons.forEach(function (b) {
				var item = itemOf(b);
				if (!item) {
					return;
				}
				if (b.tagName === 'BUTTON' && !b.hasAttribute('type')) {
					b.type = 'button';
				}
				b.disabled = !possible(item, b.getAttribute('data-sort-move'));
			});

			if (!buttons.length && handles.length && !warned && win.console && console.warn) {
				warned = true;
				console.warn(msgs.noButtons, root);
			}
		}

		function queueRefresh() {
			if (!refreshQueued) {
				refreshQueued = true;
				(win.requestAnimationFrame || setTimeout)(refresh);
			}
		}

		var OPPOSITE = { up: 'down', down: 'up', first: 'last', last: 'first', 'in': 'out', out: 'in' };

		on(root, 'click', function (evt) {
			var btn = evt.target.closest && evt.target.closest(MOVE);
			var item = btn && itemOf(btn);
			if (!item || !root.contains(btn) || btn.disabled) {
				return;
			}
			evt.preventDefault();
			if (grab) {
				drop();
			}
			var action = btn.getAttribute('data-sort-move');
			var before = place(item);
			if (!act(item, action, btn)) {
				return;
			}
			prune();
			refresh();
			// A button that can't be used now loses focus: move it to the one
			// that goes back, or the handle
			if (btn.disabled) {
				var other = toArray(item.querySelectorAll('[data-sort-move="' + OPPOSITE[action] + '"]')).filter(function (b) {
					return itemOf(b) === item && !b.disabled;
				})[0];
				(other || handleOf(item) || btn).focus();
			}
			else if (doc.activeElement !== btn) {
				btn.focus();
			}
			reveal(item);
			say('moved', item);
			if (!sameList(before, place(item))) {
				changed(item, 'button');
			}
		});

		/* --------------------------------------------------------- keyboard */

		function pick(item, handle) {
			grab = { item: item, handle: handle, before: place(item), order: siblings(item), next: item.nextSibling, parent: item.parentElement, moving: false };
			grab.end = grab.order.length ? grab.order[grab.order.length - 1].nextSibling : null;
			item.classList.add('sort-grabbed');
			say('picked', item);
		}

		function drop() {
			var g = grab;
			grab = null;
			g.item.classList.remove('sort-grabbed');
			prune();
			refresh();
			say('dropped', g.item);
			if (!sameList(g.before, place(g.item))) {
				changed(g.item, 'keyboard');
			}
		}

		function cancelGrab() {
			var g = grab;
			g.moving = true;
			if (isTree) {
				g.parent.insertBefore(g.item, g.next && g.next.parentNode === g.parent ? g.next : null);
			}
			else {
				var end = g.end && g.end.parentNode === g.parent ? g.end : null;
				g.order.forEach(function (el) {
					g.parent.insertBefore(el, end);
				});
			}
			if (doc.activeElement !== g.handle) {
				g.handle.focus();
			}
			grab = null;
			g.item.classList.remove('sort-grabbed');
			prune();
			refresh();
			reveal(g.item);
			say('cancelled', g.item);
		}

		on(root, 'keydown', function (evt) {
			var handle = evt.target.closest && evt.target.closest(opts.handle);
			var item = handle && itemOf(handle);
			if (!item || drag) {
				return;
			}
			var key = evt.key;

			if (!grab) {
				if (key === ' ' || key === 'Spacebar' || key === 'Enter') {
					evt.preventDefault();
					pick(item, handle);
				}
				return;
			}
			if (grab.handle !== handle) {
				return;
			}

			var rtl = getComputedStyle(root).direction === 'rtl';
			var back = rtl ? 'ArrowRight' : 'ArrowLeft', fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
			var action = null, list, i;

			switch (key) {
				case ' ':
				case 'Spacebar':
				case 'Enter':
					evt.preventDefault();
					drop();
					return;
				case 'Escape':
				case 'Esc':
					evt.preventDefault();
					cancelGrab();
					return;
				case 'Home':
					action = 'first';
					break;
				case 'End':
					action = 'last';
					break;
				case 'ArrowUp':
				case 'ArrowDown':
					if (!isTree && opts.axis === 'grid') {
						evt.preventDefault();
						list = siblings(item);
						i = list.indexOf(item);
						var cols = columns(item), t = key === 'ArrowUp' ? i - cols : i + cols;
						if (t >= 0 && t < list.length && moveListTo(item, t)) {
							reveal(item);
						}
						say('moved', item);
						return;
					}
					action = key === 'ArrowUp' ? 'up' : 'down';
					break;
				case back:
					action = isTree ? 'out' : 'up';
					break;
				case fwd:
					action = isTree ? 'in' : 'down';
					break;
				default:
					return;
			}
			evt.preventDefault();
			if (act(item, action, handle)) {
				refresh();
				reveal(item);
			}
			// Said even when it can't move, so a key press is never silent
			say('moved', item);
		});

		// A space would also click the handle when the key comes up
		on(root, 'keyup', function (evt) {
			if ((evt.key === ' ' || evt.key === 'Spacebar') && evt.target.closest && evt.target.closest(opts.handle)) {
				evt.preventDefault();
			}
		});

		// Leaving the handle keeps the item where it is now
		on(root, 'focusout', function (evt) {
			if (grab && !grab.moving && evt.target === grab.handle) {
				drop();
			}
		});

		/* ---------------------------------------------- pointer: shared bits */

		function swallowClick() {
			var swallow = function (e) {
				e.preventDefault();
				e.stopPropagation();
			};
			win.addEventListener('click', swallow, true);
			setTimeout(function () {
				win.removeEventListener('click', swallow, true);
			}, 0);
		}

		function onKey(evt) {
			if ((evt.key === 'Escape' || evt.key === 'Esc') && drag) {
				evt.preventDefault();
				evt.stopPropagation();
				finish(true);
			}
		}

		function edgeStep() {
			var top = drag.edges.top, bottom = drag.edges.bottom, y = drag.y;
			if (y < top + 56) {
				return -Math.ceil((top + 56 - y) / 4);
			}
			if (y > bottom - 56) {
				return Math.ceil((y - bottom + 56) / 4);
			}
			return 0;
		}

		function frame() {
			if (!drag || !drag.started) {
				return;
			}
			var step = edgeStep();
			if (step) {
				drag.scroller.scrollBy(0, step);
			}
			// Every frame: scrolling moves things under the pointer
			if (step || isTree) {
				position();
			}
			drag.raf = requestAnimationFrame(frame);
		}

		function follow() {
			if (drag && drag.ghost) {
				drag.ghost.style.transform = 'translate(' + (drag.x - drag.sx) + 'px,' + (drag.y - drag.sy) + 'px)' + (still() ? '' : ' scale(1.02)');
			}
		}

		function start() {
			var rect = rowOf(drag.item).getBoundingClientRect();
			drag.started = true;
			if (isTree) {
				// Beside the pointer as a label, so the rows it's over stay in view
				var ghost = inertCopy(rowOf(drag.item));
				var s = ghost.style;
				s.position = 'fixed';
				s.left = (drag.sx + 14) + 'px';
				s.top = (drag.sy + 10) + 'px';
				s.width = 'max-content';
				s.maxWidth = Math.min(rect.width, 320) + 'px';
				s.margin = '0';
				s.zIndex = '1000';
				s.pointerEvents = 'none';
				doc.body.appendChild(ghost);
				drag.ghost = ghost;
				rowOf(drag.item).classList.add('sort-source');
			}
			else {
				drag.ghost = listGhost(drag.item, rect);
				drag.item.classList.add('sort-placeholder');
			}
			doc.documentElement.classList.add('is-sorting');
			drag.scroller = scroller(drag.item);
			drag.edges = visibleEdges(drag.scroller, drag.ghost);
			drag.raf = requestAnimationFrame(frame);
			doc.addEventListener('keydown', onKey, true);
			follow();
		}

		/* --------------------------------------- pointer: where it would go */

		function position() {
			if (isTree) {
				treePosition();
			}
			else {
				listPosition();
			}
		}

		// A list moves the item (the gap) as the pointer passes the others
		function listPosition(instant) {
			if (!drag || (drag.moving && !instant)) {
				return;
			}
			var under = doc.elementFromPoint(drag.x, drag.y);
			var over = under && itemOf(under);
			if (!over || over === drag.item || over.parentElement !== drag.item.parentElement) {
				return;
			}
			var r = over.getBoundingClientRect();
			var after = opts.axis === 'y' ? drag.y > r.top + r.height / 2 : drag.x > r.left + r.width / 2;
			var ref = after ? over.nextSibling : over;
			if (ref === drag.item || drag.item.nextSibling === ref) {
				return;
			}
			if (instant) {
				drag.item.parentElement.insertBefore(drag.item, ref);
				return;
			}
			drag.moving = true;
			flip(siblings(drag.item), function () {
				drag.item.parentElement.insertBefore(drag.item, ref);
			}, function () {
				if (drag) {
					drag.moving = false;
					// The pointer may have moved on while things slid
					listPosition();
				}
			});
		}

		function showLine(r, y) {
			if (!line) {
				line = doc.createElement('div');
				line.className = 'sort-line';
				line.setAttribute('aria-hidden', 'true');
			}
			if (!line.parentNode) {
				doc.body.appendChild(line);
			}
			line.style.left = r.left + 'px';
			line.style.width = r.width + 'px';
			line.style.top = y + 'px';
		}

		function hideLine() {
			if (line && line.parentNode) {
				line.parentNode.removeChild(line);
			}
		}

		function setTarget(over, pos) {
			if (drag.over === over && drag.pos === pos) {
				return;
			}
			if (drag.over) {
				rowOf(drag.over).classList.remove('sort-into');
			}
			drag.over = over;
			drag.pos = pos;
			if (!over || pos === 'inside') {
				hideLine();
			}
			if (over && pos === 'inside') {
				rowOf(over).classList.add('sort-into');
			}
		}

		// A tree shows a line (or highlights a branch) and moves on drop
		function treePosition() {
			if (!drag || !drag.started) {
				return;
			}
			var under = doc.elementFromPoint(drag.x, drag.y);
			var over = under && itemOf(under);
			if (!over || over === drag.item || drag.item.contains(over)) {
				return setTarget(null, null);
			}
			var r = rowOf(over).getBoundingClientRect();
			var at = Math.max(0, Math.min(1, (drag.y - r.top) / (r.height || 1)));
			var side = canMove(drag.item, parentItem(over));
			var into = opts.nest && canMove(drag.item, over);
			var pos = null;
			if (into && at > 1 / 3 && at < 2 / 3) {
				pos = 'inside';
			}
			else if (side) {
				pos = at < 0.5 ? 'before' : 'after';
			}
			else if (into) {
				pos = 'inside';
			}
			// Below an open branch is its first child, so after it means into it
			var kids = pos === 'after' ? shownChildren(over) : [];
			if (kids.length) {
				over = kids[0];
				if (over === drag.item) {
					return setTarget(null, null);
				}
				pos = canMove(drag.item, parentItem(over)) ? 'before' : null;
				r = rowOf(over).getBoundingClientRect();
			}
			// Where it already is
			if ((pos === 'before' && over === nextItem(drag.item)) || (pos === 'after' && over === prevItem(drag.item))) {
				pos = null;
			}
			if (!pos) {
				return setTarget(null, null);
			}
			setTarget(over, pos);
			if (pos !== 'inside') {
				showLine(r, pos === 'before' ? r.top - 1 : r.bottom - 1);
			}
		}

		function prevItem(item) {
			var list = siblings(item);
			return list[list.indexOf(item) - 1] || null;
		}

		function nextItem(item) {
			var list = siblings(item);
			return list[list.indexOf(item) + 1] || null;
		}

		/* ------------------------------------------------ pointer: the drop */

		function finish(cancel) {
			var d = drag;
			doc.removeEventListener('keydown', onKey, true);
			if (d.handle.hasPointerCapture && d.handle.hasPointerCapture(d.id)) {
				d.handle.releasePointerCapture(d.id);
			}
			if (!d.started) {
				drag = null;
				return;
			}
			cancelAnimationFrame(d.raf);
			if (!isTree && !cancel) {
				// A quick drop can come while the others still slide: settle
				// them, then take where the pointer is now
				siblings(d.item).forEach(function (el) {
					if (el.getAnimations) {
						el.getAnimations().forEach(function (a) {
							a.finish();
						});
					}
				});
				listPosition(true);
			}
			var over = d.over, pos = d.pos;
			if (isTree) {
				setTarget(null, null);
				hideLine();
			}
			drag = null;
			// The click that ends a drag isn't one
			swallowClick();
			doc.documentElement.classList.remove('is-sorting');

			if (isTree) {
				if (!cancel && over) {
					if (pos === 'before') {
						over.parentElement.insertBefore(d.item, over);
					}
					else if (pos === 'after') {
						over.parentElement.insertBefore(d.item, over.nextSibling);
					}
					else {
						childList(over, true).appendChild(d.item);
					}
				}
			}
			else if (cancel) {
				d.item.parentElement.insertBefore(d.item, d.home && d.home.parentNode === d.item.parentElement ? d.home : null);
			}

			var moved = !sameList(d.before, place(d.item));
			var end = function () {
				d.ghost.remove();
				d.item.classList.remove('sort-placeholder');
				rowOf(d.item).classList.remove('sort-source');
				prune();
				refresh();
				if (moved) {
					say('dropped', d.item);
					changed(d.item, 'pointer');
				}
				else if (cancel) {
					say('cancelled', d.item);
				}
			};
			if (still() || (isTree && moved)) {
				return end();
			}
			// The copy settles into place, then the item takes it
			var r = rowOf(d.item).getBoundingClientRect();
			var g = d.ghost.style;
			g.transition = 'transform .14s ' + EASE;
			g.transform = 'translate(' + (r.left - parseFloat(g.left)) + 'px,' + (r.top - parseFloat(g.top)) + 'px)';
			setTimeout(end, 150);
		}

		on(root, 'pointerdown', function (evt) {
			var handle = evt.target.closest && evt.target.closest(opts.handle);
			var item = handle && itemOf(handle);
			if (!item || !root.contains(item) || drag || (evt.pointerType === 'mouse' && evt.button !== 0)) {
				return;
			}
			if (grab) {
				drop();
			}
			drag = {
				item: item, handle: handle, id: evt.pointerId, started: false,
				sx: evt.clientX, sy: evt.clientY, x: evt.clientX, y: evt.clientY,
				home: item.nextSibling, before: place(item), over: null, pos: null
			};
			try {
				handle.setPointerCapture(evt.pointerId);
			}
			catch (e) {
				// The pointer is already gone; moves still reach the root
			}
			// No text selection or native drag. Focus still goes to the handle.
			evt.preventDefault();
			if (handle.focus) {
				handle.focus({ preventScroll: true });
			}
		});

		on(root, 'pointermove', function (evt) {
			if (!drag || evt.pointerId !== drag.id) {
				return;
			}
			drag.x = evt.clientX;
			drag.y = evt.clientY;
			if (!drag.started) {
				if (Math.abs(drag.x - drag.sx) + Math.abs(drag.y - drag.sy) < 5) {
					return;
				}
				start();
			}
			follow();
			position();
		});

		on(root, 'pointerup', function (evt) {
			if (drag && evt.pointerId === drag.id) {
				finish(false);
			}
		});

		on(root, 'pointercancel', function (evt) {
			if (drag && evt.pointerId === drag.id) {
				finish(true);
			}
		});

		on(root, 'contextmenu', function (evt) {
			if (drag && drag.started) {
				evt.preventDefault();
			}
		});

		on(root, 'dragstart', function (evt) {
			if (evt.target.closest && evt.target.closest(opts.handle)) {
				evt.preventDefault();
			}
		});

		/* ------------------------------------------------------------- api */

		if (win.MutationObserver) {
			// Items added or removed by the page get their buttons set up
			observer = new MutationObserver(function () {
				if (!drag && !grab) {
					queueRefresh();
				}
			});
			observer.observe(root, { childList: true, subtree: true });
		}

		refresh();

		var api = {
			refresh: refresh,
			cancel: function () {
				if (drag) {
					finish(true);
				}
				if (grab) {
					cancelGrab();
				}
			},
			destroy: function () {
				api.cancel();
				listeners.forEach(function (l) {
					l[0].removeEventListener(l[1], l[2], l[3]);
				});
				listeners = [];
				if (observer) {
					observer.disconnect();
				}
				hideLine();
				help.remove();
				if (root.fusionCSSSortable === api) {
					delete root.fusionCSSSortable;
				}
			}
		};
		root.fusionCSSSortable = api;
		return api;
	}

	var fusionCSSSortable = function (root, opts) {
		return create(root, opts, false);
	};

	fusionCSSSortable.tree = function (root, opts) {
		return create(root, opts, true);
	};

	fusionCSSSortable.messages = LIST_MESSAGES;
	fusionCSSSortable.treeMessages = TREE_MESSAGES;

	function auto() {
		toArray(doc.querySelectorAll('[data-sortable]')).forEach(function (el) {
			if (!el.fusionCSSSortable) {
				fusionCSSSortable(el, { axis: el.getAttribute('data-sortable') || 'y' });
			}
		});
		toArray(doc.querySelectorAll('[data-sortable-tree]')).forEach(function (el) {
			if (!el.fusionCSSSortable) {
				fusionCSSSortable.tree(el);
			}
		});
	}

	if (doc.readyState === 'loading') {
		doc.addEventListener('DOMContentLoaded', auto);
	}
	else {
		auto();
	}

	win.fusionCSSSortable = fusionCSSSortable;
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
