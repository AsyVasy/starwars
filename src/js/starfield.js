// Champ d'étoiles en fond d'écran, avec effet de saut en hyperespace
// à chaque changement de page.
import { reducedMotion } from './util';

export function createStarfield(canvas) {
	const ctx = canvas.getContext('2d');
	const COUNT = 700;
	const stars = [];
	let W, H, dpr, speed = 0.00045, boost = 0, mx = 0, my = 0;

	const reset = (s, far = false) => {
		s.x = (Math.random() - 0.5) * 2;
		s.y = (Math.random() - 0.5) * 2;
		s.z = far ? 1 : Math.random() * 0.98 + 0.02;
		s.pz = s.z;
		s.hue = Math.random() < 0.15 ? 30 : Math.random() < 0.3 ? 200 : 220;
	};
	for (let i = 0; i < COUNT; i++) {
		const s = {};
		reset(s);
		stars.push(s);
	}

	const resize = () => {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		W = canvas.width = innerWidth * dpr;
		H = canvas.height = innerHeight * dpr;
	};
	resize();
	addEventListener('resize', resize);
	addEventListener('pointermove', (e) => {
		mx = (e.clientX / innerWidth - 0.5) * 0.06;
		my = (e.clientY / innerHeight - 0.5) * 0.06;
	});

	const draw = (still = false) => {
		const v = speed + boost;
		ctx.fillStyle = boost > 0.004 ? 'rgba(4,6,12,0.35)' : '#04060c';
		ctx.fillRect(0, 0, W, H);
		const f = Math.max(W, H) * 0.5;
		const cx = W / 2 - mx * W, cy = H / 2 - my * H;
		for (const s of stars) {
			s.pz = s.z;
			if (!still) s.z -= v;
			if (s.z <= 0.02) {
				reset(s, true);
				continue;
			}
			const x = cx + (s.x / s.z) * f, y = cy + (s.y / s.z) * f;
			if (x < -50 || x > W + 50 || y < -50 || y > H + 50) {
				reset(s, true);
				continue;
			}
			const px = cx + (s.x / s.pz) * f, py = cy + (s.y / s.pz) * f;
			const a = Math.min(1, (1 - s.z) * 1.4);
			const size = (1 - s.z) * 2.2 * dpr;
			ctx.strokeStyle = `hsla(${s.hue}, 80%, ${boost > 0.004 ? 85 : 92}%, ${a})`;
			ctx.lineWidth = Math.max(0.6, size);
			ctx.beginPath();
			ctx.moveTo(px, py);
			ctx.lineTo(x + 0.1, y + 0.1);
			ctx.stroke();
		}
	};

	if (reducedMotion()) {
		draw(true);
		addEventListener('resize', () => draw(true));
		return { warp() {} };
	}

	const loop = () => {
		boost *= 0.94;
		if (boost < 0.0002) boost = 0;
		draw();
		requestAnimationFrame(loop);
	};
	requestAnimationFrame(loop);

	return {
		warp(power = 0.035) {
			boost = Math.max(boost, power);
		},
	};
}
