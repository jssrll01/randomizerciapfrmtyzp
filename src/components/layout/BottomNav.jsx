import { memo } from 'react';
import { History, Home, ListChecks, Settings, Shuffle } from 'lucide-react';
import { cx } from '../../utils/cx';

export const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/picker', label: 'Pick', icon: Shuffle },
  { to: '/lists', label: 'Lists', icon: ListChecks },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings }
];

const isActive = (to, path) => (to === '/' ? path === '/' : path === to || path.indexOf(to + '/') === 0);

export const BottomNav = memo(function BottomNav({ path }) {
  const idx = NAV_ITEMS.findIndex((n) => isActive(n.to, path));
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <div className="bottom-nav-bar" style={{ '--count': NAV_ITEMS.length, '--idx': Math.max(0, idx) }}>
        <span className={cx('bottom-nav-ind', idx < 0 && 'is-hidden')} aria-hidden="true" />
        {NAV_ITEMS.map((n, i) => {
          const Icon = n.icon;
          return (
            <a key={n.to} href={'#' + n.to} className={cx('nav-item', i === idx && 'is-active')} aria-current={i === idx ? 'page' : undefined}>
              <Icon size={22} aria-hidden="true" />
              <span>{n.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
});
