// Rendu procédural des planètes : une texture générée à partir du climat
// et du terrain SWAPI, projetée sur une sphère éclairée.
import { hash, clamp, lerp, reducedMotion, num } from './util';

/* ---------- bruit ---------- */

function h3(x, y, z, seed) {
	let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);

function vnoise(x, y, z, seed) {
	const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
	const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
	const c = (dx, dy, dz) => h3(xi + dx, yi + dy, zi + dz, seed);
	const x00 = lerp(c(0, 0, 0), c(1, 0, 0), xf);
	const x10 = lerp(c(0, 1, 0), c(1, 1, 0), xf);
	const x01 = lerp(c(0, 0, 1), c(1, 0, 1), xf);
	const x11 = lerp(c(0, 1, 1), c(1, 1, 1), xf);
	return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf);
}

function fbm(x, y, z, seed, oct = 5) {
	let sum = 0, amp = 0.5, f = 1, norm = 0;
	for (let i = 0; i < oct; i++) {
		sum += amp * vnoise(x * f, y * f, z * f, seed + i * 31);
		norm += amp;
		amp *= 0.5;
		f *= 2.03;
	}
	return sum / norm;
}

/* ---------- style d'une planète ---------- */

const BIOMES = [
	[/desert|dune|sand/, [214, 176, 118]],
	[/ice|glacier|tundra|snow/, [226, 236, 246]],
	[/jungle|rainforest|forest|verdant|vine/, [44, 108, 54]],
	[/swamp|bog/, [72, 86, 50]],
	[/grass|plain|savann|field|hill|scrub|mesa/, [118, 158, 78]],
	[/mountain|canyon|cliff|plateau|rock|valley|cave|arch|sinkhole/, [126, 108, 92]],
	[/barren|ash|airless|asteroid/, [112, 108, 104]],
	[/fungus/, [146, 88, 158]],
	[/volcan|lava/, [58, 40, 36]],
	[/city|cities|urban/, [128, 128, 136]],
	[/acid|toxic/, [150, 168, 58]],
];

const STYLE_CACHE = new Map();

export function planetStyle(p) {
	if (STYLE_CACHE.has(p._key)) return STYLE_CACHE.get(p._key);
	const terrain = String(p.terrain || '').toLowerCase();
	const climate = String(p.climate || '').toLowerCase();
	const seed = hash(p._name);
	const s = { seed, land: [], water: -1, caps: 0, clouds: 0, lights: 0, lava: false, gas: false, atmo: [120, 170, 255] };

	if (terrain.includes('gas giant')) {
		s.gas = true;
		s.atmo = [255, 214, 160];
	}
	for (const part of terrain.split(',')) {
		for (const [re, col] of BIOMES) if (re.test(part) && !s.land.includes(col)) s.land.push(col);
	}
	if (!s.land.length) {
		if (/arid/.test(climate)) s.land.push(BIOMES[0][1]);
		else if (/frozen|frigid|artic/.test(climate)) s.land.push(BIOMES[1][1]);
		else if (/temperate|tropical/.test(climate)) s.land.push(BIOMES[4][1], BIOMES[5][1]);
	}

	const sw = num(p.surface_water);
	if (/ocean|sea|lake|reef|island|river/.test(terrain) || (sw != null && sw > 0)) {
		const frac = sw != null ? sw / 100 : 0.4;
		s.water = clamp(0.32 + frac * 0.36, 0.3, 0.72);
		if (terrain.trim() === 'ocean') s.water = 0.95;
	}
	if (/frozen|frigid|artic|subartic/.test(climate)) s.caps = 0.45;
	else if (/temperate/.test(climate)) s.caps = 0.82;
	else s.caps = 0.93;

	if (/temperate|tropical|humid|moist|murky|windy/.test(climate) || s.water > 0) s.clouds = 0.55;
	if (/murky|toxic|polluted/.test(climate + terrain)) s.clouds = 0.85;
	if (/city|cities|urban/.test(terrain)) s.lights = terrain.startsWith('cityscape') ? 1 : 0.45;
	if (/volcan|lava/.test(terrain) && /hot|superheated/.test(climate)) s.lava = true;

	if (s.water > 0) s.atmo = [110, 170, 255];
	else if (s.lava) s.atmo = [255, 110, 60];
	else if (/desert|arid/.test(terrain + climate)) s.atmo = [255, 196, 140];
	else if (/ice|frozen|frigid/.test(terrain + climate)) s.atmo = [200, 230, 255];
	if (/toxic|polluted|acid/.test(terrain + climate)) s.atmo = [190, 210, 90];
	if (/airless/.test(terrain)) s.atmo = null;

	s.mystery = !s.land.length && !s.gas && s.water < 0;
	if (s.mystery) {
		s.land.push([84, 78, 104], [54, 50, 70]);
		s.atmo = [170, 140, 255];
		s.clouds = 0;
	}
	STYLE_CACHE.set(p._key, s);
	return s;
}

