// Pick animations. The winner is decided first (secure random). Each stage is driven to land on it.
// Stage props: items, targetId, duration (ms), runId (change to start), fx { sound, haptics }, onDone(item).
import { useEffect, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { secureFloat, secureInt } from '../../utils/random';
import { haptic, playSound } from '../../utils/device';
import { cx } from '../../utils/cx';

let lastTick = 0;
function tick(fx) {
  const now = performance.now();
  if (now - lastTick < 35) return;
  lastTick = now;
  if (fx.sound) playSound('tick');
  if (fx.haptics) haptic(5);
}
// Delays between steps grow over time so the motion slows down gradually.
function schedule(duration) {
  const out = [];
  let t = 0;
  while (t < duration && out.length < 400) {
    const d = 55 + 340 * Math.pow(Math.min(1, t / duration), 2.2);
    out.push(d);
    t += d;
  }
  return out;
}
const indexOf = (items, id) => Math.max(0, items.findIndex((o) => o.id === id));
const trunc = (s, m) => (s.length > m ? s.slice(0, Math.max(1, m - 1)) + '\u2026' : s);
const colorVar = (c) => 'var(--oc-' + c + ')';

/* ---------- Wheel ---------- */
const C = 160;
const R = 150;
const rad = (d) => (d * Math.PI) / 180;
const pt = (deg, r) => [C + r * Math.sin(rad(deg)), C - r * Math.cos(rad(deg))];
function wedge(a0, a1) {
  const p0 = pt(a0, R);
  const p1 = pt(a1, R);
  return 'M' + C + ' ' + C + 'L' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + 'A' + R + ' ' + R + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + 'Z';
}

export function WheelStage({ items, targetId, duration, runId, fx, onDone }) {
  const n = items.length;
  const seg = 360 / n;
  const p = useRef({});
  p.current = { items, targetId, duration, fx, onDone };
  const rotor = useRef(null);
  const rot = useRef(0);
  const [win, setWin] = useState(-1);

  useEffect(() => {
    if (!runId) return undefined;
    const cur = p.current;
    const sg = 360 / cur.items.length;
    const idx = indexOf(cur.items, cur.targetId);
    setWin(-1);
    const jitter = (secureFloat() - 0.5) * sg * 0.7;
    const wanted = (((-(idx + 0.5) * sg + jitter) % 360) + 360) % 360;
    const from = ((rot.current % 360) + 360) % 360;
    const total = (3 + Math.round(cur.duration / 1500)) * 360 + ((wanted - from + 360) % 360);
    const start = rot.current;
    const t0 = performance.now();
    let last = -1;
    let raf = 0;
    const frame = (now) => {
      const pr = Math.min(1, (now - t0) / cur.duration);
      const back = pr < 0.08 ? -10 * Math.sin((pr / 0.08) * Math.PI) : 0;
      rot.current = start + total * (1 - Math.pow(1 - pr, 4)) + back;
      if (rotor.current) rotor.current.style.transform = 'rotate(' + rot.current + 'deg)';
      const under = Math.floor((((-rot.current % 360) + 360) % 360) / sg);
      if (under !== last) { if (last !== -1) tick(cur.fx); last = under; }
      if (pr < 1) raf = requestAnimationFrame(frame);
      else { setWin(idx); cur.onDone(cur.items[idx]); }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [runId]);

  const labels = n <= 24;
  const fs = Math.max(8, Math.min(15, seg * 0.01745 * 90 * 0.45));
  const maxChars = Math.floor(100 / (fs * 0.55));
  return (
    <div className="wheel" role="img" aria-label={'Wheel with ' + n + ' options'}>
      <div className="wheel-rotor" ref={rotor}>
        <svg viewBox="0 0 320 320">
          {items.map((o, i) => {
            const mid = i * seg + seg / 2;
            const on = win === i;
            const dot = pt(mid, R - 11);
            return (
              <g key={o.id}>
                <path d={wedge(i * seg, (i + 1) * seg)} fill={on ? 'var(--accent)' : i % 2 ? 'var(--surface-3)' : 'var(--surface-2)'} stroke="var(--surface)" strokeWidth="1.5" />
                {o.color ? <circle cx={dot[0]} cy={dot[1]} r="3.5" fill={colorVar(o.color)} /> : null}
                {labels ? (
                  <text transform={'rotate(' + mid + ' ' + C + ' ' + C + ') translate(' + C + ' ' + (C - 28) + ') rotate(-90)'} fontSize={fs} dominantBaseline="central" fill={on ? 'var(--accent-contrast)' : 'var(--text)'} className="wheel-label">{trunc(o.text, maxChars)}</text>
                ) : null}
              </g>
            );
          })}
          <circle cx={C} cy={C} r="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2" />
        </svg>
      </div>
      <span className="wheel-pointer" aria-hidden="true" />
    </div>
  );
}

/* ---------- Slot reel ---------- */
const ROW = 56;
export function ReelStage({ items, targetId, duration, runId, fx, onDone }) {
  const n = items.length;
  const p = useRef({});
  p.current = { items, targetId, duration, fx, onDone };
  const belt = useRef(null);
  const center = useRef(null);
  const [strip, setStrip] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!runId) return undefined;
    const cur = p.current;
    const its = cur.items;
    const len = its.length;
    const idx = indexOf(its, cur.targetId);
    const count = Math.min(90, Math.max(16, Math.round(cur.duration / 1000) * 12 + 8));
    const mid = [center.current || its[0]];
    for (let i = 1; i < count - 1; i++) {
      let k = secureInt(len);
      if (its[k].id === mid[i - 1].id) k = (k + 1) % len;
      mid.push(its[k]);
    }
    if (mid[mid.length - 1].id === its[idx].id) mid[mid.length - 1] = its[(idx + 1) % len];
    mid.push(its[idx]);
    const strip2 = [its[secureInt(len)]].concat(mid, [its[secureInt(len)]]);
    setStrip(strip2);
    setDone(false);
    const total = mid.length - 1;
    const t0 = performance.now();
    let last = -1;
    let raf = 0;
    const frame = (now) => {
      const pr = Math.min(1, (now - t0) / cur.duration);
      const pos = 1 + total * (1 - Math.pow(1 - pr, 3.4));
      if (belt.current) belt.current.style.transform = 'translateY(' + (1 - pos) * ROW + 'px)';
      const row = Math.floor(pos);
      if (row !== last) { if (last !== -1) tick(cur.fx); last = row; }
      if (pr < 1) raf = requestAnimationFrame(frame);
      else { center.current = its[idx]; setDone(true); cur.onDone(its[idx]); }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [runId]);

  const rows = strip || [items[(n - 1) % n], items[0], items[1 % n]];
  const centerIndex = strip ? strip.length - 2 : 1;
  return (
    <div className="reel" role="img" aria-label="Slot reel">
      <div className="reel-belt" ref={belt}>
        {rows.map((o, i) => <div key={i} className={cx('reel-row', done && i === centerIndex && 'is-win')}>{o.text}</div>)}
      </div>
      <span className="reel-band" aria-hidden="true" />
    </div>
  );
}

/* ---------- Card shuffle ---------- */
export function CardsStage({ items, targetId, duration, runId, fx, onDone }) {
  const p = useRef({});
  p.current = { items, targetId, duration, fx, onDone };
  const [active, setActive] = useState(-1);
  const [win, setWin] = useState(-1);

  useEffect(() => {
    if (!runId) return undefined;
    const cur = p.current;
    const its = cur.items;
    const idx = indexOf(its, cur.targetId);
    const delays = schedule(cur.duration);
    setWin(-1); setActive(-1);
    let k = 0; let prev = -1; let timer = 0; let alive = true;
    const step = () => {
      if (!alive) return;
      if (k >= delays.length) { setActive(idx); setWin(idx); cur.onDone(its[idx]); return; }
      let nx = secureInt(its.length);
      if (nx === prev) nx = (nx + 1) % its.length;
      if (k === delays.length - 1 && nx === idx) nx = (nx + 1) % its.length;
      prev = nx; setActive(nx); tick(cur.fx);
      timer = setTimeout(step, delays[k]);
      k += 1;
    };
    step();
    return () => { alive = false; clearTimeout(timer); };
  }, [runId]);

  return (
    <div className="cards-grid">
      {items.map((o, i) => (
        <div key={o.id} className={cx('pick-card', active === i && 'is-active', win === i && 'is-win', win >= 0 && win !== i && 'is-dim')}>
          {win === i ? <span className="pick-card-text">{o.text}</span> : <Shuffle size={22} aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
}

/* ---------- Name cycling ---------- */
export function NamesStage({ items, targetId, duration, runId, fx, onDone }) {
  const p = useRef({});
  p.current = { items, targetId, duration, fx, onDone };
  const [text, setText] = useState(null);
  const [win, setWin] = useState(false);

  useEffect(() => {
    if (!runId) return undefined;
    const cur = p.current;
    const its = cur.items;
    const idx = indexOf(its, cur.targetId);
    const delays = schedule(cur.duration);
    setWin(false);
    let k = 0; let prev = -1; let timer = 0; let alive = true;
    const step = () => {
      if (!alive) return;
      if (k >= delays.length) { setText(its[idx].text); setWin(true); cur.onDone(its[idx]); return; }
      let nx = secureInt(its.length);
      if (nx === prev) nx = (nx + 1) % its.length;
      if (k === delays.length - 1 && nx === idx) nx = (nx + 1) % its.length;
      prev = nx; setText(its[nx].text); tick(cur.fx);
      timer = setTimeout(step, delays[k]);
      k += 1;
    };
    step();
    return () => { alive = false; clearTimeout(timer); };
  }, [runId]);

  return (
    <div className={cx('names', win && 'is-win')} aria-live="polite">
      <span className={cx('names-text', win && 'anim-pop', !text && 'faint')}>{text || 'Ready'}</span>
    </div>
  );
}

/* ---------- Countdown reveal ---------- */
export function CountdownStage({ items, targetId, duration, runId, fx, onDone }) {
  const p = useRef({});
  p.current = { items, targetId, duration, fx, onDone };
  const [left, setLeft] = useState(0);
  const [shown, setShown] = useState(null);

  useEffect(() => {
    if (!runId) return undefined;
    const cur = p.current;
    const its = cur.items;
    const idx = indexOf(its, cur.targetId);
    const ticks = Math.min(10, Math.max(3, Math.round(cur.duration / 1000)));
    let remaining = ticks;
    setShown(null); setLeft(remaining); tick(cur.fx);
    const id = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) { setLeft(remaining); tick(cur.fx); }
      else { clearInterval(id); setLeft(0); setShown(its[idx]); cur.onDone(its[idx]); }
    }, cur.duration / ticks);
    return () => clearInterval(id);
  }, [runId]);

  return (
    <div className={cx('names', shown && 'is-win')} aria-live="polite">
      {shown ? <span className="names-text anim-pop">{shown.text}</span>
        : left > 0 ? <span key={left} className="count-num anim-pop">{left}</span>
        : <span className="names-text faint">?</span>}
    </div>
  );
}

export const STAGES = { wheel: WheelStage, reel: ReelStage, cards: CardsStage, names: NamesStage, countdown: CountdownStage };
