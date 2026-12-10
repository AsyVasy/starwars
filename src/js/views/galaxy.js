import { $, $$, esc, hash, rng, clamp, compact, num, fmt } from '../util';
import { resolve, get } from '../data';
import { tr, nameOf, filmLabel } from '../i18n';
import { planetColor, drawPlanet } from '../planet';
import { chip, href, sectionTitle } from '../components';

const WORLD = 1000;
const ARMS = 4;
const TWIST = 3.4;

function gauss(r) {
	return (r() + r() + r() - 1.5) / 1.5;
}

/** Position déterministe d'une planète sur un bras spiral. */
function place(p) {
	const r = rng(hash(p._name + 'orbit'));
	const arm = Math.floor(r() * ARMS);
	const t = 0.16 + r() * 0.8;
	const a = (arm / ARMS) * Math.PI * 2 + t * TWIST + gauss(r) * 0.22;
	const d = t * WORLD + gauss(r) * 30;
	return { x: Math.cos(a) * d, y: Math.sin(a) * d };
}

function makeDust() {
	const r = rng(7);
	const dust = [];
	for (let i = 0; i < 7000; i++) {
		const arm = i % ARMS;
		const t = Math.pow(r(), 0.75);
		const spread = 0.38 * (1 - t * 0.45);
		const a = (arm / ARMS) * Math.PI * 2 + t * TWIST + gauss(r) * spread;
		const d = t * WORLD * 1.08 + gauss(r) * 50;
		const warm = 1 - t;
		dust.push({
			x: Math.cos(a) * d,
			y: Math.sin(a) * d,
			s: r() * 1.4 + 0.3,
			c: warm > 0.55 ? `255,${200 + r() * 40 | 0},${150 + r() * 60 | 0}` : `${150 + r() * 60 | 0},${180 + r() * 50 | 0},255`,
			a: 0.15 + r() * 0.5 * (0.4 + warm * 0.6),
		});
	}
	return dust;
}

export default function galaxy(root, db, { a: focusId }) {
	root.dataset.title = 'Carte galactique';
	const planets = db.planets.filter((p) => p._name !== 'unknown').map((p) => ({ p, ...place(p), color: planetColor(p), d: num(p.diameter) || 0 }));

	root.innerHTML = `
	<section class="page">
		${sectionTitle('Carte interactive', 'La galaxie, planète par planète', 'Chaque monde est placé sur un bras spiral et coloré selon son climat. Choisis un film pour suivre son trajet.')}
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
			<p class="gx-help">Glisser pour se déplacer · molette ou boutons pour zoomer · clic sur une planète pour l’inspecter</p>
		</div>
	</section>`;

	const wrap = $('.galaxy', root);
	const cv = $('#gx', root);
	const ctx = cv.getContext('2d');
	const cardEl = $('#gx-card', root);
	const dust = makeDust();
	const cam = { x: 0, y: 0, z: 1 };
	let W = 0, H = 0, dpr = 1, base = 1, hover = null, selected = null, film = null, path = [], raf, alive = true;

	const resize = () => {
		dpr = Math.min(devicePixelRatio || 1, 2);
		W = wrap.clientWidth;
		H = wrap.clientHeight;
		cv.width = W * dpr;
		cv.height = H * dpr;
		cv.style.width = W + 'px';
		cv.style.height = H + 'px';
		base = Math.min(W, H) / (WORLD * 2.25);
	};
	const toScreen = (x, y) => [W / 2 + (x - cam.x) * base * cam.z, H / 2 + (y - cam.y) * base * cam.z];
	const toWorld = (sx, sy) => [(sx - W / 2) / (base * cam.z) + cam.x, (sy - H / 2) / (base * cam.z) + cam.y];
	const radius = (pl) => (3 + clamp(pl.d / 16000, 0, 1) * 5) * Math.sqrt(cam.z);

	const inFilm = (pl) => !film || pl.p.films.includes(film.url);

	const draw = (now) => {
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);

		const [cx, cy] = toScreen(0, 0);
		const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, WORLD * 0.45 * base * cam.z);
		g.addColorStop(0, 'rgba(255,220,170,0.55)');
		g.addColorStop(0.25, 'rgba(255,170,120,0.18)');
		g.addColorStop(1, 'rgba(80,100,255,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, W, H);

		for (const s of dust) {
			const [x, y] = toScreen(s.x, s.y);
			if (x < -2 || y < -2 || x > W + 2 || y > H + 2) continue;
			ctx.fillStyle = `rgba(${s.c},${s.a})`;
			const sz = s.s * Math.min(2, Math.sqrt(cam.z));
			ctx.fillRect(x, y, sz, sz);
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
			const showLabel = pl === hover || pl === selected || (film && on) || cam.z > 1.7 || (cam.z >= 0.99 && pl.p.films.length > 1);
			if (showLabel && on) {
				ctx.fillStyle = 'rgba(0,0,0,0.6)';
				ctx.fillText(nameOf(pl.p), x + r + 7, y + 1);
				ctx.fillStyle = pl === selected ? '#6fe3ff' : 'rgba(225,235,255,0.92)';
				ctx.fillText(nameOf(pl.p), x + r + 6, y);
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
		if (drag && drag.moved < 5) select(pick(e.clientX - rect.left, e.clientY - rect.top));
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
			cam.z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), 0.6, 9);
			const [nx, ny] = toWorld(sx, sy);
			cam.x += wx - nx;
			cam.y += wy - ny;
		},
		{ passive: false }
	);
	$$('.gx-zoom button', root).forEach((b) =>
		b.addEventListener('click', () => {
			const z = b.dataset.z;
			if (z === 'reset') animateTo(0, 0, 1);
			else animateTo(cam.x, cam.y, clamp(cam.z * (z === 'in' ? 1.6 : 1 / 1.6), 0.6, 9));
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
				const z = clamp(Math.min((W * 0.5) / (spanX * base || 1), (H * 0.55) / (spanY * base || 1)), 0.8, 4);
				animateTo((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, z);
			}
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
			animateTo(pl.x, pl.y, 3);
		}
	}

	return () => {
		alive = false;
		cancelAnimationFrame(raf);
		ro.disconnect();
		if (stopMini) stopMini();
	};
}
