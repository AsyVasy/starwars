// Génère src/data/galaxy.json à partir du jeu de données
// « Star Wars Galactic Map Project » (coordonnées de grille issues de Wookieepedia).
//   curl -L -o planets.json https://raw.githubusercontent.com/parzivail/SWGalacticMap/master/planets.json
//   node scripts/build-galaxy.js planets.json
const fs = require('fs');
const path = require('path');

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// Noms SWAPI qui diffèrent du jeu de données.
const ALIAS = { 'Yavin IV': 'Yavin', Iktotch: 'Iktotchon' };
const SWAPI = ['Tatooine', 'Alderaan', 'Yavin IV', 'Hoth', 'Dagobah', 'Bespin', 'Endor', 'Naboo', 'Coruscant', 'Kamino', 'Geonosis', 'Utapau', 'Mustafar', 'Kashyyyk', 'Polis Massa', 'Mygeeto', 'Felucia', 'Cato Neimoidia', 'Saleucami', 'Stewjon', 'Eriadu', 'Corellia', 'Rodia', 'Nal Hutta', 'Dantooine', 'Bestine IV', 'Ord Mantell', 'Trandosha', 'Socorro', 'Mon Cala', 'Chandrila', 'Sullust', 'Toydaria', 'Malastare', 'Dathomir', 'Ryloth', 'Aleen Minor', 'Vulpter', 'Troiken', 'Tund', 'Haruun Kal', 'Cerea', 'Glee Anselm', 'Iridonia', 'Tholoth', 'Iktotch', 'Quermia', 'Dorin', 'Champala', 'Mirial', 'Serenno', 'Concord Dawn', 'Zolan', 'Ojom', 'Skako', 'Muunilinst', 'Shili', 'Kalee', 'Umbara'];

const regions = [...new Set(src.map((p) => p.Region))];
const round = (v) => Math.round(v * 1000) / 1000;
// La colonne C correspond à X = 0. Quand X contredit la coordonnée lisible
// (ex. « F-10 »), c'est la coordonnée lisible qui fait foi.
const pos = (p) => {
	const m = String(p.Coord || '').match(/^([A-Z])-(\d+)$/);
	const x = m ? m[1].charCodeAt(0) - 67 : p.X;
	const y = m ? +m[2] : p.Y;
	return [round(x + Math.min(p.SubGridX, 0.999)), round(y + Math.min(p.SubGridY, 0.999))];
};


const planets = {};
for (const name of SWAPI) {
	const p = src.find((x) => norm(x.Name) === norm(ALIAS[name] || name));
	if (!p) throw new Error('Introuvable : ' + name);
	planets[name] = { pos: pos(p), coord: p.Coord, region: p.Region, sector: p.Sector || null, system: p.Name };
}

const systems = src.filter((p) => p.X != null && p.Y != null).map((p) => [...pos(p), regions.indexOf(p.Region)]);
const out = { source: 'https://github.com/parzivail/SWGalacticMap', regions, planets, systems };
const dest = path.join(__dirname, '..', 'src', 'data', 'galaxy.json');
fs.writeFileSync(dest, JSON.stringify(out));
console.log(`${Object.keys(planets).length} planètes, ${systems.length} systèmes → ${dest}`);
