import { esc, fmt, percentile, num } from '../util';
import { resolve, get, keyOf } from '../data';
import { TYPES, STATS, INFO, RELS, statValue, statText, nameOf, filmLabel, tr, regionFr, unknown } from '../i18n';
import GALAXY from '../../data/galaxy.json';
import LINKS from '../../data/links.json';
import LEGO from '../../data/lego.json';
import { visual, hydrate, chip, href, card, imageOf, imageSource } from '../components';


// Titres originaux des films absents de SWAPI (VII à IX, Rogue One, Solo).
const FILM_TITLES = {
	VII: 'The Force Awakens',
	VIII: 'The Last Jedi',
	IX: 'The Rise of Skywalker',
	RO: 'Rogue One',
	Solo: 'Solo',
};
const ROMAN_EP = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 };
const wikiUrl = (page) => `https://starwars.fandom.com/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}`;

/** Apparitions à l'écran, d'après Wookieepedia (films de toute la saga et séries). */
function screenBlock(db, e) {
	const l = LINKS.links[e._key];
	if (!l || (!l.films.length && !l.series.length)) return '';
	const films = l.films.map((f) => {
		const swapi = ROMAN_EP[f] && db.films.find((x) => x.episode_id === ROMAN_EP[f]);
		if (swapi) return chip(swapi);
		const label = f === 'RO' || f === 'Solo' ? FILM_TITLES[f] : `Épisode ${f} · ${FILM_TITLES[f]}`;
		return `<span class="chip t-films static"><i class="glyph">▶</i>${label}</span>`;
	});
	const series = l.series.map(
		(s) => `<li><strong>${esc(s.name)}</strong><span>${s.episodes} épisode${s.episodes > 1 ? 's' : ''}</span></li>`
	);
	return `<section class="panel wide"><h2 class="panel-title">À l’écran</h2>
		${films.length ? `<div class="rel"><h3>Films <small>${films.length}</small></h3><div class="chips">${films.join('')}</div></div>` : ''}
		${series.length ? `<div class="rel"><h3>Séries <small>${series.length}</small></h3><ul class="series-list">${series.join('')}</ul></div>` : ''}
		<p class="source">Source : <a href="${wikiUrl(l.wiki)}" target="_blank" rel="noopener">Wookieepedia, « ${esc(l.wiki)} » ↗</a>. Apparitions directes, y compris hologrammes, visions et flash-back ; les simples mentions ne sont pas comptées.</p>
	</section>`;
}

/** Sets ou minifigs LEGO liés, d'après Rebrickable. */
function legoBlock(e) {
	const l = LEGO.lego[e._key];
	if (!l) return '';
	const what = l.kind === 'sets' ? 'set' : 'minifig';
	const items = l.items.map(
		(i) => `<a class="lego-item" href="${esc(i.url)}" target="_blank" rel="noopener">
			<span class="lego-img"><img src="${esc(i.img)}" alt="" loading="lazy" decoding="async"></span>
			<span class="lego-name">${esc(i.name)}</span>
			<span class="lego-meta">${i.year ? `${i.year} · ` : ''}n° ${esc(i.num.replace(/-1$/, ''))}</span>
		</a>`
	);
	return `<section class="panel wide"><h2 class="panel-title">En LEGO <small>${l.count} ${what}${l.count > 1 ? 's' : ''}</small></h2>
		<div class="lego-grid">${items.join('')}</div>
		<p class="source">${l.count > l.items.length ? `<a href="${esc(l.search)}" target="_blank" rel="noopener">Voir les ${l.count} ${what}s sur Rebrickable ↗</a> · ` : ''}Source : <a href="https://rebrickable.com" target="_blank" rel="noopener">Rebrickable</a>.</p>
	</section>`;
}

