import { memo, useId } from 'react';
import { cx } from '../../utils/cx';

export const Toggle = memo(function Toggle({ checked, onChange, label, description, disabled = false, className }) {
  const id = useId();
  return (
    <div className={cx('toggle-row', className)}>
      {label ? (
        <label className="toggle-text" htmlFor={id}>
          <span className="toggle-label">{label}</span>
          {description ? <span className="toggle-desc">{description}</span> : null}
        </label>
      ) : <span className="grow" />}
      <button
        id={id} type="button" role="switch" aria-checked={!!checked} disabled={disabled}
        className={cx('toggle', checked && 'is-on')} onClick={() => onChange(!checked)}
      >
        <span className="toggle-thumb" />
      </button>
    </div>
  );
});
