import { useCallback, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { usePresence } from '../../hooks/useTiming';
import { useBodyLock, useFocusTrap } from '../../hooks/useDom';
import { cx } from '../../utils/cx';
import { Button } from './Button';

// variant "dialog" is centered. variant "sheet" slides from the bottom and can be dragged down to close.
export function Modal({ open, onClose, title, description, size = 'md', variant = 'dialog', footer, children, dismissable = true, className }) {
  const { mounted, visible } = usePresence(open, 380);
  const panel = useRef(null);
  const drag = useRef({ y: 0, id: null });
  const uid = useId();
  const close = useCallback(() => { if (dismissable && onClose) onClose(); }, [dismissable, onClose]);

  useBodyLock(mounted);
  useFocusTrap(panel, mounted && open, close);

  const gripDown = (e) => {
    drag.current = { y: e.clientY, id: e.pointerId };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (panel.current) panel.current.classList.add('is-dragging');
  };
  const gripMove = (e) => {
    if (drag.current.id === null || !panel.current) return;
    panel.current.style.setProperty('--drag', Math.max(0, e.clientY - drag.current.y) + 'px');
  };
  const gripEnd = (e) => {
    if (drag.current.id === null || !panel.current) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    drag.current.id = null;
    panel.current.classList.remove('is-dragging');
    panel.current.style.removeProperty('--drag');
    if (dy > 100) close();
  };

  if (!mounted) return null;
  const sheet = variant === 'sheet';
  return createPortal(
    <div className={cx('modal-root', !sheet && 'is-dialog')} data-state={visible ? 'open' : 'closed'}>
      <div className="modal-backdrop" onClick={close} />
      <div
        ref={panel} role="dialog" aria-modal="true" tabIndex={-1}
        aria-labelledby={title ? uid + '-t' : undefined} aria-describedby={description ? uid + '-d' : undefined}
        className={cx('modal-panel', sheet ? 'modal-sheet' : 'modal-dialog modal-' + size, className)}
      >
        {sheet ? (
          <div className="sheet-grip" onPointerDown={gripDown} onPointerMove={gripMove} onPointerUp={gripEnd} onPointerCancel={gripEnd}><span /></div>
        ) : null}
        {title || dismissable ? (
          <div className="modal-head">
            <div className="grow">
              {title ? <h2 className="modal-title" id={uid + '-t'}>{title}</h2> : null}
              {description ? <p className="modal-desc" id={uid + '-d'}>{description}</p> : null}
            </div>
            {dismissable ? <Button variant="ghost" size="sm" iconOnly icon={X} aria-label="Close" onClick={close} /> : null}
          </div>
        ) : null}
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

export function BottomSheet(props) {
  return <Modal {...props} variant="sheet" />;
}
