import { $, $$, esc } from './util';
import { loadDB } from './data';
import { TYPES } from './i18n';
import { createStarfield } from './starfield';
import { openSearch, initSearch } from './search';
import home from './views/home';
import explorer from './views/explorer';
import detail from './views/detail';
import galaxy from './views/galaxy';
import scale from './views/scale';
import timeline from './views/timeline';

const view = $('#view');
const sky = createStarfield($('#sky'));
let db, cleanup = null, first = true;

/* ---------- écran de démarrage ---------- */

const LABELS = { films: 'films', people: 'personnages', planets: 'planètes', species: 'espèces', starships: 'vaisseaux', vehicles: 'véhicules' };

async function boot() {
	const log = $('#boot-log');
	const bar = $('#boot-bar');
	const line = (txt, cls = '') => {
		const li = document.createElement('li');
		li.className = cls;
		li.textContent = txt;
		log.append(li);
	};
	line('Connexion au réseau HoloNet…');
	try {
		db = await loadDB((type, n, progress, cached) => {
			line(`${cached ? 'Cache local' : 'Réception'} · ${LABELS[type]} : ${n}`, 'ok');
			bar.style.transform = `scaleX(${progress})`;
		});
		line('Archives déverrouillées.', 'ok strong');
	} catch (e) {
		line('Impossible de joindre les archives. Vérifie ta connexion puis recharge la page.', 'err');
		console.error(e);
		return;
	}
	initSearch(db);
	setTimeout(() => {
		document.body.classList.add('ready');
		route();
	}, 450);
}

/* ---------- routeur ---------- */

function match(hash) {
	const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
	const [a, b, c, d] = parts;
	if (!a) return [home, {}];
	if (a === 'explorer' && TYPES[b]) return [explorer, { type: b }];
	if (a === 'galaxie') return [galaxy, { a: b }];
	if (a === 'echelle') return [scale, {}];
	if (a === 'chronologie') return [timeline, {}];
	if (TYPES[a] && b) return [detail, { type: a, id: b }];
	if (TYPES[a]) return [explorer, { type: a }];
	return [notFound, {}];
}

function notFound(root) {
	root.innerHTML = `<section class="page narrow center">
		<p class="kicker">Erreur 404</p>
		<h1 class="display">Ces données ne sont pas dans les archives.</h1>
		<p class="lead">Peut-être ont-elles été effacées par un archiviste trop zélé.</p>
		<a class="btn" href="#/">Retour à l'accueil</a>
	</section>`;
}

function route() {
	if (!db) return;
	if (cleanup) {
		try {
			cleanup();
		} catch (e) {
			console.error(e);
		}
		cleanup = null;
	}
	const [render, params] = match(location.hash);
	if (!first) sky.warp();
	first = false;

	view.classList.remove('enter');
	void view.offsetWidth;
	view.classList.add('enter');
	view.innerHTML = '';
	cleanup = render(view, db, params) || null;
	window.scrollTo({ top: 0, behavior: 'instant' });

	const path = location.hash.replace(/^#\/?/, '').split('/')[0];
	for (const a of $$('.nav a')) {
		const target = a.getAttribute('href').replace(/^#\/?/, '').split('/')[0];
		a.classList.toggle('active', target === path || (target === 'explorer' && !!TYPES[path]));
	}
	$('.nav').classList.remove('open');
	document.title = (view.dataset.title ? view.dataset.title + ' · ' : '') + 'HoloNet · Archives galactiques';
	delete view.dataset.title;
}

addEventListener('hashchange', route);

/* ---------- en-tête ---------- */

$('#search-btn').addEventListener('click', () => openSearch());
// Champ de l'accueil : la saisie ouvre la recherche globale avec le texte tapé.
document.addEventListener('input', (e) => {
	if (e.target.id !== 'hero-search') return;
	const v = e.target.value;
	e.target.value = '';
	openSearch(v);
});
$('#menu-btn').addEventListener('click', () => $('.nav').classList.toggle('open'));
addEventListener('keydown', (e) => {
	const typing = /input|textarea|select/i.test(document.activeElement?.tagName || '');
	if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
		e.preventDefault();
		openSearch();
	}
});

$('#year').textContent = esc(new Date().getFullYear());
boot();
