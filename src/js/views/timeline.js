import { esc } from '../util';
import { keyOf } from '../data';
import { STATS, statValue, nameOf, filmLabel } from '../i18n';
import { href, sectionTitle } from '../components';
import { filmGlyph } from '../glyphs';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

export default function timeline(root, db) {
	root.dataset.title = 'Chronologie';
	const films = db.films; // triés par épisode
	const year = (f) => +f.release_date.slice(0, 4) + (+f.release_date.slice(5, 7) - 1) / 12;
	const y0 = 1975, y1 = 2007;
	const VW = 1000, top = 60, bottom = 250;
	const xRelease = (f) => 50 + ((year(f) - y0) / (y1 - y0)) * (VW - 100);
	const xEpisode = (f) => 90 + ((f.episode_id - 1) / 5) * (VW - 180);

	const ticks = [];
	for (let y = 1975; y <= 2005; y += 5) ticks.push(y);

	const curves = films
		.map((f) => {
			const xa = xRelease(f), xb = xEpisode(f);
			const prequel = f.episode_id <= 3;
			return `<a href="${href(f)}" class="tl-film ${prequel ? 'pre' : 'orig'}">
				<path d="M${xa} ${top} C${xa} ${(top + bottom) / 2}, ${xb} ${(top + bottom) / 2}, ${xb} ${bottom}" class="tl-curve"/>
				<circle cx="${xa}" cy="${top}" r="7" class="tl-dot"/>
				<circle cx="${xb}" cy="${bottom}" r="16" class="tl-ep"/>
				<text x="${xb}" y="${bottom + 5}" text-anchor="middle" class="tl-roman">${ROMAN[f.episode_id]}</text>
				<text x="${xa}" y="${top - 16}" text-anchor="middle" class="tl-year">${f.release_date.slice(0, 4)}</text>
				<text x="${xb}" y="${bottom + 40}" text-anchor="middle" class="tl-title">${esc(f.title)}</text>
			</a>`;
		})
		.join('');

	// personnages récurrents
	const filmKeys = films.map((f) => f._key);
	const recurring = db.people
		.filter((p) => p.films.length >= 3)
		.sort((a, b) => b.films.length - a.films.length || a._name.localeCompare(b._name));

	const statsF = STATS.films;
	const maxes = statsF.map((s) => Math.max(...films.map((f) => statValue(f, s))));

	root.innerHTML = `
	<section class="page">
		${sectionTitle('Chronologie', 'Deux façons de compter jusqu’à six', 'En haut, l’ordre de sortie au cinéma. En bas, l’ordre de l’histoire. La prélogie (en ambre) est sortie 22 ans après le premier film de la trilogie originale (en bleu), de 1977 à 1999, mais se déroule avant.')}
		<div class="tl panel">
			<svg viewBox="0 0 ${VW} 340" role="img" aria-label="Ordre de sortie et ordre chronologique des films">
				<line x1="40" x2="${VW - 40}" y1="${top}" y2="${top}" class="tl-axis"/>
				${ticks.map((t) => `<line x1="${50 + ((t - y0) / (y1 - y0)) * (VW - 100)}" x2="${50 + ((t - y0) / (y1 - y0)) * (VW - 100)}" y1="${top - 4}" y2="${top + 4}" class="tl-axis"/>`).join('')}
				<text x="40" y="16" class="tl-cap">Sortie en salle</text>
				<text x="40" y="${bottom + 72}" class="tl-cap">Ordre de l’histoire</text>
				${curves}
			</svg>
		</div>
	</section>

	<section class="page">
		${sectionTitle('Casting', 'Qui apparaît dans quel épisode ?', `${recurring.length} personnages présents dans au moins trois films.`)}
		<div class="matrix panel">
			<div class="mx-row mx-head"><span></span>${films.map((f) => `<a href="${href(f)}" title="${esc(f.title)}">${ROMAN[f.episode_id]}</a>`).join('')}<span>Total</span></div>
			${recurring
				.map((p) => {
					const mine = new Set(p.films.map(keyOf));
					return `<div class="mx-row"><a class="mx-name" href="${href(p)}">${esc(nameOf(p))}</a>${filmKeys
						.map((k) => `<span class="mx-cell ${mine.has(k) ? 'on' : ''}"></span>`)
						.join('')}<span class="mx-total">${p.films.length}</span></div>`;
				})
				.join('')}
		</div>
	</section>

	<section class="page">
		${sectionTitle('Films', 'Ce que contient chaque épisode')}
		<div class="film-cards">
			${films
				.map(
					(f) => `<a class="film-card" href="${href(f)}">
					${filmGlyph(f, 72)}
					<div>
						<span class="kicker">${filmLabel(f)} · ${f.release_date.slice(0, 4)}</span>
						<h3>${esc(f.title)}</h3>
						<p class="muted">Réalisé par ${esc(f.director)}</p>
						<ul class="mini-bars">
							${statsF
								.map((s, i) => `<li><span>${s.label}</span><i style="--w:${(statValue(f, s) / maxes[i]) * 100}%"></i><b>${statValue(f, s)}</b></li>`)
								.join('')}
						</ul>
					</div>
				</a>`
				)
				.join('')}
		</div>
	</section>`;
}
