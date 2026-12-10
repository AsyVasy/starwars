// Libellés de l'interface en français ; les valeurs SWAPI restent telles quelles.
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

/** Valeurs SWAPI affichées telles quelles, sans traduction. */
export const tr = (value) => (value == null || value === '' ? '—' : String(value));

export const unknown = (v) => v == null || ['unknown', 'n/a', 'none', ''].includes(String(v).trim().toLowerCase());

export const birthYear = (v) => tr(v);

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
	// Affichage fidèle à la source ; le filtre `min` ne sert qu'aux comparaisons.
	const v = s.count ? (e[s.k] || []).length : num(e[s.k]);
	if (v == null) return unknown(e[s.k]) ? 'Inconnu' : String(e[s.k]);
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
		['gravity', 'Gravité', tr],
	],
	starships: [
		['model', 'Modèle'],
		['starship_class', 'Classe', tr],
		['manufacturer', 'Constructeur'],
		['consumables', 'Autonomie', tr],
	],
	vehicles: [
		['model', 'Modèle'],
		['vehicle_class', 'Classe', tr],
		['manufacturer', 'Constructeur'],
		['consumables', 'Autonomie', tr],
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
export const nameOf = (e) => e._name;

export const filmLabel = (f) => `Épisode ${['', 'I', 'II', 'III', 'IV', 'V', 'VI'][f.episode_id]}`;

// Noms de régions conservés tels que dans la source.
export const regionFr = (r) => r;
