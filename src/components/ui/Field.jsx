import { forwardRef, useId } from 'react';
import { cx } from '../../utils/cx';

// Text input or textarea with label, hint, error and a character counter.
export const Field = forwardRef(function Field({ label, error, hint, icon: Icon, multiline = false, maxLength, value, className, id, ...rest }, ref) {
  const auto = useId();
  const fid = id || auto;
  const Tag = multiline ? 'textarea' : 'input';
  const len = typeof value === 'string' ? value.length : 0;
  return (
    <div className={cx('field', error && 'has-error', className)}>
      {label ? <label className="field-label" htmlFor={fid}>{label}</label> : null}
      <div className="field-control">
        {Icon ? <Icon size={18} className="field-icon" aria-hidden="true" /> : null}
        <Tag
          ref={ref} id={fid} value={value} maxLength={maxLength}
          className={cx('field-input', Icon && 'has-icon')}
          aria-invalid={error ? true : undefined} aria-describedby={fid + '-m'} {...rest}
        />
      </div>
      <div className="field-meta" id={fid + '-m'}>
        <span className={error ? 'field-error' : undefined} role={error ? 'alert' : undefined}>{error || hint || ''}</span>
        {maxLength ? <span>{len}/{maxLength}</span> : null}
      </div>
    </div>
  );
});
