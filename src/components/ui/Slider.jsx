import { memo, useRef } from 'react';
import { cx } from '../../utils/cx';

export const Slider = memo(function Slider({ value, min = 0, max = 100, step = 1, onChange, label, format, disabled = false, className }) {
  const hit = useRef(null);
  const dragging = useRef(false);
  const decimals = (String(step).split('.')[1] || '').length;
  const snap = (v) => Math.min(max, Math.max(min, Number((Math.round((v - min) / step) * step + min).toFixed(decimals))));

  const setFromX = (x) => {
    if (!hit.current) return;
    const r = hit.current.getBoundingClientRect();
    const p = r.width ? Math.min(1, Math.max(0, (x - r.left) / r.width)) : 0;
    const v = snap(min + p * (max - min));
    if (v !== value) onChange(v);
  };
  const down = (e) => {
    if (disabled) return;
    dragging.current = true;
    try { hit.current.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    setFromX(e.clientX);
  };
  const move = (e) => { if (dragging.current) setFromX(e.clientX); };
  const up = () => { dragging.current = false; };
  const key = (e) => {
    if (disabled) return;
    let v = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = value + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = value - step;
    else if (e.key === 'Home') v = min;
    else if (e.key === 'End') v = max;
    if (v === null) return;
    e.preventDefault();
    onChange(snap(v));
  };

  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className={cx('slider', disabled && 'is-disabled', className)}>
      <div className="slider-head">
        <span className="slider-label">{label}</span>
        <span className="slider-value">{format ? format(value) : value}</span>
      </div>
      <div
        ref={hit} className="slider-hit" role="slider" tabIndex={disabled ? -1 : 0} aria-label={label}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-disabled={disabled || undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      >
        <div className="slider-track" style={{ '--pct': pct + '%' }}>
          <div className="slider-fill" />
          <div className="slider-thumb" />
        </div>
      </div>
    </div>
  );
});
