// Libellés français, champs à afficher et traduction des valeurs SWAPI.
import { num, fmt, compact } from './util';

export const TYPES = {
	people: { label: 'Personnages', single: 'Personnage', glyph: '◉' },
	planets: { label: 'Planètes', single: 'Planète', glyph: '◐' },
	starships: { label: 'Vaisseaux', single: 'Vaisseau', glyph: '▲' },
	vehicles: { label: 'Véhicules', single: 'Véhicule', glyph: '◆' },
	species: { label: 'Espèces', single: 'Espèce', glyph: '✦' },
	films: { label: 'Films', single: 'Film', glyph: '▶' },
};
export const TYPE_ORDER = ['people', 'planets', 'starships', 'vehicles', 'species', 'films'];

const WORDS = {
	// genres
	male: 'masculin', female: 'féminin', hermaphrodite: 'hermaphrodite', none: 'aucun', 'n/a': 'n/a', unknown: 'inconnu',
	// couleurs
	blue: 'bleu', yellow: 'jaune', red: 'rouge', brown: 'brun', 'blue-gray': 'gris-bleu', black: 'noir', orange: 'orange',
	hazel: 'noisette', pink: 'rose', gold: 'or', green: 'vert', white: 'blanc', blond: 'blond', auburn: 'auburn',
	grey: 'gris', gray: 'gris', fair: 'clair', light: 'clair', dark: 'foncé', pale: 'pâle', tan: 'hâlé', silver: 'argent',
	metal: 'métal', mottled: 'marbré', purple: 'violet', amber: 'ambre', magenta: 'magenta', peach: 'pêche',
	brown_mottle: 'brun marbré', bronze: 'bronze', 'green-tan': 'vert-hâlé', 'red-blue': 'rouge-bleu', indigo: 'indigo',
	caucasian: 'caucasien', asian: 'asiatique', hispanic: 'hispanique', yellowish: 'jaunâtre', golden: 'doré', 'green-tan, brown': 'vert-hâlé, brun',
	// climats
	arid: 'aride', temperate: 'tempéré', tropical: 'tropical', frozen: 'glacial', murky: 'brumeux', hot: 'chaud',
	windy: 'venteux', frigid: 'glacial', humid: 'humide', moist: 'humide', polluted: 'pollué', superheated: 'surchauffé',
	subartic: 'subarctique', artic: 'arctique', rocky: 'rocailleux', 'artificial temperate': 'tempéré artificiel',
	// terrains
	desert: 'désert', deserts: 'déserts', grasslands: 'prairies', mountains: 'montagnes', mountain: 'montagne', jungle: 'jungle',
	jungles: 'jungles', rainforests: 'forêts tropicales', tundra: 'toundra', 'ice caves': 'grottes de glace',
	'mountain ranges': 'chaînes de montagnes', swamp: 'marais', swamps: 'marais', 'gas giant': 'géante gazeuse',
	forests: 'forêts', lakes: 'lacs', 'grassy hills': 'collines herbeuses', cityscape: 'mégapole', ocean: 'océan',
	oceans: 'océans', rock: 'roche', barren: 'stérile', scrublands: 'broussailles', savanna: 'savane', savannas: 'savanes',
	savannahs: 'savanes', canyons: 'canyons', sinkholes: 'gouffres', volcanoes: 'volcans', 'lava rivers': 'rivières de lave',
	caves: 'grottes', rivers: 'rivières', 'airless asteroid': 'astéroïde sans air', glaciers: 'glaciers',
	'ice canyons': 'canyons de glace', 'fungus forests': 'forêts de champignons', fields: 'champs',
	'rock arches': 'arches rocheuses', grass: 'herbe', plains: 'plaines', urban: 'urbain', hills: 'collines',
	'rocky islands': 'îles rocheuses', seas: 'mers', mesas: 'mesas', reefs: 'récifs', islands: 'îles',
	'rocky deserts': 'déserts rocheux', bogs: 'tourbières', valleys: 'vallées', ash: 'cendres',
	'toxic cloudsea': 'mer de nuages toxiques', plateaus: 'plateaux', verdant: 'verdoyant', 'rocky canyons': 'canyons rocheux',
	'acid pools': "bassins d'acide", cities: 'villes', cliffs: 'falaises', vines: 'lianes',
	// classes d'espèces
	mammal: 'mammifère', mammals: 'mammifères', artificial: 'artificiel', sentient: 'doué de conscience', gastropod: 'gastéropode',
	reptile: 'reptile', reptilian: 'reptilien', amphibian: 'amphibien', insectoid: 'insectoïde',
	// classes de vaisseaux et véhicules
	corvette: 'corvette', 'star destroyer': 'destroyer stellaire', 'landing craft': 'barge de débarquement',
	'deep space mobile battlestation': 'station de combat mobile', 'light freighter': 'cargo léger',
	'assault starfighter': "chasseur d'assaut", starfighter: 'chasseur stellaire', 'star dreadnought': 'super-destroyer',
	'medium transport': 'transport moyen', 'patrol craft': 'patrouilleur', 'armed government transport': 'transport gouvernemental armé',
	'escort ship': "vaisseau d'escorte", 'star cruiser': 'croiseur stellaire', 'space cruiser': 'croiseur spatial',
	'droid control ship': 'vaisseau de contrôle droïde', yacht: 'yacht', 'space transport': 'transport spatial',
	'diplomatic barge': 'barge diplomatique', freighter: 'cargo', 'assault ship': "vaisseau d'assaut",
	'capital ship': 'vaisseau amiral', transport: 'transport', cruiser: 'croiseur', wheeled: 'à roues',
	repulsorcraft: 'répulseur', airspeeder: 'airspeeder', 'air speeder': 'airspeeder', 'space/planetary bomber': 'bombardier',
	'assault walker': "marcheur d'assaut", walker: 'marcheur', 'sail barge': 'barge à voile',
	'repulsorcraft cargo skiff': 'esquif cargo', speeder: 'speeder', submarine: 'sous-marin', gunship: 'canonnière',
	'wheeled walker': 'marcheur à roues', 'fire suppression ship': 'vaisseau anti-incendie', 'droid starfighter': 'chasseur droïde',
	'droid tank': 'tank droïde',
	// divers
	reptiles: 'reptiles', 'n/a ': 'n/a',
};

