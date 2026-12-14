import { useRef } from 'react';
import { cx } from '../../utils/cx';

// tabs: [{ value, label, count?, icon? }]
export function Tabs({ tabs, value, onChange, ariaLabel, className }) {
  const root = useRef(null);
  const idx = Math.max(0, tabs.findIndex((t) => t.value === value));
  const onKey = (e) => {
    let n = null;
    if (e.key === 'ArrowRight') n = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    onChange(tabs[n].value);
    const el = root.current && root.current.querySelectorAll('[role="tab"]')[n];
    if (el) el.focus();
  };
  return (
    <div ref={root} className={cx('tabs', className)} role="tablist" aria-label={ariaLabel} style={{ '--n': tabs.length, '--idx': idx }} onKeyDown={onKey}>
      <span className="tabs-ind" aria-hidden="true" />
      {tabs.map((t) => {
        const Icon = t.icon;
        return (
          <button key={t.value} type="button" role="tab" className="tab" aria-selected={t.value === value} tabIndex={t.value === value ? 0 : -1} onClick={() => onChange(t.value)}>
            {Icon ? <Icon size={16} aria-hidden="true" /> : null}
            {t.label}
            {typeof t.count === 'number' ? <span className="tab-count">{t.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
