// Visuels procéduraux en SVG : insignes pour les êtres vivants,
// plans techniques pour les vaisseaux et véhicules.
import { hash, rng, num, fmt } from './util';

/** Insigne holographique unique, dérivé du nom. */
export function emblem(entity, size = 96) {
	const seed = hash(entity._name);
	const r = rng(seed);
	const hue = Math.floor(r() * 360);
	const fold = 3 + Math.floor(r() * 6);
	const c1 = `hsl(${hue} 90% 66%)`;
	const c2 = `hsl(${(hue + 40 + r() * 80) % 360} 90% 62%)`;
	const id = `g${seed.toString(36)}`;
	const parts = [];

	const ring = 40 + r() * 6;
	parts.push(`<circle cx="50" cy="50" r="${ring}" fill="none" stroke="${c1}" stroke-opacity=".55" stroke-width="1.2"/>`);
	if (r() > 0.4) parts.push(`<circle cx="50" cy="50" r="${ring - 5}" fill="none" stroke="${c1}" stroke-opacity=".3" stroke-dasharray="${1 + r() * 4} ${2 + r() * 5}"/>`);

	const petal = () => {
		const a = 8 + r() * 26, b = 14 + r() * 22, w = 3 + r() * 9;
		return `M50 ${50 - a} L${50 + w} ${50 - a - b * 0.5} L50 ${50 - a - b} L${50 - w} ${50 - a - b * 0.5}Z`;
	};
	const p1 = petal();
	const p2 = r() > 0.35 ? petal() : null;
	for (let i = 0; i < fold; i++) {
		const rot = (360 / fold) * i;
		parts.push(`<path d="${p1}" transform="rotate(${rot} 50 50)" fill="url(#${id})" fill-opacity=".85"/>`);
		if (p2) parts.push(`<path d="${p2}" transform="rotate(${rot + 180 / fold} 50 50)" fill="none" stroke="${c2}" stroke-width="1.1"/>`);
	}
	const core = 5 + r() * 8;
	parts.push(`<circle cx="50" cy="50" r="${core}" fill="#05070d" stroke="${c2}" stroke-width="1.5"/>`);
	parts.push(`<circle cx="50" cy="50" r="${core * 0.35}" fill="${c1}"/>`);

	return `<svg class="emblem" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
		<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
		${parts.join('')}
	</svg>`;
}

/** Silhouette vue de dessus, symétrique, générée à partir du nom et de la classe. */
function hull(entity) {
	const r = rng(hash(entity._name + 'hull'));
	const cls = String(entity.starship_class || entity.vehicle_class || '').toLowerCase();
	const big = /destroyer|dreadnought|cruiser|battlestation|capital|frigate|control/.test(cls);
	const fighter = /fighter|bomber|interceptor/.test(cls);
	const walker = /walker/.test(cls);
	const round = /battlestation/.test(cls);

	if (round) return { round: true };

	// profil : demi-largeur à chaque station le long de l'axe (0 = nez, 1 = poupe)
	const stations = 9;
	const pts = [];
	for (let i = 0; i <= stations; i++) {
		const t = i / stations;
		let w;
		if (big) w = 0.04 + t * 0.42 * (0.85 + r() * 0.3); // coin de destroyer
		else w = 0.08 + Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.85) * (0.14 + r() * 0.12);
		if (walker) w = 0.16 + r() * 0.08;
		pts.push([t, w]);
	}
	const wings = [];
	if (fighter || (!big && r() > 0.55)) {
		const at = 0.45 + r() * 0.3;
		const span = 0.34 + r() * 0.12;
		const sweep = (r() - 0.3) * 0.25;
		wings.push({ at, span, sweep, chord: 0.12 + r() * 0.12 });
	}
	return { pts, wings, notch: big ? 0 : r() > 0.6 ? 0.08 : 0 };
}

/**
 * Plan technique : silhouette + cote de longueur. `w`/`h` = taille du viewBox.
 */
export function blueprint(entity, { w = 320, h = 160, label = true } = {}) {
	const H = hull(entity);
	const len = num(entity.length);
	const pad = 28;
	const L = w - pad * 2;
	const cy = h / 2 - (label ? 8 : 0);
	const scaleY = h * 0.85;
	let shape;

	if (H.round) {
		const rad = Math.min(L, h) * 0.36;
		const cx = w / 2;
		shape = `<circle cx="${cx}" cy="${cy}" r="${rad}" class="bp-hull"/>
			<line x1="${cx - rad}" y1="${cy}" x2="${cx + rad}" y2="${cy}" class="bp-detail"/>
			<circle cx="${cx - rad * 0.35}" cy="${cy - rad * 0.4}" r="${rad * 0.18}" class="bp-detail"/>`;
	} else {
		const top = H.pts.map(([t, hw]) => [pad + t * L, cy - hw * scaleY * 0.5]);
		const bot = H.pts.map(([t, hw]) => [pad + t * L, cy + hw * scaleY * 0.5]).reverse();
		const d = 'M' + [...top, ...bot].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L') + 'Z';
		shape = `<path d="${d}" class="bp-hull"/>`;
		for (const wg of H.wings) {
			const x0 = pad + wg.at * L;
			const x1 = x0 + wg.chord * L;
			const tipX = x0 + wg.sweep * L;
			const yw = wg.span * scaleY;
			shape += `<path d="M${x0} ${cy} L${tipX} ${cy - yw} L${tipX + wg.chord * L * 0.5} ${cy - yw} L${x1} ${cy}Z" class="bp-hull"/>`;
			shape += `<path d="M${x0} ${cy} L${tipX} ${cy + yw} L${tipX + wg.chord * L * 0.5} ${cy + yw} L${x1} ${cy}Z" class="bp-hull"/>`;
		}
		shape += `<line x1="${pad + L * 0.06}" y1="${cy}" x2="${pad + L * 0.94}" y2="${cy}" class="bp-detail"/>`;
		shape += `<circle cx="${pad + L * 0.22}" cy="${cy}" r="${Math.max(2, scaleY * 0.03)}" class="bp-detail"/>`;
	}

	const dim = label
		? `<g class="bp-dim">
			<line x1="${pad}" y1="${h - 14}" x2="${w - pad}" y2="${h - 14}"/>
			<line x1="${pad}" y1="${h - 19}" x2="${pad}" y2="${h - 9}"/>
			<line x1="${w - pad}" y1="${h - 19}" x2="${w - pad}" y2="${h - 9}"/>
			<text x="${w / 2}" y="${h - 18}" text-anchor="middle">${len != null ? fmt(len) + ' m' : 'longueur inconnue'}</text>
		</g>`
		: '';

	return `<svg class="blueprint" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${shape}${dim}</svg>`;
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
