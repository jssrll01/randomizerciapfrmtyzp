import { cx } from '../../utils/cx';

export function ActionRow({ icon: Icon, label, danger = false, disabled = false, onClick }) {
  return (
    <button type="button" className={cx('action-row', danger && 'danger')} disabled={disabled} onClick={onClick}>
      {Icon ? <Icon size={20} aria-hidden="true" /> : null}
      <span>{label}</span>
    </button>
  );
}
