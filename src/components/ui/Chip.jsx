import { memo } from 'react';
import { X } from 'lucide-react';
import { cx } from '../../utils/cx';

export const Chip = memo(function Chip({ label, color, selected = false, onClick, onRemove, className }) {
  const Main = onClick ? 'button' : 'span';
  return (
    <span className={cx('chip', selected && 'is-selected', className)}>
      <Main className="chip-main" {...(onClick ? { type: 'button', onClick, 'aria-pressed': selected } : {})}>
        {color ? <span className="chip-dot" style={{ '--chip-color': color }} /> : null}
        {label}
      </Main>
      {onRemove ? (
        <button type="button" className="chip-x" aria-label={'Remove ' + label} onClick={onRemove}><X size={14} aria-hidden="true" /></button>
      ) : null}
    </span>
  );
});
