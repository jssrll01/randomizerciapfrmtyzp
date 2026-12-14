import { memo } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cx } from '../../utils/cx';

const ICONS = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };

const ToastItem = memo(function ToastItem({ item, onDismiss }) {
  const Icon = ICONS[item.type] || Info;
  return (
    <div className={cx('toast', 'toast-' + item.type, item.leaving && 'leaving')} role={item.type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} className="toast-icon" aria-hidden="true" />
      <div className="toast-text">
        <b>{item.title}</b>
        {item.message ? <span>{item.message}</span> : null}
      </div>
      {item.action ? (
        <button type="button" className="toast-action" onClick={() => { item.action.onClick(); onDismiss(item.id); }}>{item.action.label}</button>
      ) : null}
      <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => onDismiss(item.id)}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
});

export function ToastViewport({ items, onDismiss }) {
  return (
    <div className="toast-viewport" aria-live="polite">
      {items.map((t) => <ToastItem key={t.id} item={t} onDismiss={onDismiss} />)}
    </div>
  );
}