function statBlock(db, e) {
	const stats = STATS[e._type];
	if (!stats.length) return '';
	const rows = stats.map((s) => {
		const v = statValue(e, s);
		const all = db[e._type].map((x) => statValue(x, s)).filter((x) => x != null);
		let p = percentile(all, v);
		if (p != null && s.better === -1) p = 1 - p;
		const pct = p == null ? 0 : Math.round(p * 100);
		const note =
			v == null
				? unknown(e[s.k]) || s.count
					? 'Donnée absente des archives'
					: 'Valeur non comparable aux autres'
				: all.length > 1 && pct === 100
				? 'Record : la meilleure valeur des archives'
				: all.length > 1 && pct === 0
				? 'En dernière position dans les archives'
				: s.better === -1
				? `Plus performant que ${pct} % des ${TYPES[e._type].label.toLowerCase()}`
				: `Au-dessus de ${pct} % des ${TYPES[e._type].label.toLowerCase()}`;
		return `<div class="stat ${v == null ? 'unknown' : ''}">
			<div class="stat-top"><span>${s.label}</span><strong>${statText(e, s)}</strong></div>
			<div class="meter"><i style="--w:${v == null ? 0 : Math.max(3, pct)}%"></i></div>
			<small>${note}</small>
		</div>`;
	});
	return `<section class="panel"><h2 class="panel-title">Profil statistique</h2><div class="stats">${rows.join('')}</div></section>`;
}

function infoBlock(e) {
	const rows = (INFO[e._type] || []).map(([k, label, f]) => `<div><dt>${label}</dt><dd>${esc(f ? f(e[k]) : e[k] || '—')}</dd></div>`);
	const g = e._type === 'planets' && GALAXY.planets[e._name];
	if (g) {
		rows.push(`<div><dt>Région</dt><dd>${esc(regionFr(g.region))}</dd></div>`);
		if (g.sector) rows.push(`<div><dt>Secteur</dt><dd>${esc(g.sector.replace(/ Sector$/, ''))}</dd></div>`);
		rows.push(`<div><dt>Coordonnées</dt><dd><a class="link" href="#/galaxie/${e._id}">${g.coord}</a></dd></div>`);
	}
	return rows.length ? `<section class="panel"><h2 class="panel-title">Fiche</h2><dl class="info">${rows.join('')}</dl></section>` : '';
}

function relBlock(db, e) {
	const groups = RELS[e._type]
		.map(([k, label]) => {
			const items = resolve(db, e[k]);
			if (!items.length) return '';
			return `<div class="rel"><h3>${label} <small>${items.length}</small></h3><div class="chips">${items.map(chip).join('')}</div></div>`;
		})
		.join('');
	return groups ? `<section class="panel wide"><h2 class="panel-title">Connexions</h2>${groups}</section>` : '';
}

/** Personnages qui partagent le plus de films avec celui-ci. */
function companions(db, e) {
	const mine = new Set(e.films.map(keyOf));
	const list = db.people
		.filter((p) => p !== e)
		.map((p) => [p.films.filter((u) => mine.has(keyOf(u))).length, p])
		.filter(([n]) => n > 0)
		.sort((a, b) => b[0] - a[0] || b[1].films.length - a[1].films.length)
		.slice(0, 6);
	if (!list.length) return '';
	return `<section class="panel wide"><h2 class="panel-title">Souvent à l’écran avec</h2>
		<div class="grid small">${list.map(([n, p]) => card(p, `${n} film${n > 1 ? 's' : ''} en commun`)).join('')}</div></section>`;
}

/** Comparaisons parlantes pour les longueurs. */
function sizeFacts(db, e) {
	const len = num(e.length);
	if (len == null) return '';
	const refs = [
		['un humain de 1,80 m', 1.8],
		['un terrain de football', 105],
		['la tour Eiffel', 330],
	];
	const facts = refs
		.filter(([, r]) => len / r >= 0.5)
		.map(([label, r]) => {
			const k = len / r;
			return `<li><strong>${k >= 10 ? fmt(Math.round(k)) : fmt(Math.round(k * 10) / 10)}×</strong> ${label}</li>`;
		});
	return facts.length
		? `<section class="panel"><h2 class="panel-title">Pour se représenter la taille</h2><ul class="facts">${facts.join('')}</ul>
			<a class="link" href="#/echelle">Comparer avec toute la flotte →</a></section>`
		: '';
}

