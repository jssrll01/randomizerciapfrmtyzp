import { forwardRef, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { cx } from '../../utils/cx';
import { getMotionScale } from '../../utils/appearance';

// variant: primary | secondary | soft | ghost | danger. size: sm | md | lg.
export const Button = forwardRef(function Button({
  variant = 'primary', size = 'md', icon: Icon, iconOnly = false, loading = false, success = false,
  block = false, className, children, onPointerDown, disabled = false, type = 'button', ...rest
}, ref) {
  const [ripples, setRipples] = useState([]);
  const n = useRef(0);

  const down = (e) => {
    if (!disabled && !loading && getMotionScale() > 0) {
      const r = e.currentTarget.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2;
      const id = ++n.current;
      setRipples((l) => l.concat({ id, x: e.clientX - r.left - d / 2, y: e.clientY - r.top - d / 2, d }));
      setTimeout(() => setRipples((l) => l.filter((x) => x.id !== id)), 600);
    }
    if (onPointerDown) onPointerDown(e);
  };

  return (
    <button
      ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={cx('btn', 'btn-' + variant, 'btn-' + size, iconOnly && 'btn-icon', block && 'btn-block', loading && 'is-loading', success && 'is-success', className)}
      onPointerDown={down} {...rest}
    >
      <span className="btn-content">
        {Icon ? <Icon size={size === 'sm' ? 16 : 18} aria-hidden="true" /> : null}
        {children}
      </span>
      {loading ? <span className="btn-state"><Loader2 size={18} className="spin" aria-hidden="true" /></span> : null}
      {success && !loading ? <span className="btn-state"><Check size={18} aria-hidden="true" /></span> : null}
      {ripples.map((r) => <span key={r.id} className="btn-ripple" style={{ left: r.x, top: r.y, width: r.d, height: r.d }} />)}
    </button>
  );
});
