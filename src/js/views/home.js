import { $$, esc, countUp } from '../util';
import { TYPES, TYPE_ORDER, STATS, statValue, statText, nameOf } from '../i18n';
import { visual, hydrate, href, sectionTitle } from '../components';

function record(db, type, k, dir = 1) {
	const s = STATS[type].find((x) => x.k === k);
	let best = null, bv = null;
	for (const e of db[type]) {
		const v = statValue(e, s);
		if (v == null) continue;
		if (bv == null || v * dir > bv * dir) {
			best = e;
			bv = v;
		}
	}
	return best && { e: best, value: statText(best, s) };
}

const RECORDS = [
	['people', 'height', 1, 'Le plus grand'],
	['people', 'height', -1, 'Le plus petit'],
	['people', 'films', 1, 'Le plus présent à l’écran'],
	['planets', 'population', 1, 'La planète la plus peuplée'],
	['planets', 'diameter', 1, 'La plus grande planète'],
	['starships', 'length', 1, 'Le plus long vaisseau'],
	['starships', 'MGLT', 1, 'Le plus rapide en subluminique'],
	['starships', 'cost_in_credits', 1, 'Le plus cher'],
	['species', 'average_lifespan', 1, 'L’espèce la plus longévive'],
];

const MODULES = [
	['#/galaxie', 'Carte galactique', 'Les planètes à leur position officielle, parmi plus de 5 000 systèmes. Suis le trajet de chaque film d’un monde à l’autre.', '<circle cx="24" cy="24" r="4"/><path d="M24 6c10 0 18 8 18 18M24 42C14 42 6 34 6 24M10 12c6-4 16-4 22 2M38 36c-6 4-16 4-22-2"/>'],
	['#/echelle', 'À l’échelle', 'Des 66 cm de Yoda aux 120 km d’une station de combat : tous les gabarits, comparés.', '<path d="M4 34h40M8 34V24M16 34V18M24 34V10M32 34V20M40 34V28"/>'],
	['#/chronologie', 'Chronologie', 'Ordre de sortie contre ordre de l’histoire, et qui apparaît dans quel épisode.', '<circle cx="8" cy="24" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="40" cy="24" r="3"/><path d="M11 24h10M27 24h10M8 12v6M24 30v6M40 12v6"/>'],
];

export default function home(root, db) {
	const candidates = db.planets.filter((p) => +p.diameter > 0 && p.films.length);
	const day = Math.floor(Date.now() / 86400000);
	const featured = candidates[day % candidates.length];

	root.innerHTML = `
	<section class="hero page">
		<div class="hero-text">
			<p class="kicker">Terminal d’archives · accès public</p>
			<h1 class="display">Toute une galaxie,<br/><span class="grad">en données.</span></h1>
			<p class="lead">${db.people.length} personnages, ${db.planets.length} planètes, ${db.starships.length} vaisseaux et ${db.films.length} films, reliés entre eux. Explore les fiches, survole la carte galactique, ou compare les vaisseaux à l’échelle.</p>
			<form class="hero-search" role="search" onsubmit="return false">
				<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
				<input id="hero-search" type="search" placeholder="Chercher un personnage, une planète, un vaisseau…" aria-label="Rechercher dans les archives" autocomplete="off" />
				<kbd>/</kbd>
			</form>
			<div class="hero-cta">
				<a class="btn primary" href="#/explorer/people">Ouvrir les archives</a>
				<a class="btn" href="#/galaxie">Voir la carte galactique</a>
			</div>
		</div>
		<a class="hero-planet" href="${href(featured)}">
			<div class="orbit"></div>
			${visual(featured, 340, { spin: true })}
			<span class="hero-planet-label"><small>Planète du jour</small>${esc(nameOf(featured))}</span>
		</a>
	</section>

	<section class="page">
		<div class="counters">
			${TYPE_ORDER.map(
				(t) => `<a class="counter t-${t}" href="#/explorer/${t}">
					<span class="counter-glyph">${TYPES[t].glyph}</span>
					<strong data-count="${db[t].length}">0</strong>
					<span>${TYPES[t].label}</span>
				</a>`
			).join('')}
		</div>
	</section>

	<section class="page">
		${sectionTitle('Records', 'Les extrêmes de la galaxie', 'Calculés en direct à partir des archives.')}
		<div class="records">
			${RECORDS.map(([type, k, dir, label]) => {
				const r = record(db, type, k, dir);
				if (!r) return '';
				return `<a class="record t-${type}" href="${href(r.e)}">
					<div class="record-visual">${visual(r.e, 64, { eager: true })}</div>
					<div>
						<span class="record-label">${label}</span>
						<strong>${esc(nameOf(r.e))}</strong>
						<span class="record-value">${r.value}</span>
					</div>
				</a>`;
			}).join('')}
		</div>
	</section>

	<section class="page">
		${sectionTitle('Modules', 'D’autres façons de lire les données')}
		<div class="modules">
			${MODULES.map(
				([url, title, text, icon]) => `<a class="module" href="${url}">
					<svg viewBox="0 0 48 48" aria-hidden="true">${icon}</svg>
					<h3>${title}</h3>
					<p>${text}</p>
					<span class="arrow">Ouvrir →</span>
				</a>`
			).join('')}
		</div>
	</section>`;

	$$('[data-count]', root).forEach((el) => countUp(el, +el.dataset.count));
	return hydrate(root, db);
}
