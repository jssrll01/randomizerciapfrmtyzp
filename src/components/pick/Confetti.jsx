import { useEffect, useRef } from 'react';
import { secureFloat } from '../../utils/random';
import { getMotionScale } from '../../utils/appearance';

// Lightweight canvas burst. Increase `fire` to play it.
export function Confetti({ fire }) {
  const ref = useRef(null);
  useEffect(() => {
    const scale = getMotionScale();
    const canvas = ref.current;
    if (!fire || scale === 0 || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cs = getComputedStyle(document.documentElement);
    const colors = ['--accent', '--accent-hover', '--text-3', '--border-strong'].map((v) => cs.getPropertyValue(v).trim() || '#0f766e');
    const parts = Array.from({ length: scale < 1 ? 40 : 80 }, () => {
      const a = -Math.PI / 2 + (secureFloat() - 0.5) * Math.PI * 0.9;
      const s = 6 + secureFloat() * 9;
      return { x: w / 2, y: h * 0.45, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 3 + secureFloat() * 4, rot: secureFloat() * 6, vr: (secureFloat() - 0.5) * 0.4, c: colors[Math.floor(secureFloat() * colors.length)], life: 0 };
    });
    let raf = 0;
    let t0 = performance.now();
    const tick = (now) => {
      const dt = Math.min(2, (now - t0) / 16.7);
      t0 = now;
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      parts.forEach((p) => {
        p.vy += 0.28 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life += dt;
        if (p.y < h + 20 && p.life < 140) {
          alive += 1;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, 1 - p.life / 140); ctx.fillStyle = p.c;
          ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
        }
      });
      if (alive) raf = requestAnimationFrame(tick); else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ctx.clearRect(0, 0, w, h); };
  }, [fire]);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
