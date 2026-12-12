import { ComponentProps, ReactNode } from 'react';
import { cx } from '../../utils/cx';

const FIELD =
  'block h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-xs ' +
  'placeholder:text-zinc-400 transition-colors ' +
  'focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 ' +
  'disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500';

interface InputProps extends ComponentProps<'input'> {
  /** Optional icon or short text shown inside the left edge of the field. */
  leading?: ReactNode;
}

export function Input({ className, leading, ...props }: InputProps) {
  if (!leading) {
    return <input className={cx(FIELD, className)} {...props} />;
  }
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-zinc-400">
        {leading}
      </span>
      <input className={cx(FIELD, 'pl-9', className)} {...props} />
    </div>
  );
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cx(FIELD, 'pr-8', className)} {...props} />;
}
