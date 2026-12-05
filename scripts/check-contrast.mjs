#!/usr/bin/env node
/**
 * Check the WCAG 2.2 contrast of the colour tokens in every theme, in
 * light and dark mode.
 *
 *   node scripts/check-contrast.mjs            all themes
 *   node scripts/check-contrast.mjs blue.pink  themes whose file name matches
 *   node scripts/check-contrast.mjs --all      print passing pairs too
 *   node scripts/check-contrast.mjs --raw      build with @fcEnforceContrast: false,
 *                                              to see the palette as written
 *
 * Each theme is compiled with LESS, the --fc-* values are read from the
 * light block (:root) and the dark block ([data-theme="dark"]), and each
 * pair below is measured. Translucent colours are composited over what
 * they sit on (and that over the page background) first.
 *
 * Exits with status 1 if any pair fails.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import less from 'less';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXT = 4.5;
const UI = 3;

// [foreground, background, minimum, what it is]
const PAIRS = [
	// Page text
	['fg', 'bg', TEXT, 'Body text'],
	['fg', 'surface', TEXT, 'Text on card / menu'],
	['fg', 'surface-hover', TEXT, 'Text on hovered row'],
	['fg-muted', 'bg', TEXT, 'Muted text'],
	['fg-muted', 'surface', TEXT, 'Muted text on card'],
	['link', 'bg', TEXT, 'Link'],
	['link', 'surface', TEXT, 'Link on card'],
	['link-hover', 'bg', TEXT, 'Link, hover'],
	['primary-dark', 'bg', TEXT, '.primary-dark text'],

	// Brand and status ink (flat buttons, .primary/.accent text)
	['primary-ink', 'bg', TEXT, 'Primary ink'],
	['primary-ink', 'btn-flat-hover', TEXT, 'Primary ink, flat hover'],
	['accent-ink', 'bg', TEXT, 'Accent ink'],
	['accent-ink', 'btn-flat-hover', TEXT, 'Accent ink, flat hover'],
	['danger-ink', 'bg', TEXT, 'Danger ink'],
	['danger-ink', 'btn-flat-hover', TEXT, 'Danger ink, flat hover'],
	['secondary-ink', 'bg', TEXT, 'Secondary ink'],
	['success-ink', 'bg', TEXT, 'Success ink'],
	['warning-ink', 'bg', TEXT, 'Warning ink'],
	['info-ink', 'bg', TEXT, 'Info ink'],

	// Filled buttons, alerts, toasts
	['on-primary', 'primary', TEXT, 'Primary button'],
	['on-primary', 'primary-hover', TEXT, 'Primary button, hover'],
	['on-accent', 'accent', TEXT, 'Accent button'],
	['on-accent', 'accent-hover', TEXT, 'Accent button, hover'],
	['on-danger', 'danger', TEXT, 'Danger button'],
	['on-danger', 'danger-hover', TEXT, 'Danger button, hover'],
	['on-secondary', 'secondary', TEXT, 'Secondary button'],
	['on-secondary', 'secondary-hover', TEXT, 'Secondary button, hover'],
	['on-success', 'success', TEXT, 'Success alert / button'],
	['on-success', 'success-hover', TEXT, 'Success button, hover'],
	['on-warning', 'warning', TEXT, 'Warning alert / button'],
	['on-warning', 'warning-hover', TEXT, 'Warning button, hover'],
	['on-info', 'info', TEXT, 'Info alert / button'],
	['on-info', 'info-hover', TEXT, 'Info button, hover'],
	['on-error', 'error', TEXT, 'Error alert / toast'],
	['btn-fg', 'bg', TEXT, 'Default button'],
	['btn-fg', 'btn-flat-hover', TEXT, 'Default flat button, hover'],
	['bg', 'btn-fg', TEXT, 'Outline button, hover'],

	// Forms
	['input-fg', 'bg', TEXT, 'Input text'],
	['label', 'bg', TEXT, 'Label / description'],
	['label', 'surface', TEXT, 'Label on card'],
	['float-label', 'bg', TEXT, 'Floating label'],
	['required', 'bg', TEXT, 'Required marker'],
	['invalid', 'bg', TEXT, 'Validation message'],
	['fg', 'checklist-hover', TEXT, 'Checklist, hover'],
	['fg', 'checklist-selected', TEXT, 'Checklist, selected'],
	['fg', 'checklist-default', TEXT, 'Checklist, default'],
	['fg', 'checklist-default-selected', TEXT, 'Checklist, default selected'],
	['fg', 'checklist-default-hover', TEXT, 'Checklist, default hover'],
	['tag-invalid-fg', 'tag-invalid-bg', TEXT, 'Invalid tag'],
	['input-border', 'bg', UI, 'Input border'],
	['input-border', 'surface', UI, 'Input border on card'],
	['border-control', 'bg', UI, 'Control border'],
	['primary-ink', 'bg', UI, 'Select arrow'],

	// Focus
	['focus', 'bg', UI, 'Focus ring'],
	['focus', 'surface', UI, 'Focus ring on card'],
	['appbar-fg', 'appbar-bg', UI, 'Focus ring in app bar'],
	['nav-fg', 'nav-bg', UI, 'Focus ring in navigation'],

	// App bar, navigation, toast
	['appbar-fg', 'appbar-bg', TEXT, 'App bar'],
	['nav-fg', 'nav-bg', TEXT, 'Navigation'],
	['nav-fg', 'nav-hover', TEXT, 'Navigation, hover / active'],
	['toast-fg', 'toast-bg', TEXT, 'Toast'],

	// Tables
	['table-head-fg', 'bg', TEXT, 'Table header'],
	['fg', 'table-stripe', TEXT, 'Striped row'],
	['fg', 'table-hover', TEXT, 'Hovered row'],

	// Breadcrumb, slide-in, tabs, pagination
	['breadcrumb-fg', 'bg', TEXT, 'Breadcrumb'],
	['breadcrumb-flat-fg', 'breadcrumb-flat-bg', TEXT, 'Flat breadcrumb'],
	['breadcrumb-flat-on-accent', 'breadcrumb-flat-accent', TEXT, 'Flat breadcrumb, hover'],
	['slidein-fg', 'slidein-bg', TEXT, 'Slide-in menu'],
	['slidein-fg', 'slidein-hover', TEXT, 'Slide-in menu, hover'],
	['tab-fg', 'bg', TEXT, 'Tab label'],
	['tab-active', 'bg', UI, 'Active tab indicator'],
	['pagination-fg', 'bg', TEXT, 'Pagination link'],
	['pagination-fg', 'pagination-hover', TEXT, 'Pagination link, hover'],
	['pagination-active-fg', 'pagination-active-bg', TEXT, 'Pagination, current'],

	// Chips
	['chip-fg', 'chip-bg', TEXT, 'Chip'],
	['chip-icon-fg', 'chip-icon-bg', TEXT, 'Chip close icon'],
	['chip-icon-fg', 'chip-icon-hover', TEXT, 'Chip close icon, hover'],
	['chip-icon-bg', 'chip-bg', UI, 'Chip close button on chip'],

	// Typography
	['blockquote-border', 'bg', UI, 'Blockquote rule'],
	['blockquote-cite', 'bg', TEXT, 'Blockquote cite'],
];

const NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1], transparent: [0, 0, 0, 0] };

function parseColor(v) {
	v = v.trim().toLowerCase();
	if (NAMED[v]) return NAMED[v];
	let m = v.match(/^#([0-9a-f]{3,8})$/);
	if (m) {
		let h = m[1];
		if (h.length <= 4) h = [...h].map((c) => c + c).join('');
		const n = [0, 2, 4, 6].map((i) => (i < h.length ? parseInt(h.slice(i, i + 2), 16) : 255));
		return [n[0], n[1], n[2], n[3] / 255];
	}
	m = v.match(/^rgba?\(([^)]+)\)$/);
	if (m) {
		const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
		return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
	}
	return null;
}

function over(fg, bg) {
	const a = fg[3];
	return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1);
}

function luminance(c) {
	const [r, g, b] = c.slice(0, 3).map((v) => {
		v /= 255;
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
	const la = luminance(a), lb = luminance(b);
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

function block(css, selector) {
	const i = css.indexOf(selector + ' {');
	if (i < 0) return null;
	const body = css.slice(i, css.indexOf('}', i));
	const tokens = {};
	for (const m of body.matchAll(/--fc-([\w-]+):\s*([^;]+);/g)) tokens[m[1]] = m[2];
	return tokens;
}

async function compile(file, raw) {
	const src = fs.readFileSync(file, 'utf8');
	const opts = { filename: file, logLevel: 0 };
	if (raw) opts.modifyVars = { fcEnforceContrast: 'false' };
	const out = await less.render(src, opts);
	return out.css;
}

function check(tokens) {
	const page = parseColor(tokens.bg);
	return PAIRS.map(([f, b, min, label]) => {
		let bg = parseColor(tokens[b]);
		let fg = parseColor(tokens[f]);
		if (!bg || !fg) return { f, b, min, label, error: `cannot read ${!fg ? f : b}` };
		bg = over(bg, page);
		fg = over(fg, bg);
		const r = ratio(fg, bg);
		return { f, b, min, label, r, fg: hex(fg), bg: hex(bg), ok: r >= min };
	});
}

const args = process.argv.slice(2);
const showAll = args.includes('--all');
const raw = args.includes('--raw');
const filter = args.filter((a) => !a.startsWith('--'));
const themes = fs.readdirSync(path.join(root, 'less/themes'))
	.filter((f) => f.endsWith('.less'))
	.filter((f) => !filter.length || filter.some((x) => f.includes(x)));

let failures = 0;
for (const theme of themes) {
	const css = await compile(path.join(root, 'less/themes', theme), raw);
	const modes = { light: block(css, ':root,\n[data-theme="light"]'), dark: block(css, '[data-theme="dark"]') };
	for (const [mode, tokens] of Object.entries(modes)) {
		if (!tokens) continue;
		const results = check(tokens);
		const bad = results.filter((r) => !r.ok);
		failures += bad.length;
		const rows = showAll ? results : bad;
		console.log(`\n${theme} - ${mode}: ${results.length - bad.length}/${results.length} pass`);
		if (!rows.length) continue;
		console.log('| Pair | Tokens | Colours | Ratio | Min | |');
		console.log('|---|---|---|---:|---:|---|');
		for (const r of rows) {
			if (r.error) {
				console.log(`| ${r.label} | ${r.f} / ${r.b} | | | ${r.min} | ${r.error} |`);
				continue;
			}
			console.log(`| ${r.label} | ${r.f} / ${r.b} | ${r.fg} on ${r.bg} | ${r.r.toFixed(2)} | ${r.min} | ${r.ok ? 'pass' : 'FAIL'} |`);
		}
	}
}

if (failures) {
	console.error(`\n${failures} pair(s) below the WCAG 2.2 AA minimum.`);
	process.exit(1);
}
console.log('\nAll pairs meet WCAG 2.2 AA.');
