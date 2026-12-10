// Chargement des archives SWAPI, avec cache local et source de secours.

const SOURCES = [
	{ base: 'https://swapi.info/api/', paginated: false },
	{ base: 'https://swapi.dev/api/', paginated: true },
];

export const ORDER = ['films', 'people', 'planets', 'species', 'starships', 'vehicles'];
const CACHE_KEY = 'holonet:v1';
const TTL = 7 * 24 * 3600 * 1000;

async function getJSON(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${res.status} sur ${url}`);
	return res.json();
}

async function fetchType(src, type) {
	if (!src.paginated) return getJSON(src.base + type);
	const out = [];
	let url = `${src.base}${type}/`;
	while (url) {
		const page = await getJSON(url);
		out.push(...page.results);
		url = page.next;
	}
	return out;
}

const KEY_RE = /\/(people|planets|starships|vehicles|species|films)\/(\d+)/;
export const keyOf = (url) => {
	const m = String(url).match(KEY_RE);
	return m ? `${m[1]}/${m[2]}` : null;
};

function build(raw) {
	const db = { byKey: new Map() };
	for (const type of ORDER) {
		db[type] = raw[type].map((o) => {
			const key = keyOf(o.url);
			const id = key.split('/')[1];
			const e = { ...o, _type: type, _id: id, _key: key, _name: o.name || o.title };
			db.byKey.set(key, e);
			return e;
		});
	}
	db.films.sort((a, b) => a.episode_id - b.episode_id);
	db.all = ORDER.flatMap((t) => db[t]);
	return db;
}

/** Transforme une URL (ou une liste d'URL) SWAPI en entités. */
export function resolve(db, value) {
	const list = Array.isArray(value) ? value : value ? [value] : [];
	return list.map((u) => db.byKey.get(keyOf(u))).filter(Boolean);
}

export const get = (db, type, id) => db.byKey.get(`${type}/${id}`);

export async function loadDB(onProgress = () => {}) {
	try {
		const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
		if (cached && Date.now() - cached.t < TTL) {
			ORDER.forEach((t, i) => onProgress(t, cached.raw[t].length, (i + 1) / ORDER.length, true));
			return build(cached.raw);
		}
	} catch {
		/* cache illisible : on recharge */
	}

	let lastError;
	for (const src of SOURCES) {
		try {
			const raw = {};
			let done = 0;
			await Promise.all(
				ORDER.map(async (t) => {
					raw[t] = await fetchType(src, t);
					onProgress(t, raw[t].length, ++done / ORDER.length, false);
				})
			);
			try {
				localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), raw }));
			} catch {
				/* quota dépassé : tant pis pour le cache */
			}
			return build(raw);
		} catch (e) {
			lastError = e;
		}
	}
	throw lastError;
}
