// Liens et apparitions issus de sources réelles, pour chaque personnage,
// planète, vaisseau, véhicule et espèce :
//  - la fiche officielle de la Databank StarWars.com (adresse vérifiée) ;
//  - les apparitions à l'écran (films et séries), d'après la section
//    « Appearances » de la page Wookieepedia. Les simples mentions sont ignorées.
//
// Usage : node scripts/build-links.js   →   src/data/links.json
const fs = require('fs');
const path = require('path');

const WIKI = 'https://starwars.fandom.com/api.php';
const UA = { 'User-Agent': 'holonet-fan-project/1.0 (projet de formation)' };
const TYPES = ['people', 'planets', 'starships', 'vehicles', 'species'];
const IMAGES = require('../src/data/images.json').images;

// Page Wookieepedia à lire quand le nom SWAPI ne suffit pas.
const PAGE_OVERRIDES = { 'people/4': 'Anakin Skywalker' };
// Fiche Databank imposée (la page wiki d'Anakin couvre aussi Vader).
// null : aucune fiche ne correspond exactement (on n'affiche rien plutôt qu'un lien approximatif).
const DATABANK_OVERRIDES = {
	'people/4': 'darth-vader',
	'people/11': 'anakin-skywalker',
	'starships/13': null, // TIE Advanced x1 : seule la fiche générique « TIE fighter » existe
	'starships/28': 'a-wing-fighter',
	'starships/59': null, // aucune fiche générique pour la classe Providence
	'vehicles/19': 'at-st-walker',
	'vehicles/30': 'speeder-bike',
	'vehicles/36': 'stap',
	'vehicles/50': 'republic-attack-gunship',
	'vehicles/53': 'at-te-walker',
	'species/6': null, // la fiche « yoda » est celle du personnage
};

