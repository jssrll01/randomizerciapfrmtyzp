import { forwardRef } from 'react';
import { cx } from '../../utils/cx';

export const Card = forwardRef(function Card({ as: Tag = 'div', interactive = false, flat = false, className, children, onClick, onKeyDown, ...rest }, ref) {
  const key = (e) => {
    if (interactive && onClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(e); }
    if (onKeyDown) onKeyDown(e);
  };
  return (
    <Tag
      ref={ref} onClick={onClick} onKeyDown={key}
      role={interactive && onClick ? 'button' : undefined} tabIndex={interactive && onClick ? 0 : undefined}
      className={cx('card', flat && 'card-flat', interactive && 'card-interactive', className)} {...rest}
    >
      {children}
    </Tag>
  );
});