/** Couleur dominante (pour la carte galactique et les pastilles). */
export function planetColor(p) {
	const s = planetStyle(p);
	if (s.gas) return [228, 186, 130];
	if (s.lava) return [255, 120, 60];
	if (s.water > 0.6) return [70, 130, 220];
	const c = s.land[0] || [150, 150, 160];
	return s.water > 0 ? c.map((v, i) => Math.round(lerp(v, [70, 130, 220][i], 0.35))) : c;
}

/* ---------- texture équirectangulaire ---------- */

const TEX_CACHE = new Map();

function makeTexture(p, W) {
	const key = p._key + ':' + W;
	if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
	const s = planetStyle(p);
	const H = W / 2;
	const col = new Uint8ClampedArray(W * H * 3);
	const glow = new Float32Array(W * H); // lumières de villes / lave
	const cloud = new Float32Array(W * H);
	const seed = s.seed;
	const freq = 1.7 + (seed % 100) / 100;

	for (let y = 0; y < H; y++) {
		const lat = (y / H - 0.5) * Math.PI;
		const cl = Math.cos(lat), sl = Math.sin(lat);
		for (let x = 0; x < W; x++) {
			const lon = (x / W) * Math.PI * 2;
			const px = cl * Math.cos(lon), py = sl, pz = cl * Math.sin(lon);
			const i = y * W + x;
			let r, g, b;

			if (s.gas) {
				const turb = fbm(px * 2.5, py * 2.5, pz * 2.5, seed, 4);
				const band = 0.5 + 0.5 * Math.sin(py * 14 + turb * 5 + (seed % 7));
				const t = band * 0.8 + turb * 0.4;
				r = lerp(176, 246, t);
				g = lerp(120, 222, t);
				b = lerp(80, 176, t);
				if ((seed & 1) === 0) [r, g, b] = [r * 0.95, g * 0.9, b * 1.05];
			} else {
				const e = fbm(px * freq, py * freq, pz * freq, seed);
				const bio = fbm(px * 1.1 + 9, py * 1.1, pz * 1.1, seed + 7, 3);
				const n = s.land.length;
				const f = clamp(bio * 1.6 - 0.3, 0, 0.999) * (n - 1);
				const a = s.land[Math.floor(f)] || s.land[0];
				const c = s.land[Math.min(n - 1, Math.floor(f) + 1)] || a;
				const t = f - Math.floor(f);
				const shade = 0.7 + (e - 0.5) * 1.2;
				r = lerp(a[0], c[0], t) * shade;
				g = lerp(a[1], c[1], t) * shade;
				b = lerp(a[2], c[2], t) * shade;

				if (s.water > 0 && e < s.water) {
					const d = clamp((s.water - e) / 0.25, 0, 1);
					r = lerp(60, 14, d);
					g = lerp(130, 40, d);
					b = lerp(190, 96, d);
				}
				if (s.lava && e < 0.47) {
					const heat = clamp((0.47 - e) / 0.08, 0, 1);
					glow[i] = heat;
					r = lerp(r, 255, heat);
					g = lerp(g, 96, heat);
					b = lerp(b, 20, heat);
				}
				if (s.lights) {
					const city = fbm(px * 9, py * 9, pz * 9, seed + 3, 3);
					if (city > 1 - 0.5 * s.lights && (s.water < 0 || e >= s.water)) glow[i] = (city - (1 - 0.5 * s.lights)) * 4;
				}
				const capEdge = s.caps + (fbm(px * 4, py * 4, pz * 4, seed + 5, 3) - 0.5) * 0.12;
				const ice = clamp((Math.abs(sl) - capEdge) / 0.05, 0, 1) * 0.9;
				if (ice > 0) {
					r = lerp(r, 236, ice);
					g = lerp(g, 242, ice);
					b = lerp(b, 250, ice);
				}
			}
			if (s.clouds) {
				const c = fbm(px * 2.6 + 3, py * 4.2, pz * 2.6, seed + 11, 4);
				cloud[i] = clamp((c - (1 - s.clouds * 0.62)) * 2.6, 0, 0.9);
			}
			col[i * 3] = r;
			col[i * 3 + 1] = g;
			col[i * 3 + 2] = b;
		}
	}
	const tex = { W, H, col, glow, cloud, style: s };
	TEX_CACHE.set(key, tex);
	return tex;
}

