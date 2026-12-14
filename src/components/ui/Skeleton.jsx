import { cx } from '../../utils/cx';

export function Skeleton({ w = '100%', h = '1rem', circle = false, className }) {
  return <span className={cx('skeleton', circle && 'skeleton-circle', className)} style={{ width: w, height: h }} aria-hidden="true" />;
}

export function SkeletonText({ lines = 3 }) {
  return (
    <div className="skeleton-stack" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => <Skeleton key={i} h="0.875rem" w={i === lines - 1 ? '62%' : '100%'} />)}
    </div>
  );
}

export function SkeletonCard({ lines = 2 }) {
  return (
    <div className="card skeleton-card" aria-hidden="true">
      <div className="row"><Skeleton circle w="2.5rem" h="2.5rem" /><div className="grow skeleton-stack"><Skeleton h="1rem" w="55%" /><Skeleton h="0.75rem" w="35%" /></div></div>
      <SkeletonText lines={lines} />
    </div>
  );
}

// Standard page skeleton: header block plus a few cards.
export function SkeletonPage({ cards = 3 }) {
  return (
    <div className="skeleton-page" role="status" aria-label="Loading">
      <div className="skeleton-stack"><Skeleton h="2rem" w="48%" /><Skeleton h="0.9rem" w="70%" /></div>
      {Array.from({ length: cards }, (_, i) => <SkeletonCard key={i} />)}
    </div>
  );
}
