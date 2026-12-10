import { $, $$, esc, clamp, compact, num, fmt } from '../util';
import { resolve, get } from '../data';
import { tr, nameOf, filmLabel, regionFr } from '../i18n';
import { planetColor, drawPlanet } from '../planet';
import { chip, href, sectionTitle } from '../components';
import GALAXY from '../../data/galaxy.json';

// Couleur de chaque région galactique (du centre vers la périphérie).
const REGION_COLORS = {
	'Deep Core': '255,214,140',
	Core: '255,190,120',
	Colonies: '255,150,120',
	'Inner Rim Territories': '240,130,180',
	'Expansion Region': '190,140,255',
	'Mid Rim Territories': '120,160,255',
	'Outer Rim Territories': '100,220,230',
	'Wild Space': '150,165,190',
	'Hutt Space': '200,220,110',
};
const regionColor = (r) => REGION_COLORS[r] || '150,160,180';

// Emprise de la grille officielle (colonne C = 0).
const SYS = GALAXY.systems;
const MIN_X = Math.floor(Math.min(...SYS.map((s) => s[0])));
const MAX_X = Math.ceil(Math.max(...SYS.map((s) => s[0])));
const MIN_Y = Math.floor(Math.min(...SYS.map((s) => s[1])));
const MAX_Y = Math.ceil(Math.max(...SYS.map((s) => s[1])));
const CENTER = (() => {
	const deep = SYS.filter((s) => GALAXY.regions[s[2]] === 'Deep Core');
	return [deep.reduce((a, s) => a + s[0], 0) / deep.length, deep.reduce((a, s) => a + s[1], 0) / deep.length];
})();
const colLetter = (x) => String.fromCharCode(67 + x);

