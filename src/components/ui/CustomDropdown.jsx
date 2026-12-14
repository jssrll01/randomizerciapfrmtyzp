import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useOutsideClick } from '../../hooks/useDom';
import { cx } from '../../utils/cx';

// options: [{ value, label, description?, swatch?, disabled? }]. Replaces the native select.
export function CustomDropdown({ options, value, onChange, placeholder = 'Select', ariaLabel, block = true, up = false, disabled = false, className }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef(null);
  const trigger = useRef(null);
  const list = useRef(null);
  const uid = useId();
  const sel = options.findIndex((o) => o.value === value);
  useOutsideClick(root, () => setOpen(false), open);

  useEffect(() => {
    if (!open || active < 0 || !list.current) return;
    const el = list.current.children[active];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const step = (from, dir) => {
    let i = from;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!options[i].disabled) return i;
    }
    return from;
  };
  const openMenu = () => { if (disabled) return; setActive(sel >= 0 ? sel : step(-1, 1)); setOpen(true); };
  const choose = (i) => {
    const o = options[i];
    if (!o || o.disabled) return;
    onChange(o.value);
    setOpen(false);
    if (trigger.current) trigger.current.focus();
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) openMenu(); else setActive((a) => step(a, e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Home' && open) { e.preventDefault(); setActive(step(-1, 1)); }
    else if (e.key === 'End' && open) { e.preventDefault(); setActive(step(options.length, -1)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (open) choose(active); else openMenu(); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    else if (e.key === 'Tab') setOpen(false);
  };

  const cur = sel >= 0 ? options[sel] : null;
  return (
    <div ref={root} className={cx('dd', block && 'dd-block', className)}>
      <button
        ref={trigger} type="button" className="dd-trigger" disabled={disabled} aria-label={ariaLabel}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={uid + '-l'}
        onClick={() => (open ? setOpen(false) : openMenu())} onKeyDown={onKey}
      >
        <span className="dd-value">
          {cur && cur.swatch ? <span className="swatch" style={{ '--sw': cur.swatch }} /> : null}
          {cur ? <span>{cur.label}</span> : <span className="dd-placeholder">{placeholder}</span>}
        </span>
        <ChevronDown size={18} className="dd-chev" aria-hidden="true" />
      </button>
      {open ? (
        <div className={cx('dd-pop', up && 'dd-up')}>
          <ul ref={list} id={uid + '-l'} className="dd-list" role="listbox">
            {options.map((o, i) => (
              <li
                key={String(o.value)} role="option" aria-selected={i === sel} aria-disabled={o.disabled || undefined}
                className={cx('dd-opt', i === active && 'is-active')}
                onPointerEnter={() => setActive(i)} onClick={() => choose(i)}
              >
                {o.swatch ? <span className="swatch" style={{ '--sw': o.swatch }} /> : null}
                <span className="dd-opt-text">{o.label}{o.description ? <small>{o.description}</small> : null}</span>
                {i === sel ? <Check size={16} aria-hidden="true" /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
