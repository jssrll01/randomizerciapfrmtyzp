import { useCountUp } from '../../hooks/useTiming';

export function CountNumber({ value }) {
  const v = useCountUp(value, 700);
  return <>{Math.round(v)}</>;
}
