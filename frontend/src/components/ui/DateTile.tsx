import { dateParts } from '../../utils/format';
import { cx } from '../../utils/cx';

/** Calendar-style month/day tile used next to events and bookings. */
export function DateTile({ iso, muted = false }: { iso: string; muted?: boolean }) {
  const { month, day } = dateParts(iso);
  return (
    <div
      aria-hidden="true"
      className={cx(
        'flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md border leading-none',
        muted ? 'border-zinc-200 bg-zinc-50 text-zinc-400' : 'border-zinc-200 bg-white text-zinc-900'
      )}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{month}</span>
      <span className="mt-1 text-base font-semibold tabular-nums">{day}</span>
    </div>
  );
}
