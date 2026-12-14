import { cx } from '../../utils/cx';

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cx('empty', className)}>
      {Icon ? <div className="empty-icon"><Icon size={28} aria-hidden="true" /></div> : null}
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}
