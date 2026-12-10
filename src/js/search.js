// Palette de recherche globale (touche « / » ou Ctrl/Cmd + K).
import { $, esc, norm } from './util';
import { TYPES, nameOf } from './i18n';
import { href } from './components';

let db, dialog, input, list, items = [], cursor = 0;

export function initSearch(database) {
	db = database;
	dialog = $('#search');
	input = $('#search-input');
	list = $('#search-results');
	input.addEventListener('input', update);
	input.addEventListener('keydown', onKey);
	dialog.addEventListener('click', (e) => {
		if (e.target === dialog) close();
	});
	list.addEventListener('click', (e) => {
		if (e.target.closest('a')) close();
	});
}

export function openSearch(prefill = '') {
	if (!dialog) return;
	dialog.hidden = false;
	document.body.classList.add('modal-open');
	input.value = prefill;
	update();
	input.focus();
	requestAnimationFrame(() => input.focus());
}

function close() {
	dialog.hidden = true;
	document.body.classList.remove('modal-open');
}

function update() {
	const q = norm(input.value.trim());
	if (!q) {
		items = [];
		list.innerHTML = `<li class="hint">Tape un nom : <em>Yoda</em>, <em>Hoth</em>, <em>Millennium</em>… ou une classe : <em>starfighter</em>, <em>walker</em>.</li>`;
		return;
	}
	const scored = [];
	for (const e of db.all) {
		const n = norm(nameOf(e));
		const extra = norm([e.model, e.starship_class, e.vehicle_class, e.classification, e.director].filter(Boolean).join(' '));
		let s = -1;
		if (n.startsWith(q)) s = 3;
		else if (n.split(/[\s-]/).some((w) => w.startsWith(q))) s = 2;
		else if (n.includes(q)) s = 1;
		else if (extra.includes(q)) s = 0;
		if (s >= 0) scored.push([s, e]);
	}
	scored.sort((a, b) => b[0] - a[0] || nameOf(a[1]).localeCompare(nameOf(b[1])));
	items = scored.slice(0, 40).map((x) => x[1]);
	cursor = 0;
	list.innerHTML = items.length
		? items
				.map(
					(e, i) => `<li><a href="${href(e)}" class="${i === 0 ? 'on' : ''}" data-i="${i}">
						<span class="badge t-${e._type}">${TYPES[e._type].single}</span>${esc(nameOf(e))}
					</a></li>`
				)
				.join('')
		: `<li class="hint">Aucun résultat dans les archives pour « ${esc(input.value)} ».</li>`;
}

function onKey(e) {
	if (e.key === 'Escape') return close();
	if (!items.length) return;
	if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
		e.preventDefault();
		cursor = (cursor + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
		list.querySelectorAll('a').forEach((a, i) => a.classList.toggle('on', i === cursor));
		list.querySelector('a.on')?.scrollIntoView({ block: 'nearest' });
	}
	if (e.key === 'Enter') {
		location.hash = href(items[cursor]);
		close();
	}
}

addEventListener('keydown', (e) => {
	if (e.key === 'Escape' && dialog && !dialog.hidden) close();
});
