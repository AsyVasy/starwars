// Visuels en SVG construits uniquement à partir des données :
// initiales pour les êtres vivants, jauge de longueur pour les engins,
// numéro d'épisode pour les films.
import { num, fmt } from './util';

/** Initiales du nom dans un cercle (aucun motif inventé). */
export function monogram(entity, size = 96) {
	const words = String(entity._name).replace(/[()]/g, '').split(/[\s-]+/).filter(Boolean);
	const initials = (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2)).toUpperCase();
	return `<svg class="monogram" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
		<circle cx="50" cy="50" r="44" class="mg-ring"/>
		<text x="50" y="61" text-anchor="middle" class="mg-text">${initials}</text>
	</svg>`;
}

// Échelle logarithmique commune à tous les engins : de 1 m à 200 km.
const LOG_MIN = 0, LOG_MAX = Math.log10(200000);
const TICKS = [
	[1, '1 m'],
	[10, '10 m'],
	[100, '100 m'],
	[1000, '1 km'],
	[10000, '10 km'],
	[100000, '100 km'],
];
const pos = (m) => (Math.log10(Math.max(1, m)) - LOG_MIN) / (LOG_MAX - LOG_MIN);

/**
 * Jauge de longueur : la barre s'arrête à la longueur réelle de l'engin,
 * sur une règle graduée de 1 m à 200 km.
 */
export function gauge(entity, { w = 320, h = 120 } = {}) {
	const len = num(entity.length);
	const ticksText = h >= 100; // graduations lisibles seulement en grand
	const pad = 16;
	const L = w - pad * 2;
	const y = h * (ticksText ? 0.36 : 0.38);
	const barH = Math.max(6, h * 0.1);
	const fl = Math.max(9, h * 0.075);
	const fv = Math.max(13, h * 0.13);
	const x = (m) => pad + pos(m) * L;
	const ticks = TICKS.map(
		([m, t]) => `<line x1="${x(m)}" x2="${x(m)}" y1="${y - barH}" y2="${y + barH}" class="gg-tick"/>
		${ticksText ? `<text x="${x(m)}" y="${y + barH + fl + 6}" text-anchor="middle" class="gg-lbl" font-size="${fl}">${t}</text>` : ''}`
	);
	const bar =
		len != null
			? `<rect x="${pad}" y="${y - barH / 2}" width="${Math.max(2, x(len) - pad)}" height="${barH}" rx="${barH / 2}" class="gg-bar"/>
			   <circle cx="${x(len)}" cy="${y}" r="${barH * 0.8}" class="gg-dot"/>`
			: '';
	const value = `<text x="${w / 2}" y="${h - fv * 0.5}" text-anchor="middle" class="gg-val" font-size="${fv}">${len != null ? fmt(len) + ' m' : 'Longueur non renseignée'}</text>`;
	return `<svg class="gauge" viewBox="0 0 ${w} ${h}" aria-hidden="true">
		<line x1="${pad}" x2="${w - pad}" y1="${y}" y2="${y}" class="gg-axis"/>
		${ticks.join('')}${bar}${value}
	</svg>`;
}

/** Grand numéro d'épisode pour les films. */
export function filmGlyph(film, size = 96) {
	const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'][film.episode_id] || '?';
	return `<svg class="film-glyph" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
		<circle cx="50" cy="50" r="44" fill="none" class="fg-ring"/>
		<circle cx="50" cy="50" r="38" fill="none" class="fg-ring2"/>
		<text x="50" y="62" text-anchor="middle" class="fg-num">${roman}</text>
	</svg>`;
}
