// Sets et minifigs LEGO Star Wars liés aux fiches, d'après l'API Rebrickable.
//  - vaisseaux et véhicules : sets dont le nom désigne l'engin (termes ci-dessous) ;
//  - personnages : minifigs dont le nom contient celui du personnage.
//
// Usage : REBRICKABLE_KEY=… node scripts/build-lego.js   (ou clé dans .env)
//   →   src/data/lego.json
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '../.env');
if (!process.env.REBRICKABLE_KEY && fs.existsSync(envFile)) {
	for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
		const m = line.match(/^\s*REBRICKABLE_KEY\s*=\s*(.+?)\s*$/);
		if (m) process.env.REBRICKABLE_KEY = m[1].replace(/^["']|["']$/g, '');
	}
}
const KEY = process.env.REBRICKABLE_KEY;
if (!KEY) throw new Error('REBRICKABLE_KEY manquante (variable d’environnement ou fichier .env)');

const API = 'https://rebrickable.com/api/v3/lego';
const THEMES = [158, 171, 18]; // Star Wars, Ultimate Collector Series, Technic Star Wars
const MAX_ITEMS = 8;

// Termes qui désignent l'engin dans le nom des sets, et noms à écarter.
const CRAFT = {
	'starships/2': { terms: ['Tantive IV', 'Rebel Blockade Runner'] },
	'starships/3': { terms: ['Imperial Star Destroyer'] },
	'starships/5': { terms: ['Imperial Landing Craft'] },
	'starships/9': { terms: ['Death Star'], not: /\bII\b|Death Star 2|Final Duel|Troopers/i },
	'starships/10': { terms: ['Millennium Falcon'] },
	'starships/11': { terms: ['Y-wing'], not: /Captain Rex/i },
	'starships/12': { terms: ['X-wing'], not: /Poe|Resistance|T-70|Black Ace/i },
	'starships/13': { terms: ['TIE Advanced', "Vader's TIE"] },
	'starships/15': { terms: ['Executor', 'Super Star Destroyer'] },
	'starships/17': { terms: ['Rebel Transport'] },
	'starships/21': { terms: ['Slave I', 'Slave 1', "Boba Fett's Starship"] },
	'starships/22': { terms: ['Imperial Shuttle', 'Tydirium'] },
	'starships/23': { terms: ['Nebulon'] },
	'starships/27': { terms: ['Home One', 'Mon Calamari Star Cruiser'] },
	'starships/28': { terms: ['A-wing'] },
	'starships/29': { terms: ['B-wing'] },
	'starships/31': { terms: ['Republic Cruiser'] },
	'starships/32': { terms: ['Droid Control Ship'] },
	'starships/39': { terms: ['Naboo Starfighter', 'Naboo N-1'] },
	'starships/40': { terms: ['Naboo Royal Starship'] },
	'starships/41': { terms: ['Sith Infiltrator'] },
	'starships/48': { terms: ['Jedi Starfighter'], not: /Interceptor/i },
	'starships/58': { terms: ['Solar Sailer'] },
	'starships/61': { terms: ["Palpatine's Shuttle"] },
	'starships/63': { terms: ['Venator', 'Republic Attack Cruiser'] },
	'starships/65': { terms: ['Jedi Interceptor'] },
	'starships/66': { terms: ['ARC-170'] },
	'starships/74': { terms: ['Grievous’ Starfighter', "Grievous' Starfighter", 'Belbullab'] },
	'starships/75': { terms: ['V-wing'] },
	'vehicles/4': { terms: ['Sandcrawler'] },
	'vehicles/6': { terms: ['Skyhopper'] },
	'vehicles/7': { terms: ['Landspeeder'], not: /Imperial|Ahsoka|Mando|Speeder Bike/i },
	'vehicles/8': {
		terms: ['TIE Fighter'],
		not: /Advanced|Interceptor|Bomber|Special Forces|Whisper|Silencer|Striker|Reaper|Defender|Mandalorian|Sith|Kylo|Inquisitor|Tracker|Darth Vader|Pilot|Vonreg/i,
	},
	'vehicles/14': { terms: ['Snowspeeder'] },
	'vehicles/16': { terms: ['TIE Bomber'] },
	'vehicles/18': { terms: ['AT-AT'], not: /Driver/i },
	'vehicles/19': { terms: ['AT-ST'], not: /Raider/i },
	'vehicles/20': { terms: ['Cloud Car'] },
	'vehicles/24': { terms: ['Sail Barge', 'Khetanna'] },
	'vehicles/25': { terms: ['Desert Skiff'] },
	'vehicles/26': { terms: ['TIE Interceptor'], not: /First Order/i },
	'vehicles/30': { terms: ['Speeder Bike'], not: /BARC|Clone|Ahsoka|Mandalorian|Kanan|Cloud-Rider/i },
	'vehicles/33': { terms: ['Vulture Droid'] },
	'vehicles/34': { terms: ['MTT', 'Multi-Troop Transport'] },
	'vehicles/35': { terms: ['AAT', 'Armored Assault Tank'] },
	'vehicles/36': { terms: ['STAP'] },
	'vehicles/38': { terms: ['Gungan Sub', 'Bongo'] },
	'vehicles/42': { terms: ['Sith Speeder'] },
	'vehicles/44': { terms: ['Swoop'] },
	'vehicles/45': { terms: ['Zam Wesell', 'Bounty Hunter Pursuit'] },
	'vehicles/46': { terms: ["Anakin's Air Speeder", "Anakin's Airspeeder"] },
	'vehicles/50': { terms: ['Republic Gunship', 'LAAT/i'] },
	'vehicles/51': { terms: ['LAAT/c'] },
	'vehicles/53': { terms: ['AT-TE'] },
	'vehicles/57': { terms: ['Geonosian Starfighter'] },
	'vehicles/60': { terms: ['Wheel Bike'] },
	'vehicles/62': { terms: ['Firespeeder'] },
	'vehicles/67': { terms: ['Tri-Fighter'] },
	'vehicles/69': { terms: ['Wookiee Catamaran'] },
	'vehicles/71': { terms: ['Turbo Tank'] },
	'vehicles/72': { terms: ['Tank Droid'] },
	'vehicles/73': { terms: ['Droid Gunship'] },
	'vehicles/76': { terms: ['AT-RT'] },
};
// Produits dérivés et lots qui ne sont pas des sets de construction.
const NOT_A_SET = /Key ?Chain|Magnet|Bundle|Collection|Kit\b|Pack\b|Watch|Book|Pen\b|Clock|Bookend|Gift Set|Calendar|Helmet|Mech\b|Mash-up/i;
// Versions d'autres époques ou d'autres modèles du même type d'engin.
const OTHER_ERA = /Resistance|First Order|New Republic/i;

// Nom recherché dans les minifigs quand le nom SWAPI ne convient pas.
const FIG_NAMES = {
	'people/5': 'Leia',
	'people/7': 'Beru',
	'people/12': 'Tarkin',
	'people/16': 'Jabba',
	'people/19': 'Porkins',
	'people/21': 'Palpatine',
	'people/25': 'Lando',
	'people/27': 'Ackbar',
	'people/30': 'Wicket',
	'people/35': 'Padm',
	'people/37': 'Tarpals',
	'people/38': 'Boss Nass',
	'people/43': 'Shmi',
	'people/44': 'Darth Maul',
	'people/46': 'Aayla Secura',
	'people/67': 'Dooku',
	'people/68': 'Bail Organa',
	'people/79': 'Grievous',
	'people/81': 'Raymus Antilles',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function all(url) {
	const out = [];
	while (url) {
		await sleep(1100); // limite de l'API : environ une requête par seconde
		const res = await fetch(url, { headers: { Authorization: `key ${KEY}` } });
		if (!res.ok) throw new Error(`${res.status} ${url}`);
		const j = await res.json();
		out.push(...j.results);
		url = j.next;
	}
	return out;
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

(async () => {
	const sets = [];
	for (const t of THEMES) sets.push(...(await all(`${API}/sets/?theme_id=${t}&page_size=1000`)));
	const real = sets.filter((s) => s.num_parts > 0 && !NOT_A_SET.test(s.name));

	const lego = {};
	for (const [key, { terms, not }] of Object.entries(CRAFT)) {
		const re = new RegExp(terms.map((t) => `(^|[^A-Za-z])${esc(t)}($|[^A-Za-z])`).join('|'), 'i');
		const hits = real
			.filter((s) => re.test(s.name) && !OTHER_ERA.test(s.name) && !(not && not.test(s.name)))
			.sort((a, b) => b.year - a.year || b.num_parts - a.num_parts);
		if (!hits.length) continue;
		lego[key] = {
			kind: 'sets',
			count: hits.length,
			search: `https://rebrickable.com/search/?show_printed=on&include_in=sets&q=${encodeURIComponent(terms[0])}&theme=158`,
			items: hits.slice(0, MAX_ITEMS).map((s) => ({ num: s.set_num, name: s.name, year: s.year, parts: s.num_parts, img: s.set_img_url, url: s.set_url })),
		};
	}

	const people = await (await fetch('https://swapi.info/api/people')).json();
	for (const p of people) {
		const key = `people/${p.url.match(/(\d+)\/?$/)[1]}`;
		const q = FIG_NAMES[key] || p.name;
		const figs = new Map();
		for (const t of [158, 171]) {
			for (const f of await all(`${API}/minifigs/?in_theme_id=${t}&search=${encodeURIComponent(q)}&page_size=1000`)) figs.set(f.set_num, f);
		}
		// Figurines qui ne représentent pas le personnage (droïde de course, troupes « Ackbar »…).
		const list = [...figs.values()].filter((f) => f.set_img_url && !/^Pit Droid|Trooper/.test(f.name)).sort((a, b) => b.set_num.localeCompare(a.set_num));
		if (!list.length) continue;
		lego[key] = {
			kind: 'minifigs',
			count: list.length,
			search: `https://rebrickable.com/minifigs/?search=${encodeURIComponent(q)}`,
			items: list.slice(0, MAX_ITEMS).map((f) => ({ num: f.set_num, name: f.name, parts: f.num_parts, img: f.set_img_url, url: f.set_url })),
		};
	}

	const file = path.join(__dirname, '../src/data/lego.json');
	fs.writeFileSync(file, JSON.stringify({ source: 'Rebrickable (rebrickable.com)', lego }, null, '\t'));
	console.log(`${Object.keys(lego).length} fiches avec du LEGO → ${path.relative(process.cwd(), file)}`);
})();
