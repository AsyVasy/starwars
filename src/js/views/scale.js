import { $, $$, esc, fmt, num } from '../util';
import { tr, nameOf } from '../i18n';
import { href, sectionTitle } from '../components';
import { blueprint } from '../glyphs';

export default function scale(root, db) {
	root.dataset.title = 'À l’échelle';
	const craft = [...db.starships, ...db.vehicles].filter((e) => num(e.length) > 0);
	const people = db.people.filter((p) => num(p.height) > 0).sort((a, b) => num(a.height) - num(b.height));
	const state = { set: 'starships', mode: 'log' };
	const byLen = (a, b) => num(b.length) - num(a.length);
	const sorted = [...craft].sort(byLen);
	const pickA = sorted.find((e) => e._name === 'Star Destroyer') || sorted[0];
	const pickB = sorted.find((e) => e._name === 'Millennium Falcon') || sorted[sorted.length - 1];

	root.innerHTML = `
	<section class="page">
		${sectionTitle('Gabarits', 'Toute la flotte, à l’échelle', 'En échelle logarithmique, chaque graduation multiplie la taille par dix. Passe en échelle réelle pour mesurer l’écart vertigineux entre un chasseur et une station de combat.')}
		<div class="toolbar">
			<div class="seg" id="sc-set">
				<button data-v="starships" class="active">Vaisseaux</button>
				<button data-v="vehicles">Véhicules</button>
				<button data-v="all">Tout</button>
			</div>
			<div class="seg" id="sc-mode">
				<button data-v="log" class="active">Échelle logarithmique</button>
				<button data-v="lin">Échelle réelle</button>
			</div>
		</div>
		<div class="bars" id="sc-bars"></div>
	</section>

	<section class="page">
		${sectionTitle('Côte à côte', 'Deux engins, la même règle', 'Les deux silhouettes sont dessinées à la même échelle.')}
		<div class="toolbar">
			<label class="field"><span>Engin A</span><select id="sc-a">${sorted.map((e) => `<option value="${e._key}" ${e === pickA ? 'selected' : ''}>${esc(e._name)} (${fmt(num(e.length))} m)</option>`).join('')}</select></label>
			<label class="field"><span>Engin B</span><select id="sc-b">${sorted.map((e) => `<option value="${e._key}" ${e === pickB ? 'selected' : ''}>${esc(e._name)} (${fmt(num(e.length))} m)</option>`).join('')}</select></label>
		</div>
		<div class="side" id="sc-side"></div>
	</section>

	<section class="page">
		${sectionTitle('Toise', 'Tous les personnages, du plus petit au plus grand', `${people.length} personnages dont la taille est connue. La ligne pointillée marque 1,80 m.`)}
		<div class="toise" id="sc-toise"></div>
		<p class="toise-label" id="sc-toise-label">Survole une barre pour voir le personnage.</p>
	</section>`;

	/* ---------- barres ---------- */
	const bars = $('#sc-bars', root);
	const renderBars = () => {
		const list = craft.filter((e) => state.set === 'all' || e._type === state.set).sort(byLen);
		const max = num(list[0].length);
		const min = Math.min(...list.map((e) => num(e.length)));
		const lmin = Math.log10(min) - 0.2, lmax = Math.log10(max);
		bars.innerHTML = list
			.map((e) => {
				const len = num(e.length);
				const w = state.mode === 'log' ? 4 + ((Math.log10(len) - lmin) / (lmax - lmin)) * 96 : Math.max(0.25, (len / max) * 100);
				return `<a class="bar-row t-${e._type}" href="${href(e)}">
					<span class="bar-name">${esc(e._name)}<small>${esc(tr(e.starship_class || e.vehicle_class))}</small></span>
					<span class="bar-track"><i style="--w:${w}%"></i></span>
					<span class="bar-val">${fmt(len)} m</span>
				</a>`;
			})
			.join('');
	};
	const seg = (id, key) =>
		$$(`#${id} button`, root).forEach((b) =>
			b.addEventListener('click', () => {
				$$(`#${id} button`, root).forEach((x) => x.classList.toggle('active', x === b));
				state[key] = b.dataset.v;
				renderBars();
			})
		);
	seg('sc-set', 'set');
	seg('sc-mode', 'mode');
	renderBars();

	/* ---------- côte à côte ---------- */
	const side = $('#sc-side', root);
	const renderSide = () => {
		const a = db.byKey.get($('#sc-a', root).value);
		const b = db.byKey.get($('#sc-b', root).value);
		const la = num(a.length), lb = num(b.length);
		const max = Math.max(la, lb);
		const ratio = max / Math.min(la, lb);
		const one = (e, l) => {
			const pct = (l / max) * 100;
			return `<div class="side-item">
				<div class="side-shape" style="--w:${Math.max(pct, 0.4)}%">${blueprint(e, { w: 400, h: 120, label: false }).replace('xMidYMid', 'xMinYMid')}</div>
				<div class="side-cap"><a href="${href(e)}">${esc(e._name)}</a><span>${fmt(l)} m</span></div>
				${pct < 2 ? `<small class="muted">Trop petit pour être visible : ${fmt(Math.round((l / max) * 10000) / 100)} % de la longueur de l’autre.</small>` : ''}
			</div>`;
		};
		const big = la >= lb ? a : b, small = la >= lb ? b : a;
		side.innerHTML = `${one(a, la)}${one(b, lb)}
			<p class="side-ratio">${a === b ? 'C’est le même engin.' : `Il faudrait aligner <strong>${fmt(ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10)}</strong> ${esc(small._name)} pour égaler la longueur d’un ${esc(big._name)}.`}</p>`;
	};
	$('#sc-a', root).addEventListener('change', renderSide);
	$('#sc-b', root).addEventListener('change', renderSide);
	renderSide();

	/* ---------- toise ---------- */
	const maxH = num(people[people.length - 1].height);
	const n = people.length;
	const VW = 1000, VH = 300, gap = 2;
	const bw = (VW - gap * (n - 1)) / n;
	const y180 = VH - (180 / maxH) * (VH - 10);
	$('#sc-toise', root).innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none" role="img" aria-label="Tailles des personnages">
		${people
			.map((p, i) => {
				const h = (num(p.height) / maxH) * (VH - 10);
				return `<a href="${href(p)}"><rect class="tb" data-i="${i}" x="${i * (bw + gap)}" y="${VH - h}" width="${bw}" height="${h}" rx="1.5"><title>${esc(p._name)} · ${fmt(num(p.height))} cm</title></rect></a>`;
			})
			.join('')}
		<line x1="0" x2="${VW}" y1="${y180}" y2="${y180}" class="ref"/>
	</svg>`;
	const label = $('#sc-toise-label', root);
	$('#sc-toise', root).addEventListener('pointerover', (e) => {
		const i = e.target.dataset?.i;
		if (i == null) return;
		const p = people[+i];
		label.innerHTML = `<strong>${esc(p._name)}</strong> · ${fmt(num(p.height))} cm${num(p.mass) ? ` · ${fmt(num(p.mass))} kg` : ''}`;
	});
}
