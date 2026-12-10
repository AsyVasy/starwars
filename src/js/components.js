// Fragments d'interface réutilisés par plusieurs vues.
import { esc, $$ } from './util';
import { TYPES, nameOf } from './i18n';
import { monogram, gauge, filmGlyph } from './glyphs';
import { drawPlanet, lazyPlanet, planetColor } from './planet';
import IMAGES from '../data/images.json';

/** Image Wookieepedia d'une entité, si elle existe. */
export const imageOf = (e) => IMAGES.images[e._key] || null;
export const imageSource = (e) => {
	const im = imageOf(e);
	return im ? `https://starwars.fandom.com/wiki/${encodeURIComponent(im.page.replace(/ /g, '_'))}` : null;
};

// Photo affichée depuis Wookieepedia ; si elle ne charge pas, on retombe sur le visuel neutre.
function photo(e, fallback) {
	const im = imageOf(e);
	const kind = e._type === 'people' || e._type === 'species' ? 'portrait' : 'craft';
	return `<span class="photo ${kind}"><img src="${esc(im.src)}" alt="${esc(nameOf(e))}" loading="lazy" decoding="async" referrerpolicy="origin" onerror="this.parentNode.classList.add('broken')"><span class="photo-fallback">${fallback}</span></span>`;
}

export const href = (e) => `#/${e._type}/${e._id}`;

/** Visuel d'une entité. Les planètes sont des canvas dessinés ensuite par `hydrate`. */
export function visual(e, size = 96, { spin = false, eager = false, plain = false } = {}) {
	if (!plain && e._type !== 'planets' && e._type !== 'films' && imageOf(e)) return photo(e, visual(e, size, { plain: true }));
	switch (e._type) {
		case 'planets':
			return `<canvas class="planet-cv" data-key="${e._key}" data-size="${size}" ${spin ? 'data-spin' : ''} ${eager ? 'data-eager' : ''} style="width:${size}px;height:${size}px" role="img" aria-label="${esc(nameOf(e))}"></canvas>`;
		case 'starships':
		case 'vehicles':
			return gauge(e, { w: size * 2.6, h: size });
		case 'films':
			return filmGlyph(e, size);
		default:
			return monogram(e, size);
	}
}

/** Dessine les planètes présentes dans `root`. Renvoie une fonction d'arrêt. */
export function hydrate(root, db) {
	const stops = [];
	for (const cv of $$('canvas.planet-cv', root)) {
		const p = db.byKey.get(cv.dataset.key);
		if (!p) continue;
		const css = +cv.dataset.size;
		const px = Math.min(Math.round(css * Math.min(window.devicePixelRatio || 1, 2)), 360);
		if (cv.hasAttribute('data-spin')) stops.push(drawPlanet(cv, p, { size: px, spin: true, texture: 256 }));
		else if (cv.hasAttribute('data-eager')) drawPlanet(cv, p, { size: px, texture: 128 });
		else lazyPlanet(cv, p, px);
	}
	return () => stops.forEach((s) => s());
}

/** Pastille cliquable vers une entité liée. */
export function chip(e) {
	let dot = '';
	if (e._type === 'planets') {
		const [r, g, b] = planetColor(e);
		dot = `<i class="dot" style="background:rgb(${r},${g},${b})"></i>`;
	} else dot = `<i class="glyph">${TYPES[e._type].glyph}</i>`;
	return `<a class="chip t-${e._type}" href="${href(e)}">${dot}${esc(nameOf(e))}</a>`;
}

/** Carte d'entité pour les grilles. */
export function card(e, extra = '') {
	return `<a class="card t-${e._type}" href="${href(e)}" data-key="${e._key}">
		<div class="card-visual${imageOf(e) ? ' has-photo' : ''}">${visual(e, e._type === 'starships' || e._type === 'vehicles' ? 64 : 88)}</div>
		<div class="card-body">
			<span class="card-type">${TYPES[e._type].single}</span>
			<strong class="card-name">${esc(nameOf(e))}</strong>
			${extra ? `<span class="card-extra">${extra}</span>` : ''}
		</div>
	</a>`;
}

export function sectionTitle(kicker, title, lead = '') {
	return `<header class="section-head">
		<span class="kicker">${kicker}</span>
		<h2>${title}</h2>
		${lead ? `<p class="lead">${lead}</p>` : ''}
	</header>`;
}