/* ---------- projection sur la sphère ---------- */

const L = (() => {
	const v = [-0.62, -0.38, 0.69];
	const m = Math.hypot(...v);
	return v.map((x) => x / m);
})();

function makeGeometry(S) {
	const R = S * 0.42;
	const c = S / 2;
	const geo = { S, R, u: new Float32Array(S * S), v: new Float32Array(S * S), nz: new Float32Array(S * S), d: new Float32Array(S * S), lit: new Float32Array(S * S) };
	for (let y = 0; y < S; y++) {
		for (let x = 0; x < S; x++) {
			const i = y * S + x;
			const nx = (x + 0.5 - c) / R, ny = (y + 0.5 - c) / R;
			const d2 = nx * nx + ny * ny;
			geo.d[i] = Math.sqrt(d2);
			if (d2 > 1) {
				geo.nz[i] = -1;
				const a = Math.atan2(ny, nx);
				geo.lit[i] = clamp(Math.cos(a) * L[0] + Math.sin(a) * L[1] + 0.35, 0, 1);
				continue;
			}
			const nz = Math.sqrt(1 - d2);
			geo.nz[i] = nz;
			geo.u[i] = Math.atan2(nx, nz) / (Math.PI * 2);
			geo.v[i] = 0.5 + Math.asin(ny) / Math.PI;
			geo.lit[i] = nx * L[0] + ny * L[1] + nz * L[2];
		}
	}
	return geo;
}

