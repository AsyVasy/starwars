import { $, esc, norm } from '../util';
import { resolve, keyOf } from '../data';
import { TYPES, TYPE_ORDER, STATS, FILTER, statValue, statText, tr, nameOf, filmLabel } from '../i18n';
import { card, hydrate } from '../components';

const defaultExtra = (db, e) => {
	switch (e._type) {
		case 'people': {
			const hw = resolve(db, e.homeworld)[0];
			return hw ? nameOf(hw) : '';
		}
		case 'planets':
			return tr(e.climate);
		case 'starships':
			return tr(e.starship_class);
		case 'vehicles':
			return tr(e.vehicle_class);
		case 'species':
			return tr(e.classification);
		case 'films':
			return `${filmLabel(e)} · ${e.release_date.slice(0, 4)}`;
	}
	return '';
};

function filterValues(e, f) {
	const raw = String(e[f.k] ?? '').toLowerCase();
	return f.split ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [raw.trim()];
}

export default function explorer(root, db, { type }) {
	const key = `explorer:${type}`;
	const state = Object.assign({ q: '', filter: '', film: '', sort: 'name', dir: 1 }, JSON.parse(sessionStorage.getItem(key) || '{}'));
	const f = FILTER[type];
	const stats = STATS[type];
	root.dataset.title = TYPES[type].label;

	let options = [];
	if (f) {
		const counts = new Map();
		for (const e of db[type]) for (const v of filterValues(e, f)) counts.set(v, (counts.get(v) || 0) + 1);
		options = [...counts].sort((a, b) => b[1] - a[1]);
	}

	root.innerHTML = `
	<section class="page">
		<div class="tabs" role="tablist">
			${TYPE_ORDER.map((t) => `<a role="tab" class="tab ${t === type ? 'active' : ''}" href="#/explorer/${t}" aria-selected="${t === type}">${TYPES[t].glyph} ${TYPES[t].label}<small>${db[t].length}</small></a>`).join('')}
		</div>
		<div class="toolbar">
			<label class="field grow"><span>Filtrer par nom</span><input id="ex-q" type="search" placeholder="Ex. ${esc(nameOf(db[type][1] || db[type][0]))}" value="${esc(state.q)}"/></label>
			${
				f
					? `<label class="field"><span>${f.label}</span><select id="ex-filter"><option value="">Tous</option>${options
							.map(([v, n]) => `<option value="${esc(v)}" ${state.filter === v ? 'selected' : ''}>${esc(tr(v))} (${n})</option>`)
							.join('')}</select></label>`
					: ''
			}
			${
				type !== 'films'
					? `<label class="field"><span>Présent dans</span><select id="ex-film"><option value="">Tous les films</option>${db.films
							.map((fl) => `<option value="${fl._key}" ${state.film === fl._key ? 'selected' : ''}>${filmLabel(fl)} · ${esc(fl.title)}</option>`)
							.join('')}</select></label>`
					: ''
			}
			<label class="field"><span>Trier par</span><select id="ex-sort">
				<option value="name">Nom</option>
				${stats.map((s) => `<option value="${s.k}" ${state.sort === s.k ? 'selected' : ''}>${s.label}</option>`).join('')}
			</select></label>
			<button id="ex-dir" class="btn icon" type="button" title="Inverser l’ordre" aria-label="Inverser l’ordre">${state.dir > 0 ? '↓' : '↑'}</button>
		</div>
		<p class="result-count" id="ex-count"></p>
		<div class="grid" id="ex-grid"></div>
	</section>`;

	const grid = $('#ex-grid', root);
	const count = $('#ex-count', root);

	const render = () => {
		sessionStorage.setItem(key, JSON.stringify(state));
		const q = norm(state.q);
		let list = db[type].filter((e) => {
			if (q && !norm(nameOf(e)).includes(q)) return false;
			if (state.filter && f && !filterValues(e, f).includes(state.filter)) return false;
			if (state.film && !(e.films || []).some((u) => keyOf(u) === state.film)) return false;
			return true;
		});
		const s = stats.find((x) => x.k === state.sort);
		if (s) {
			list = list
				.map((e) => [statValue(e, s), e])
				.sort((a, b) => (a[0] == null) - (b[0] == null) || (b[0] - a[0]) * state.dir)
				.map((x) => x[1]);
		} else {
			list = [...list].sort((a, b) => (type === 'films' ? a.episode_id - b.episode_id : nameOf(a).localeCompare(nameOf(b), 'fr')) * state.dir);
		}
		count.textContent = `${list.length} ${list.length > 1 ? 'résultats' : 'résultat'}`;
		grid.innerHTML = list.length
			? list.map((e) => card(e, esc(s ? `${s.label} : ${statText(e, s)}` : defaultExtra(db, e)))).join('')
			: `<p class="empty">Rien ne correspond. Essaie d’enlever un filtre.</p>`;
		hydrate(grid, db);
	};

	$('#ex-q', root).addEventListener('input', (e) => {
		state.q = e.target.value;
		render();
	});
	$('#ex-filter', root)?.addEventListener('change', (e) => {
		state.filter = e.target.value;
		render();
	});
	$('#ex-film', root)?.addEventListener('change', (e) => {
		state.film = e.target.value;
		render();
	});
	$('#ex-sort', root).addEventListener('change', (e) => {
		state.sort = e.target.value;
		state.dir = 1;
		$('#ex-dir', root).textContent = '↓';
		render();
	});
	$('#ex-dir', root).addEventListener('click', (e) => {
		state.dir *= -1;
		e.currentTarget.textContent = state.dir > 0 ? '↓' : '↑';
		render();
	});
	render();
}