/** Traduit une valeur ("temperate, arid") mot à mot, en gardant l'original si inconnu. */
export function tr(value) {
	if (value == null || value === '') return '—';
	const whole = WORDS[String(value).toLowerCase().trim()];
	if (whole) return cap(whole);
	return cap(
		String(value)
			.split(',')
			.map((w) => WORDS[w.trim().toLowerCase()] ?? w.trim())
			.join(', ')
	);
}
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export const unknown = (v) => v == null || ['unknown', 'n/a', 'none', ''].includes(String(v).trim().toLowerCase());

export function birthYear(v) {
	if (unknown(v)) return 'Inconnue';
	const m = String(v).match(/^([\d.]+)(BBY|ABY)$/i);
	if (!m) return v;
	return `${fmt(+m[1])} ${m[2].toUpperCase() === 'BBY' ? 'av.' : 'apr.'} Yavin`;
}

const dateFr = (v) =>
	new Date(v).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

// Champs numériques : servent aux fiches, aux tris, aux duels et aux records.
// `better: -1` = une valeur plus basse est meilleure (ex. classe d'hyperdrive).
export const STATS = {
	people: [
		{ k: 'height', label: 'Taille', unit: 'cm' },
		{ k: 'mass', label: 'Masse', unit: 'kg' },
		{ k: 'films', label: 'Apparitions', unit: 'films', count: true },
	],
	planets: [
		{ k: 'diameter', label: 'Diamètre', unit: 'km', min: 1 },
		{ k: 'population', label: 'Population', unit: 'hab.', compact: true, min: 1 },
		{ k: 'rotation_period', label: 'Durée du jour', unit: 'h', min: 1 },
		{ k: 'orbital_period', label: "Durée de l'année", unit: 'jours', min: 1 },
		{ k: 'surface_water', label: 'Eau en surface', unit: '%' },
		{ k: 'residents', label: 'Résidents connus', unit: '', count: true },
	],
	starships: [
		{ k: 'length', label: 'Longueur', unit: 'm' },
		{ k: 'cost_in_credits', label: 'Coût', unit: 'crédits', compact: true },
		{ k: 'max_atmosphering_speed', label: 'Vitesse atmosphérique', unit: 'km/h' },
		{ k: 'MGLT', label: 'Vitesse subluminique', unit: 'MGLT' },
		{ k: 'hyperdrive_rating', label: 'Classe hyperdrive', unit: '', better: -1 },
		{ k: 'crew', label: 'Équipage', unit: '', compact: true },
		{ k: 'passengers', label: 'Passagers', unit: '', compact: true },
		{ k: 'cargo_capacity', label: 'Capacité de fret', unit: 'kg', compact: true },
	],
	vehicles: [
		{ k: 'length', label: 'Longueur', unit: 'm' },
		{ k: 'cost_in_credits', label: 'Coût', unit: 'crédits', compact: true },
		{ k: 'max_atmosphering_speed', label: 'Vitesse max.', unit: 'km/h' },
		{ k: 'crew', label: 'Équipage', unit: '', compact: true },
		{ k: 'passengers', label: 'Passagers', unit: '', compact: true },
		{ k: 'cargo_capacity', label: 'Capacité de fret', unit: 'kg', compact: true },
	],
	species: [
		{ k: 'average_height', label: 'Taille moyenne', unit: 'cm' },
		{ k: 'average_lifespan', label: 'Espérance de vie', unit: 'ans' },
		{ k: 'people', label: 'Individus connus', unit: '', count: true },
	],
	films: [
		{ k: 'characters', label: 'Personnages', unit: '', count: true },
		{ k: 'planets', label: 'Planètes', unit: '', count: true },
		{ k: 'starships', label: 'Vaisseaux', unit: '', count: true },
		{ k: 'vehicles', label: 'Véhicules', unit: '', count: true },
		{ k: 'species', label: 'Espèces', unit: '', count: true },
	],
};

