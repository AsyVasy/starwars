import { $, esc } from '../util';
import { get } from '../data';
import { TYPES, STATS, statValue, statText, nameOf, tr } from '../i18n';
import { visual, hydrate, href, sectionTitle } from '../components';

const TYPES_OK = ['people', 'starships', 'vehicles', 'planets', 'species'];
const DEFAULTS = {
	people: ['1', '4'],
	starships: ['12', '13'],
	vehicles: ['14', '19'],
	planets: ['1', '4'],
	species: ['1', '3'],
};

function sub(e) {
	if (e._type === 'starships' || e._type === 'vehicles') return tr(e.starship_class || e.vehicle_class);
	if (e._type === 'planets') return tr(e.climate);
	if (e._type === 'species') return tr(e.classification);
	return TYPES[e._type].single;
}

export default function duel(root, db, params) {
	const type = TYPES_OK.includes(params.type) ? params.type : 'people';
	const list = [...db[type]].sort((x, y) => nameOf(x).localeCompare(nameOf(y), 'fr'));
	const valid = (id) => id && get(db, type, id);
	let [da, dbb] = DEFAULTS[type].map((id) => (valid(id) ? id : null));
	da = da || list[0]._id;
	dbb = dbb || list[1]._id;
	let a = valid(params.a) ? params.a : da;
	let b = valid(params.b) ? params.b : a === dbb ? da : dbb;
	root.dataset.title = 'Duel';

	const options = (sel) => list.map((e) => `<option value="${e._id}" ${e._id === sel ? 'selected' : ''}>${esc(nameOf(e))}</option>`).join('');

	root.innerHTML = `
	<section class="page">
		${sectionTitle('Duel', 'Qui l’emporte ?', 'Choisis deux adversaires de la même catégorie. Chaque statistique connue rapporte un point.')}
		<div class="tabs">
			${TYPES_OK.map((t) => `<a class="tab ${t === type ? 'active' : ''}" href="#/duel/${t}">${TYPES[t].glyph} ${TYPES[t].label}</a>`).join('')}
		</div>
		<div class="duel">
			<div class="duel-side left">
				<select id="du-a" aria-label="Premier adversaire">${options(a)}</select>
				<div class="duel-card" id="du-ca"></div>
			</div>
			<div class="duel-vs"><span>VS</span><strong id="du-score"></strong></div>
			<div class="duel-side right">
				<select id="du-b" aria-label="Second adversaire">${options(b)}</select>
				<div class="duel-card" id="du-cb"></div>
			</div>
		</div>
		<div class="duel-rows" id="du-rows"></div>
		<div class="center"><button class="btn" id="du-rand" type="button">Adversaires au hasard</button></div>
	</section>`;

	let stops = [];
	const render = () => {
		stops.forEach((s) => s());
		const A = get(db, type, a), B = get(db, type, b);
		history.replaceState(null, '', `#/duel/${type}/${a}/${b}`);
		const head = (e) => `<a href="${href(e)}" class="duel-visual">${visual(e, type === 'planets' ? 170 : type === 'starships' || type === 'vehicles' ? 120 : 140, { spin: true })}</a>
			<h3>${esc(nameOf(e))}</h3><p class="muted">${esc(sub(e))}</p>`;
		$('#du-ca', root).innerHTML = head(A);
		$('#du-cb', root).innerHTML = head(B);

		let sa = 0, sb = 0;
		const rows = STATS[type].map((s) => {
			const va = statValue(A, s), vb = statValue(B, s);
			const max = Math.max(va || 0, vb || 0) || 1;
			let win = 0;
			if (va != null && vb != null && va !== vb) win = (va > vb) === (s.better !== -1) ? -1 : 1;
			if (win < 0) sa++;
			if (win > 0) sb++;
			// pour l'hyperdrive, une barre plus longue doit rester « meilleure »
			const wa = va == null ? 0 : s.better === -1 ? (Math.min(va, vb ?? va) / va) * 100 : (va / max) * 100;
			const wb = vb == null ? 0 : s.better === -1 ? (Math.min(vb, va ?? vb) / vb) * 100 : (vb / max) * 100;
			return `<div class="duel-row">
				<span class="dv ${win < 0 ? 'win' : ''}">${statText(A, s)}</span>
				<span class="dbar left ${win < 0 ? 'win' : ''}"><i style="--w:${Math.max(wa, va == null ? 0 : 2)}%"></i></span>
				<span class="dlabel">${s.label}</span>
				<span class="dbar right ${win > 0 ? 'win' : ''}"><i style="--w:${Math.max(wb, vb == null ? 0 : 2)}%"></i></span>
				<span class="dv ${win > 0 ? 'win' : ''}">${statText(B, s)}</span>
			</div>`;
		});
		$('#du-rows', root).innerHTML = rows.join('');
		$('#du-score', root).textContent = `${sa} – ${sb}`;
		$('#du-ca', root).classList.toggle('winner', sa > sb);
		$('#du-cb', root).classList.toggle('winner', sb > sa);
		stops = [hydrate(root, db)];
	};

	$('#du-a', root).addEventListener('change', (e) => {
		a = e.target.value;
		render();
	});
	$('#du-b', root).addEventListener('change', (e) => {
		b = e.target.value;
		render();
	});
	$('#du-rand', root).addEventListener('click', () => {
		const pickId = () => list[Math.floor(Math.random() * list.length)]._id;
		a = pickId();
		do b = pickId();
		while (b === a);
		$('#du-a', root).value = a;
		$('#du-b', root).value = b;
		render();
	});
	render();
	return () => stops.forEach((s) => s());
}
