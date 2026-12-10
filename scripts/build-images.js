// Associe à chaque personnage, vaisseau, véhicule et espèce SWAPI l'image
// principale de sa page Wookieepedia (starwars.fandom.com).
// Les images ne sont pas copiées : le site les affiche depuis Wookieepedia,
// avec un lien vers la page source.
//
// Usage : node scripts/build-images.js
const fs = require('fs');
const path = require('path');

const API = 'https://starwars.fandom.com/api.php';
const TYPES = ['people', 'starships', 'vehicles', 'species'];
const UA = { 'User-Agent': 'holonet-fan-project/1.0 (projet de formation)' };

// Noms SWAPI qui ne correspondent pas à la bonne page du wiki
// (fautes de frappe, pages d'homonymie, nom générique…).
// Une valeur « File:… » désigne directement une image.
const OVERRIDES = {
	'people/4': { page: 'Darth Vader', file: 'File:Battlefront Vader.jpg' },
	'people/7': 'Beru Whitesun Lars',
	'people/30': 'Wicket Wystri Warrick',
	'people/46': 'Aayla Secura',
	'people/47': 'Ratts Tyerell',
	'starships/22': 'Lambda-class T-4a shuttle',
	'starships/12': 'T-65B X-wing starfighter',
	'starships/17': 'GR-75 medium transport',
	'starships/27': 'MC80A Home One Type Heavy Star Cruiser/Legends',
	'starships/28': 'RZ-1 A-wing interceptor',
	'starships/31': 'Consular-class light cruiser',
	'starships/39': 'N-1 starfighter',
	'starships/48': 'Delta-7 Aethersprite-class light interceptor',
	'starships/52': 'Acclamator-class transgalactic military assault ship',
	'starships/59': 'Providence-class Dreadnought',
	'starships/66': 'Aggressive ReConnaissance-170 starfighter',
	'starships/68': 'Munificent-class star frigate',
	'starships/75': 'Alpha-3 Nimbus-class V-wing starfighter',
	'vehicles/4': 'Sandcrawler',
	'vehicles/8': 'TIE/ln space superiority starfighter',
	'vehicles/16': 'TIE/sa tactical bomber',
	'vehicles/30': '74-Z speeder bike',
	'vehicles/42': 'FC-20 speeder bike',
	'vehicles/44': 'Zephyr-G swoop',
	'vehicles/54': 'Self-Propelled Heavy Artillery',
	'vehicles/62': 'F-143 emergency speeder',
	'vehicles/72': 'NR-N99 Persuader-class droid enforcer',
};

const get = async (params) => {
	const url = API + '?' + new URLSearchParams({ action: 'query', format: 'json', redirects: '1', ...params });
	const res = await fetch(url, { headers: UA });
	if (!res.ok) throw new Error(`${res.status} ${url}`);
	return res.json();
};

// Image principale de chaque page, par lots de 40 titres.
async function pageImages(titles) {
	const out = {};
	for (let i = 0; i < titles.length; i += 40) {
		const chunk = titles.slice(i, i + 40);
		const j = await get({ prop: 'pageimages', pithumbsize: '600', titles: chunk.join('|') });
		const alias = {};
		for (const n of [...(j.query.normalized || []), ...(j.query.redirects || [])]) alias[n.from] = n.to;
		const pages = {};
		for (const p of Object.values(j.query.pages)) pages[p.title] = p;
		for (const t of chunk) {
			let final = t;
			while (alias[final]) final = alias[final];
			const p = pages[final];
			if (p?.thumbnail) out[t] = { src: p.thumbnail.source, page: p.title };
		}
	}
	return out;
}

async function fileImages(files) {
	const out = {};
	if (!files.length) return out;
	const j = await get({ prop: 'imageinfo', iiprop: 'url', iiurlwidth: '600', titles: files.join('|') });
	for (const p of Object.values(j.query.pages)) if (p.imageinfo) out[p.title] = p.imageinfo[0].thumburl;
	return out;
}

(async () => {
	const entities = [];
	for (const t of TYPES) {
		const list = await (await fetch(`https://swapi.info/api/${t}`)).json();
		for (const e of list) entities.push({ key: `${t}/${e.url.match(/(\d+)\/?$/)[1]}`, name: e.name });
	}
	const want = entities.map((e) => {
		const o = OVERRIDES[e.key];
		return { ...e, title: typeof o === 'string' ? o : o?.page || e.name, file: o?.file };
	});
	const byTitle = await pageImages([...new Set(want.map((w) => w.title))]);
	const byFile = await fileImages(want.filter((w) => w.file).map((w) => w.file));

	const images = {};
	const missing = [];
	for (const w of want) {
		const hit = byTitle[w.title];
		const src = (w.file && byFile[w.file]) || hit?.src;
		if (!src) {
			missing.push(`${w.key} ${w.name}`);
			continue;
		}
		images[w.key] = { src, page: hit?.page || w.title };
	}
	const file = path.join(__dirname, '../src/data/images.json');
	fs.writeFileSync(
		file,
		JSON.stringify({ source: 'Wookieepedia (starwars.fandom.com), CC BY-SA ; images © Lucasfilm', images }, null, '\t')
	);
	console.log(`${Object.keys(images).length}/${entities.length} images → ${path.relative(process.cwd(), file)}`);
	if (missing.length) console.log('Sans image :', missing.join(', '));
})();
