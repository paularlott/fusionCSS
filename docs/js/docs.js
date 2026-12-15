$(document).ready(function() {

	var css = [
		[
			'Blue and Pink',
			'../css/fusioncss.blue.pink.css'
		],
		[
			'Blue Grey and Red',
			'../css/fusioncss.bluegrey.red.css'
		]
	];

	var html = '';
	for(var i=0;i<css.length;i++) {
		html += "<li" + (css[i][1] == localStorage.getItem('fusionCSS.test.sheet') ? ' class="active"' : '') + "><a href='#' data-sheet='" + css[i][1] + "'>" + css[i][0] + "</a></li> ";
	}
	$('#cssoption').html(html);

	// Reload last CSS
	var selected = localStorage.getItem('fusionCSS.test.sheet');
	if(selected != null)
		$('#pagestyle').attr('href', selected);

	$('#cssoption a').bind('click', function(e) {
		$('#pagestyle').attr('href', $(this).attr('data-sheet'));
		localStorage.setItem('fusionCSS.test.sheet', $(this).attr('data-sheet'));

		$('#cssoption li').removeClass('active');
		$(e.target).parent().addClass('active');

		$('#cssoption').addClass('hide');
		$('.styleSel').attr('aria-expanded', 'false').focus();

		e.preventDefault();
		return false;
	});

	$('#style-select').bind('click', function(e) {
		if($('#cssoption').hasClass('hide'))
			$('#cssoption').removeClass('hide');
		else
			$('#cssoption').addClass('hide');
		$('.styleSel').attr('aria-expanded', $('#cssoption').hasClass('hide') ? 'false' : 'true');
		e.preventDefault();
		return false;
	});

	$('body').bind('click', function(e) {
		$('#cssoption').addClass('hide');
		$('.styleSel').attr('aria-expanded', 'false');
	});

	$(document).bind('keydown', function(e) {
		if(e.key === 'Escape' && !$('#cssoption').hasClass('hide')) {
			$('#cssoption').addClass('hide');
			$('.styleSel').attr('aria-expanded', 'false').focus();
		}
	});

	// Colour swatches: label each in whichever of black or white reads
	// better on it, so every label meets WCAG AA (one of the two always does).
	// Translucent swatches are judged against the card behind them.
	function swatchText() {
		function rgba(str) {
			var m = str.match(/[\d.]+/g) || [0, 0, 0, 0];
			return [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1];
		}
		function lum(c) {
			var a = c.slice(0, 3).map(function(v) {
				v /= 255;
				return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
			});
			return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
		}
		$('.colorGroup li').each(function() {
			var c = rgba(getComputedStyle(this).backgroundColor);
			if (c[3] < 1) {
				var el = this.parentNode, under = [255, 255, 255, 1];
				while (el && el.nodeType === 1) {
					var b = rgba(getComputedStyle(el).backgroundColor);
					if (b[3] === 1) { under = b; break; }
					el = el.parentNode;
				}
				c = [0, 1, 2].map(function(i) { return c[i] * c[3] + under[i] * (1 - c[3]); });
			}
			var L = lum(c), dark = (L + 0.05) / 0.05, light = 1.05 / (L + 0.05);
			this.style.color = dark >= light ? '#000' : '#fff';
		});
	}
	swatchText();
	new MutationObserver(function() { setTimeout(swatchText, 0); })
		.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	if (window.matchMedia) {
		window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', swatchText);
	}

	// Code examples that scroll sideways can be focused, so the keyboard can
	// scroll them too (WCAG 2.1.1)
	// Each is named after the heading it is under, numbered when a heading
	// has more than one, so no two regions share a name.
	function codeScroll() {
		var used = {};
		$('pre').each(function() {
			if (this.scrollWidth > this.clientWidth + 1) {
				var card = $(this).closest('.card'),
					h = (card.length ? card : $(this)).prevAll('h1, h2, h3').first(),
					base = 'Code example' + (h.length ? ': ' + h.text().trim() : ''),
					n = used[base] = (used[base] || 0) + 1;
				$(this).attr({ tabindex: '0', role: 'region', 'aria-label': n > 1 ? base + ' ' + n : base });
			} else {
				$(this).removeAttr('tabindex role aria-label');
			}
		});
	}
	codeScroll();
	$(window).on('resize', codeScroll);
});
