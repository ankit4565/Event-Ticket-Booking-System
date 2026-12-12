import { cx } from '../../utils/cx';

/** Placeholder block shown while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('animate-pulse rounded bg-zinc-100', className)} />;
}