function paint(ctx, geo, tex, rot) {
	const { S, u, v, nz, d, lit } = geo;
	const { W, H, col, glow, cloud, style } = tex;
	const img = ctx.createImageData(S, S);
	const out = img.data;
	const atmo = style.atmo;
	for (let i = 0; i < S * S; i++) {
		const o = i * 4;
		if (nz[i] < 0) {
			// halo atmosphérique hors du disque
			if (!atmo) continue;
			const k = (d[i] - 1) / 0.1;
			if (k >= 1) continue;
			const a = Math.pow(1 - k, 2.2) * (0.15 + 0.75 * lit[i]);
			out[o] = atmo[0];
			out[o + 1] = atmo[1];
			out[o + 2] = atmo[2];
			out[o + 3] = a * 200;
			continue;
		}
		const tx = Math.floor((((u[i] + rot) % 1) + 1) % 1 * W) % W;
		const ty = clamp(Math.floor(v[i] * H), 0, H - 1);
		const ti = ty * W + tx;
		const diff = Math.max(0, lit[i]);
		const shade = 0.05 + 0.95 * Math.pow(diff, 0.85);
		let r = col[ti * 3] * shade, g = col[ti * 3 + 1] * shade, b = col[ti * 3 + 2] * shade;

		if (cloud[0] !== undefined && style.clouds) {
			const cx = Math.floor((((u[i] + rot * 1.35) % 1) + 1) % 1 * W) % W;
			const ca = cloud[ty * W + cx];
			if (ca > 0) {
				const cs = 255 * (0.08 + 0.92 * diff);
				r = lerp(r, cs, ca);
				g = lerp(g, cs, ca);
				b = lerp(b, cs * 1.02, ca);
			}
		}
		const gl = glow[ti];
		if (gl > 0) {
			const night = style.lava ? 0.6 + 0.4 * (1 - diff) : Math.pow(1 - diff, 3);
			const k = gl * night;
			if (style.lava) {
				r += 255 * k * 0.7;
				g += 110 * k * 0.7;
				b += 30 * k * 0.7;
			} else {
				r += 255 * k;
				g += 200 * k;
				b += 120 * k;
			}
		}
		if (atmo) {
			const rim = Math.pow(1 - nz[i], 2.6) * (0.2 + 0.9 * diff);
			r = lerp(r, atmo[0], rim * 0.8);
			g = lerp(g, atmo[1], rim * 0.8);
			b = lerp(b, atmo[2], rim * 0.8);
		}
		// bord adouci (anti-crénelage)
		const edge = clamp((1 - d[i]) * geo.R, 0, 1);
		out[o] = r;
		out[o + 1] = g;
		out[o + 2] = b;
		out[o + 3] = 255 * (atmo ? Math.max(edge, 0.55 + 0.45 * Math.max(0, lit[i])) : edge);
	}
	ctx.putImageData(img, 0, 0);
}

const GEO_CACHE = new Map();
const geometry = (S) => {
	if (!GEO_CACHE.has(S)) GEO_CACHE.set(S, makeGeometry(S));
	return GEO_CACHE.get(S);
};

/**
 * Dessine une planète dans un canvas. Avec `spin`, elle tourne
 * jusqu'à ce que la fonction renvoyée soit appelée.
 */
export function drawPlanet(canvas, p, { size = 160, spin = false, texture = 256 } = {}) {
	const S = Math.round(size);
	canvas.width = S;
	canvas.height = S;
	const ctx = canvas.getContext('2d');
	const tex = makeTexture(p, texture);
	const geo = geometry(S);
	let rot = (tex.style.seed % 1000) / 1000;
	paint(ctx, geo, tex, rot);
	if (!spin || reducedMotion()) return () => {};
	let raf, last = performance.now(), alive = true;
	const loop = (now) => {
		if (!alive) return;
		rot += ((now - last) / 1000) * 0.018;
		last = now;
		paint(ctx, geo, tex, rot);
		raf = requestAnimationFrame(loop);
	};
	raf = requestAnimationFrame(loop);
	return () => {
		alive = false;
		cancelAnimationFrame(raf);
	};
}

/** Rendu paresseux : ne dessine les vignettes qu'au moment où elles apparaissent. */
let io;
export function lazyPlanet(canvas, p, size) {
	if (!('IntersectionObserver' in window)) return drawPlanet(canvas, p, { size, texture: 128 });
	io =
		io ||
		new IntersectionObserver(
			(entries) => {
				for (const en of entries) {
					if (!en.isIntersecting) continue;
					io.unobserve(en.target);
					const job = en.target._planetJob;
					if (!job) continue;
					const run = () => drawPlanet(en.target, job.p, { size: job.size, texture: 128 });
					if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 250 });
					else setTimeout(run, 0);
				}
			},
			{ rootMargin: '200px' }
		);
	canvas._planetJob = { p, size };
	io.observe(canvas);
}