// Séries de fiction (modèles de citation Wookieepedia en mode TV).
// Les courts formats, jeux télévisés et vidéos promotionnelles sont exclus.
const SERIES = {
	TCW: 'The Clone Wars',
	Rebels: 'Rebels',
	Resistance: 'Resistance',
	TheMandalorian: 'The Mandalorian',
	TBB: 'The Bad Batch',
	BOBF: 'The Book of Boba Fett',
	Kenobi: 'Obi-Wan Kenobi',
	TOTJ: 'Tales of the Jedi',
	Andor: 'Andor',
	YJA: 'Young Jedi Adventures',
	Ahsoka: 'Ahsoka',
	SkeletonCrew: 'Skeleton Crew',
	Acolyte: 'The Acolyte',
	TOTE: 'Tales of the Empire',
	TOTU: 'Tales of the Underworld',
	MSL: 'Maul – Shadow Lord',
};
const FILM_ORDER = ['I', 'II', 'III', 'RO', 'Solo', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
// Marqueurs Wookieepedia : simple mention, mention indirecte, image seulement.
const NOT_AN_APPEARANCE = /\{\{(Mo|Imo|1stm|Po)[|}]/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) =>
	String(s)
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/''/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
const slugify = (s) => norm(s).replace(/ /g, '-');

async function wikitexts(titles) {
	const out = {};
	for (let i = 0; i < titles.length; i += 10) {
		const chunk = titles.slice(i, i + 10);
		const params = new URLSearchParams({
			action: 'query',
			prop: 'revisions',
			rvprop: 'content',
			rvslots: 'main',
			format: 'json',
			formatversion: '2',
			redirects: '1',
			titles: chunk.join('|'),
		});
		const j = await (await fetch(`${WIKI}?${params}`, { headers: UA })).json();
		const alias = {};
		for (const n of [...(j.query.normalized || []), ...(j.query.redirects || [])]) alias[n.from] = n.to;
		const pages = {};
		for (const p of j.query.pages) pages[p.title] = p;
		for (const t of chunk) {
			let f = t;
			while (alias[f]) f = alias[f];
			const p = pages[f];
			if (p && !p.missing) out[t] = p.revisions[0].slots.main.content;
		}
	}
	return out;
}

function appearances(text) {
	const m = text.match(/\n==\s*Appearances\s*==([\s\S]*?)(?=\n==[^=]|\n===\s*Non-canon|$)/);
	if (!m) return { films: [], series: [] };
	const films = new Set();
	const eps = {};
	for (const line of m[1].split('\n')) {
		if (!line.startsWith('*') || NOT_AN_APPEARANCE.test(line)) continue;
		const film = line.match(/^\*\s*\{\{Film\|(I|II|III|IV|V|VI|VII|VIII|IX)\}\}/);
		if (film) films.add(film[1]);
		if (/^\*''\[\[Rogue One: A Star Wars Story(\]\]|\|)/.test(line)) films.add('RO');
		if (/^\*''\[\[Solo: A Star Wars Story(\]\]|\|)/.test(line)) films.add('Solo');
		const tv = line.match(/^\*\s*\{\{([A-Za-z]+)\|/);
		if (tv && SERIES[tv[1]]) eps[tv[1]] = (eps[tv[1]] || 0) + 1;
	}
	return {
		films: FILM_ORDER.filter((f) => films.has(f)),
		series: Object.keys(SERIES)
			.filter((k) => eps[k])
			.map((k) => ({ name: SERIES[k], episodes: eps[k] })),
	};
}

// Fiche Databank : parmi celles que cite la page, celles dont le nom partage
// le plus de mots avec l'entité (les mots génériques comptent peu).
const GENERIC = new Set(['the', 'of', 'a', 'class', 'star', 'starfighter', 'fighter', 'ship', 'type', 'light', 'heavy', 'imperial', 'republic', 'transport', 'cruiser', 'shuttle', 'speeder', 'bike', 'craft', 'droid', 'tank', 'assault', 'planet', 'species']);
function databankCandidates(text, names) {
	const found = new Map();
	for (const m of text.matchAll(/\{\{Databank\|([^|}]+)(?:\|([^|}]*))?/g)) found.set(m[1].trim(), m[2] || '');
	const want = new Set(names.flatMap((n) => norm(n).split(' ')));
	const scored = [];
	for (const [slug, label] of found) {
		const words = new Set([...norm(label).split(' '), ...norm(slug.replace(/-/g, ' ')).split(' ')]);
		let score = 0;
		for (const w of words) if (w && want.has(w)) score += GENERIC.has(w) || w.length < 3 ? 0.2 : 1;
		if (score >= 1) scored.push({ slug, score: score - words.size * 0.01 });
	}
	scored.sort((x, y) => y.score - x.score);
	return [...new Set([...scored.map((x) => x.slug), ...names.map(slugify)])];
}

async function exists(slug) {
	const res = await fetch(`https://www.starwars.com/databank/${slug}`, {
		method: 'HEAD',
		headers: { 'User-Agent': 'Mozilla/5.0 (holonet-fan-project)' },
		redirect: 'manual',
	});
	return res.status === 200;
}

(async () => {
	const ents = [];
	for (const t of TYPES) {
		const list = await (await fetch(`https://swapi.info/api/${t}`)).json();
		for (const e of list) {
			if (e.name === 'unknown') continue;
			const key = `${t}/${e.url.match(/(\d+)\/?$/)[1]}`;
			ents.push({ key, name: e.name, title: PAGE_OVERRIDES[key] || IMAGES[key]?.page || e.name });
		}
	}
	const texts = await wikitexts([...new Set(ents.map((e) => e.title))]);

	const links = {};
	let banks = 0;
	for (const e of ents) {
		const text = texts[e.title] || '';
		const entry = { wiki: e.title, ...appearances(text) };
		const cands = e.key in DATABANK_OVERRIDES ? [DATABANK_OVERRIDES[e.key]].filter(Boolean) : databankCandidates(text, [e.name, e.title]);
		for (const slug of cands) {
			await sleep(150);
			if (await exists(slug)) {
				entry.databank = slug;
				banks++;
				break;
			}
		}
		links[e.key] = entry;
	}
	const file = path.join(__dirname, '../src/data/links.json');
	fs.writeFileSync(
		file,
		JSON.stringify(
			{
				sources: {
					databank: 'StarWars.com Databank',
					appearances: 'Wookieepedia, section « Appearances » (mentions exclues)',
				},
				links,
			},
			null,
			'\t'
		)
	);
	const withScreen = Object.values(links).filter((l) => l.films.length || l.series.length).length;
	console.log(`${ents.length} entités · ${banks} fiches Databank · ${withScreen} avec apparitions → ${path.relative(process.cwd(), file)}`);
	console.log('Sans Databank :', ents.filter((e) => !links[e.key].databank).map((e) => e.name).join(', '));
})();