export default function galaxy(root, db, { a: focusId }) {
	root.dataset.title = 'Carte galactique';
	const planets = [];
	for (const p of db.planets) {
		const g = GALAXY.planets[p._name];
		if (!g) continue;
		const [x, y] = g.pos;
		planets.push({ p, x, y, g, color: planetColor(p), d: num(p.diameter) || 0 });
	}
	// Planètes aux coordonnées identiques dans la source (ex. Kashyyyk et Trandosha) :
	// elles restent superposées, avec une étiquette commune.
	for (const pl of planets) pl.group = planets.filter((o) => o.x === pl.x && o.y === pl.y);
	const labelOf = (pl) => pl.group.map((o) => nameOf(o.p)).join(' / ');
	const regionsShown = Object.keys(REGION_COLORS);
	let focusRegion = null;

	root.innerHTML = `
	<section class="page">
		${sectionTitle('Carte interactive', 'La galaxie, planète par planète', `Chaque planète est à sa position officielle sur la grille de la galaxie. Les ${SYS.length.toLocaleString('fr-FR')} points sont tous les systèmes répertoriés, colorés par région. Choisis un film pour suivre son trajet.`)}
		<div class="galaxy">
			<canvas id="gx" aria-label="Carte galactique interactive"></canvas>
			<div class="gx-films" role="group" aria-label="Filtrer par film">
				<button class="pill active" data-film="">Toutes</button>
				${db.films.map((f) => `<button class="pill" data-film="${f._key}" title="${esc(f.title)}">${filmLabel(f).replace('Épisode ', 'Ép. ')}</button>`).join('')}
			</div>
			<div class="gx-zoom">
				<button data-z="in" aria-label="Zoomer">+</button>
				<button data-z="out" aria-label="Dézoomer">−</button>
				<button data-z="reset" aria-label="Recentrer">⟲</button>
			</div>
			<aside class="gx-card" id="gx-card" hidden></aside>
			<ul class="gx-legend" aria-label="Régions">
				${regionsShown.map((r) => `<li><button data-region="${r}"><i style="background:rgb(${regionColor(r)})"></i>${regionFr(r)}</button></li>`).join('')}
			</ul>
			<p class="gx-help">Glisser pour se déplacer · molette ou boutons pour zoomer · clic sur une planète pour l’inspecter</p>
		</div>
		<p class="source">Coordonnées : grille de l’atlas de référence de la galaxie, compilée par le <a href="https://github.com/parzivail/SWGalacticMap" target="_blank" rel="noopener">Star Wars Galactic Map Project</a> à partir de Wookieepedia.</p>
	</section>`;

	const wrap = $('.galaxy', root);
	const cv = $('#gx', root);
	const ctx = cv.getContext('2d');
	const cardEl = $('#gx-card', root);
	const HOME = { x: (MIN_X + MAX_X) / 2, y: (MIN_Y + MAX_Y) / 2 };
	const cam = { x: HOME.x, y: HOME.y, z: 1 };
	let W = 0, H = 0, dpr = 1, base = 1, hover = null, selected = null, film = null, path = [], raf, alive = true;

	const resize = () => {
		dpr = Math.min(devicePixelRatio || 1, 2);
		W = wrap.clientWidth;
		H = wrap.clientHeight;
		cv.width = W * dpr;
		cv.height = H * dpr;
		cv.style.width = W + 'px';
		cv.style.height = H + 'px';
		base = Math.min(W / (MAX_X - MIN_X + 1.2), H / (MAX_Y - MIN_Y + 1.2));
	};
	const toScreen = (x, y) => [W / 2 + (x - cam.x) * base * cam.z, H / 2 + (y - cam.y) * base * cam.z];
	const toWorld = (sx, sy) => [(sx - W / 2) / (base * cam.z) + cam.x, (sy - H / 2) / (base * cam.z) + cam.y];
	const radius = (pl) => (2.5 + clamp(pl.d / 16000, 0, 1) * 4) * Math.min(2.2, Math.sqrt(cam.z));

	const inFilm = (pl) => !film || pl.p.films.includes(film.url);

	const draw = (now) => {
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);

		const [cx, cy] = toScreen(CENTER[0], CENTER[1]);
		const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 6 * base * cam.z);
		g.addColorStop(0, 'rgba(255,220,170,0.35)');
		g.addColorStop(0.35, 'rgba(255,170,120,0.1)');
		g.addColorStop(1, 'rgba(80,100,255,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, W, H);

		// grille officielle
		ctx.strokeStyle = 'rgba(140,200,255,0.07)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (let x = MIN_X; x <= MAX_X; x++) {
			const [sx] = toScreen(x, 0);
			ctx.moveTo(sx, 0);
			ctx.lineTo(sx, H);
		}
		for (let y = MIN_Y; y <= MAX_Y; y++) {
			const [, sy] = toScreen(0, y);
			ctx.moveTo(0, sy);
			ctx.lineTo(W, sy);
		}
		ctx.stroke();
		ctx.font = '500 11px JetBrains Mono, monospace';
		ctx.fillStyle = 'rgba(160,190,230,0.45)';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'alphabetic';
		for (let x = MIN_X; x < MAX_X; x++) {
			const [sx] = toScreen(x + 0.5, 0);
			if (sx > 0 && sx < W) ctx.fillText(colLetter(x), sx, H - 30);
		}
		ctx.textAlign = 'right';
		ctx.textBaseline = 'middle';
		for (let y = MIN_Y; y < MAX_Y; y++) {
			const [, sy] = toScreen(0, y + 0.5);
			if (sy > 150 && sy < H - 40) ctx.fillText(String(y), W - 62, sy);
		}

		// tous les systèmes connus, colorés par région
		const dot = Math.max(1.5, Math.min(3, cam.z * 1.1));
		for (const s of SYS) {
			const [x, y] = toScreen(s[0], s[1]);
			if (x < -2 || y < -2 || x > W + 2 || y > H + 2) continue;
			const r = GALAXY.regions[s[2]];
			ctx.fillStyle = `rgba(${regionColor(r)},${focusRegion && focusRegion !== r ? 0.06 : 0.55})`;
			ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
		}

		// trajet du film sélectionné
		if (path.length > 1) {
			ctx.save();
			ctx.strokeStyle = 'rgba(255,196,90,0.75)';
			ctx.lineWidth = 1.5;
			ctx.setLineDash([6, 6]);
			ctx.lineDashOffset = -((now / 40) % 12);
			ctx.beginPath();
			path.forEach((pl, i) => {
				const [x, y] = toScreen(pl.x, pl.y);
				i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
			});
			ctx.stroke();
			ctx.restore();
		}

		ctx.font = '600 12px Rajdhani, sans-serif';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
		for (const pl of planets) {
			const [x, y] = toScreen(pl.x, pl.y);
			if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
			const on = inFilm(pl);
			const r = radius(pl);
			const [cr, cg, cb] = pl.color;
			ctx.globalAlpha = on ? 1 : 0.18;
			const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
			halo.addColorStop(0, `rgba(${cr},${cg},${cb},0.55)`);
			halo.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
			ctx.fillStyle = halo;
			ctx.beginPath();
			ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
			ctx.fill();
			const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
			body.addColorStop(0, `rgb(${Math.min(255, cr + 70)},${Math.min(255, cg + 70)},${Math.min(255, cb + 70)})`);
			body.addColorStop(1, `rgb(${cr * 0.45 | 0},${cg * 0.45 | 0},${cb * 0.45 | 0})`);
			ctx.fillStyle = body;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.fill();

			if (pl === selected || pl === hover) {
				ctx.strokeStyle = pl === selected ? 'rgba(111,227,255,0.95)' : 'rgba(255,255,255,0.6)';
				ctx.lineWidth = 1.2;
				ctx.beginPath();
				ctx.arc(x, y, r + 5 + (pl === selected ? Math.sin(now / 300) * 2 : 0), 0, Math.PI * 2);
				ctx.stroke();
			}
			const showLabel = pl.group.some((o) => o === hover || o === selected) || (film && on) || cam.z > 1.7 || (cam.z >= 0.99 && pl.p.films.length > 1);
			if (showLabel && on && pl.group[0] === pl) {
				const txt = labelOf(pl);
				ctx.fillStyle = 'rgba(0,0,0,0.6)';
				ctx.fillText(txt, x + r + 7, y + 1);
				ctx.fillStyle = pl.group.includes(selected) ? '#6fe3ff' : 'rgba(225,235,255,0.92)';
				ctx.fillText(txt, x + r + 6, y);
			}
		}
		ctx.globalAlpha = 1;
		if (alive) raf = requestAnimationFrame(draw);
	};

	const pick = (sx, sy) => {
		let best = null, bd = 16;
		for (const pl of planets) {
			if (!inFilm(pl)) continue;
			const [x, y] = toScreen(pl.x, pl.y);
			const d = Math.hypot(x - sx, y - sy) - radius(pl);
			if (d < bd) {
				bd = d;
				best = pl;
			}
		}
		return best;
	};

	let stopMini = null;
	const select = (pl) => {
		selected = pl;
		if (stopMini) stopMini();
		if (!pl) {
			cardEl.hidden = true;
			return;
		}
		const p = pl.p;
		const films = resolve(db, p.films);
		cardEl.hidden = false;
		cardEl.innerHTML = `
			<button class="gx-close" aria-label="Fermer">×</button>
			<canvas class="gx-mini"></canvas>
			<h3>${esc(nameOf(p))}</h3>
			<p class="muted">${esc(tr(p.climate))} · ${esc(tr(p.terrain))}</p>
			${pl.group.length > 1 ? `<p class="muted small-note">Même position que ${pl.group.filter((o) => o !== pl).map((o) => esc(nameOf(o.p))).join(', ')} dans la source. Clique à nouveau sur le point pour passer de l’une à l’autre.</p>` : ''}
			<p class="gx-coord"><b>${pl.g.coord}</b> ${regionFr(pl.g.region)}${pl.g.sector ? ` · secteur ${esc(pl.g.sector.replace(/ Sector$/, ''))}` : ''}</p>
			<dl class="info compact">
				<div><dt>Diamètre</dt><dd>${pl.d ? fmt(pl.d) + " km" : 'Inconnu'}</dd></div>
				<div><dt>Population</dt><dd>${num(p.population) ? compact(num(p.population)) : 'Inconnue'}</dd></div>
				<div><dt>Résidents connus</dt><dd>${p.residents.length}</dd></div>
			</dl>
			${films.length ? `<div class="chips">${films.map(chip).join('')}</div>` : '<p class="muted">Aucun film recensé.</p>'}
			<a class="btn primary small" href="${href(p)}">Ouvrir la fiche</a>`;
		const mini = $('.gx-mini', cardEl);
		mini.style.width = mini.style.height = '120px';
		stopMini = drawPlanet(mini, p, { size: 240, spin: true });
		$('.gx-close', cardEl).onclick = () => select(null);
	};

	const animateTo = (x, y, z) => {
		const from = { ...cam };
		const t0 = performance.now();
		const step = (now) => {
			const t = clamp((now - t0) / 700, 0, 1);
			const e = 1 - Math.pow(1 - t, 3);
			cam.x = from.x + (x - from.x) * e;
			cam.y = from.y + (y - from.y) * e;
			cam.z = from.z + (z - from.z) * e;
			if (t < 1 && alive) requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	};

	/* ---------- interactions ---------- */

	let drag = null;
	cv.addEventListener('pointerdown', (e) => {
		cv.setPointerCapture(e.pointerId);
		drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: 0 };
	});
	cv.addEventListener('pointermove', (e) => {
		const rect = cv.getBoundingClientRect();
		if (drag) {
			const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
			drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
			cam.x = drag.cx - dx / (base * cam.z);
			cam.y = drag.cy - dy / (base * cam.z);
		}
		hover = pick(e.clientX - rect.left, e.clientY - rect.top);
		cv.style.cursor = hover ? 'pointer' : drag ? 'grabbing' : 'grab';
	});
	cv.addEventListener('pointerup', (e) => {
		const rect = cv.getBoundingClientRect();
		if (drag && drag.moved < 5) {
			let pl = pick(e.clientX - rect.left, e.clientY - rect.top);
			// un second clic sur un point partagé passe à la planète suivante
			if (pl && selected && pl.group.length > 1 && pl.group.includes(selected)) {
				pl = pl.group[(pl.group.indexOf(selected) + 1) % pl.group.length];
			}
			select(pl);
		}
		drag = null;
	});
	cv.addEventListener('dblclick', (e) => {
		const rect = cv.getBoundingClientRect();
		const pl = pick(e.clientX - rect.left, e.clientY - rect.top);
		if (pl) location.hash = href(pl.p);
	});
	cv.addEventListener(
		'wheel',
		(e) => {
			e.preventDefault();
			const rect = cv.getBoundingClientRect();
			const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
			const [wx, wy] = toWorld(sx, sy);
			cam.z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), 0.6, 24);
			const [nx, ny] = toWorld(sx, sy);
			cam.x += wx - nx;
			cam.y += wy - ny;
		},
		{ passive: false }
	);
	$$('.gx-zoom button', root).forEach((b) =>
		b.addEventListener('click', () => {
			const z = b.dataset.z;
			if (z === 'reset') animateTo(HOME.x, HOME.y, 1);
			else animateTo(cam.x, cam.y, clamp(cam.z * (z === 'in' ? 1.6 : 1 / 1.6), 0.6, 24));
		})
	);
	$$('.gx-films .pill', root).forEach((b) =>
		b.addEventListener('click', () => {
			$$('.gx-films .pill', root).forEach((x) => x.classList.toggle('active', x === b));
			film = b.dataset.film ? db.byKey.get(b.dataset.film) : null;
			path = film ? resolve(db, film.planets).map((p) => planets.find((pl) => pl.p === p)).filter(Boolean) : [];
			if (selected && !inFilm(selected)) select(null);
			if (path.length) {
				const xs = path.map((p) => p.x), ys = path.map((p) => p.y);
				const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
				const z = clamp(Math.min((W * 0.5) / (spanX * base || 1), (H * 0.55) / (spanY * base || 1)), 0.8, 8);
				animateTo((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, z);
			}
		})
	);

	$$('.gx-legend button', root).forEach((b) =>
		b.addEventListener('click', () => {
			focusRegion = focusRegion === b.dataset.region ? null : b.dataset.region;
			$$('.gx-legend button', root).forEach((x) => x.classList.toggle('active', x.dataset.region === focusRegion));
		})
	);

	const ro = new ResizeObserver(resize);
	ro.observe(wrap);
	resize();
	raf = requestAnimationFrame(draw);

	if (focusId) {
		const target = get(db, 'planets', focusId);
		const pl = planets.find((x) => x.p === target);
		if (pl) {
			select(pl);
			animateTo(pl.x, pl.y, 4);
		}
	}

	return () => {
		alive = false;
		cancelAnimationFrame(raf);
		ro.disconnect();
		if (stopMini) stopMini();
	};
}
