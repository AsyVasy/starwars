// Petits outils partagés par toutes les vues.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Convertit une valeur SWAPI ("1,600", "unknown", "30-165"…) en nombre, ou null. */
export function num(v) {
	if (v == null) return null;
	// Seuls les nombres simples comptent : une fourchette comme « 30-165 »
	// n'est pas réduite à l'une de ses bornes.
	const s = String(v).replace(/,/g, '').trim();
	return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : null;
}

/** Hash FNV-1a 32 bits : sert de graine pour tout ce qui est procédural. */
export function hash(str) {
	let h = 2166136261;
	for (let i = 0; i < str.length; i++) {
		h ^= str.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function rng(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const nfc = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });
export const fmt = (n) => (n == null ? '—' : nf.format(n));
export const compact = (n) => (n == null ? '—' : n >= 1e4 ? nfc.format(n) : nf.format(n));

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Normalise pour la recherche : minuscules, sans accents. */
export const norm = (s) =>
	String(s ?? '')
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '');

export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Anime un compteur de 0 à sa valeur finale. */
export function countUp(el, target, duration = 1400) {
	if (reducedMotion()) {
		el.textContent = fmt(target);
		return;
	}
	const start = performance.now();
	const step = (now) => {
		const t = clamp((now - start) / duration, 0, 1);
		const eased = 1 - Math.pow(1 - t, 3);
		el.textContent = fmt(Math.round(target * eased));
		if (t < 1) requestAnimationFrame(step);
	};
	requestAnimationFrame(step);
}

/** Rang centile d'une valeur dans une liste (0 à 1). */
export function percentile(values, v) {
	if (v == null || !values.length) return null;
	let below = 0;
	for (const x of values) if (x < v) below++;
	return values.length > 1 ? below / (values.length - 1) : 1;
}