/** Personnages vus pour la première fois dans ce film (ordre de sortie). */
function newcomers(db, film) {
	const byRelease = [...db.films].sort((a, b) => a.release_date.localeCompare(b.release_date));
	const before = new Set();
	for (const f of byRelease) {
		if (f === film) break;
		f.characters.forEach((u) => before.add(keyOf(u)));
	}
	const fresh = resolve(db, film.characters).filter((p) => !before.has(p._key));
	if (!fresh.length) return '';
	return `<section class="panel wide"><h2 class="panel-title">Première apparition au cinéma <small>${fresh.length}</small></h2>
		<p class="muted">Dans l’ordre de sortie des films, ces personnages apparaissent ici pour la première fois.</p>
		<div class="chips">${fresh.map(chip).join('')}</div></section>`;
}

export default function detail(root, db, { type, id }) {
	const e = get(db, type, id);
	if (!e) {
		root.innerHTML = `<section class="page narrow center"><h1 class="display">Entrée introuvable</h1><a class="btn" href="#/explorer/${type}">Retour aux ${TYPES[type].label.toLowerCase()}</a></section>`;
		return;
	}
	root.dataset.title = nameOf(e);
	const list = db[type];
	const i = list.indexOf(e);
	const prev = list[(i - 1 + list.length) % list.length];
	const next = list[(i + 1) % list.length];
	const big = type === 'planets' ? 320 : type === 'starships' || type === 'vehicles' ? 240 : 200;

	let subtitle = TYPES[type].single;
	if (type === 'films') subtitle = `${filmLabel(e)} · ${e.release_date.slice(0, 4)}`;
	if (type === 'starships' || type === 'vehicles') subtitle = tr(e.starship_class || e.vehicle_class);
	if (type === 'people') {
		const hw = resolve(db, e.homeworld)[0];
		const sp = resolve(db, e.species)[0];
		subtitle = [sp ? nameOf(sp) : null, hw && hw._name !== 'unknown' ? `originaire de ${nameOf(hw)}` : null].filter(Boolean).join(' · ') || 'Personnage';
	}
	if (type === 'planets') subtitle = `${tr(e.climate)} · ${tr(e.terrain)}`;
	if (type === 'species') subtitle = `${tr(e.classification)} · ${e.language}`;

	root.innerHTML = `
	<section class="page detail t-${type}">
		<nav class="crumbs"><a href="#/explorer/${type}">${TYPES[type].label}</a><span>›</span><span>${esc(nameOf(e))}</span></nav>
		<div class="detail-hero ${type === 'starships' || type === 'vehicles' ? 'wide-visual' : ''}">
			<figure class="detail-visual${imageOf(e) ? ' has-photo' : ''}">
				${visual(e, big, { spin: true })}
				${imageOf(e) ? `<figcaption class="photo-credit">Image : <a href="${imageSource(e)}" target="_blank" rel="noopener">Wookieepedia ↗</a></figcaption>` : ''}
			</figure>
			<div class="detail-head">
				<span class="kicker">${TYPES[type].glyph} ${TYPES[type].single} · n° ${e._id}</span>
				<h1 class="display">${esc(nameOf(e))}</h1>
				<p class="lead">${esc(subtitle)}</p>
				<div class="hero-cta">
					${type === 'starships' || type === 'vehicles' ? `<a class="btn primary" href="#/echelle">Comparer les tailles</a>` : ''}
					${LINKS.links[e._key]?.databank ? `<a class="btn" href="https://www.starwars.com/databank/${LINKS.links[e._key].databank}" target="_blank" rel="noopener">Fiche officielle StarWars.com ↗</a>` : ''}
					${type === 'planets' && GALAXY.planets[e._name] ? `<a class="btn primary" href="#/galaxie/${e._id}">Voir sur la carte</a>` : ''}
				</div>
			</div>
		</div>
		<div class="detail-grid">
			${statBlock(db, e)}
			${infoBlock(e)}
			${type === 'starships' || type === 'vehicles' ? sizeFacts(db, e) : ''}
			${relBlock(db, e)}
			${type === 'people' ? companions(db, e) : ''}
			${screenBlock(db, e)}
			${legoBlock(e)}
			${type === 'films' ? newcomers(db, e) : ''}
		</div>
		<nav class="pager">
			<a href="${href(prev)}">← ${esc(nameOf(prev))}</a>
			<a href="${href(next)}">${esc(nameOf(next))} →</a>
		</nav>
	</section>`;

	return hydrate(root, db);
}