/** Valeur numérique d'un champ (ou nombre d'éléments pour une relation). */
export function statValue(e, s) {
	if (s.count) return (e[s.k] || []).length;
	const v = num(e[s.k]);
	if (v == null) return null;
	if (s.min && v < s.min) return null;
	return v;
}

export function statText(e, s) {
	const v = statValue(e, s);
	if (v == null) return 'Inconnu';
	const n = s.compact ? compact(v) : fmt(v);
	return s.unit ? `${n} ${s.unit}` : n;
}

export const INFO = {
	people: [
		['birth_year', 'Naissance', birthYear],
		['gender', 'Genre', tr],
		['hair_color', 'Cheveux', tr],
		['skin_color', 'Peau', tr],
		['eye_color', 'Yeux', tr],
	],
	planets: [
		['climate', 'Climat', tr],
		['terrain', 'Terrain', tr],
		['gravity', 'Gravité', (v) => (unknown(v) ? 'Inconnue' : String(v).replace(/\s*standard/g, ' G').replace(/surface/g, 'surface').replace(/Cloud City/g, 'Cité des Nuages'))],
	],
	starships: [
		['model', 'Modèle'],
		['starship_class', 'Classe', tr],
		['manufacturer', 'Constructeur'],
		['consumables', 'Autonomie', duration],
	],
	vehicles: [
		['model', 'Modèle'],
		['vehicle_class', 'Classe', tr],
		['manufacturer', 'Constructeur'],
		['consumables', 'Autonomie', duration],
	],
	species: [
		['classification', 'Classification', tr],
		['designation', 'Désignation', (v) => tr(v === 'sentient' ? 'sentient' : v)],
		['language', 'Langue'],
		['skin_colors', 'Peau', tr],
		['hair_colors', 'Pilosité', tr],
		['eye_colors', 'Yeux', tr],
	],
	films: [
		['director', 'Réalisation'],
		['producer', 'Production'],
		['release_date', 'Sortie', dateFr],
	],
};

function duration(v) {
	if (unknown(v)) return 'Inconnue';
	return String(v)
		.replace(/years?/, (m) => (m.endsWith('s') ? 'ans' : 'an'))
		.replace(/months?/, 'mois')
		.replace(/weeks?/, (m) => (m.endsWith('s') ? 'semaines' : 'semaine'))
		.replace(/days?/, (m) => (m.endsWith('s') ? 'jours' : 'jour'))
		.replace(/hours?/, (m) => (m.endsWith('s') ? 'heures' : 'heure'))
		.replace('Live food tanks', 'Viviers embarqués');
}

export const RELS = {
	people: [
		['homeworld', 'Planète natale'],
		['species', 'Espèce'],
		['films', 'Films'],
		['starships', 'Vaisseaux pilotés'],
		['vehicles', 'Véhicules pilotés'],
	],
	planets: [
		['residents', 'Résidents'],
		['films', 'Films'],
	],
	starships: [
		['pilots', 'Pilotes'],
		['films', 'Films'],
	],
	vehicles: [
		['pilots', 'Pilotes'],
		['films', 'Films'],
	],
	species: [
		['homeworld', "Planète d'origine"],
		['people', 'Individus'],
		['films', 'Films'],
	],
	films: [
		['characters', 'Personnages'],
		['planets', 'Planètes'],
		['starships', 'Vaisseaux'],
		['vehicles', 'Véhicules'],
		['species', 'Espèces'],
	],
};

// Champ catégoriel proposé comme filtre dans l'explorateur.
export const FILTER = {
	people: { k: 'gender', label: 'Genre' },
	planets: { k: 'climate', label: 'Climat', split: true },
	starships: { k: 'starship_class', label: 'Classe' },
	vehicles: { k: 'vehicle_class', label: 'Classe' },
	species: { k: 'classification', label: 'Classification' },
	films: null,
};

/** Nom affichable (la planète "unknown" devient "Inconnue"). */
export const nameOf = (e) => (e._name === 'unknown' ? 'Planète inconnue' : e._name);

export const filmLabel = (f) => `Épisode ${['', 'I', 'II', 'III', 'IV', 'V', 'VI'][f.episode_id]}`;

const REGIONS = {
	'Deep Core': 'Noyau profond',
	Core: 'Mondes du Noyau',
	Colonies: 'Colonies',
	'Inner Rim Territories': 'Bordure Intérieure',
	'Expansion Region': 'Région d’Expansion',
	'Mid Rim Territories': 'Bordure Médiane',
	'Outer Rim Territories': 'Bordure Extérieure',
	'Wild Space': 'Espace Sauvage',
	'Hutt Space': 'Espace Hutt',
	Extragalactic: 'Hors de la galaxie',
	'Tingel Arm': 'Bras de Tingel',
	'Talcene Sector': 'Secteur Talcene',
	'The Centrality': 'La Centralité',
};
export const regionFr = (r) => REGIONS[r] || r;
