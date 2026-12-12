import { FormEvent, useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { bookingsApi } from '../api/client';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';
import { Alert, Button, DateTile, Input } from './ui';

interface BookTicketsModalProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: () => void;
}

export function BookTicketsModal({ event, onClose, onSuccess }: BookTicketsModalProps) {
  const [tickets, setTickets] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const count = Number(tickets);
  const validCount = Number.isInteger(count) && count >= 1 && count <= event.seatsAvailable;

  // Escape closes the dialog (unless a booking is in flight).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  // Keep the page behind the dialog from scrolling.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const step = (delta: number) => {
    const current = Number.isInteger(count) ? count : 1;
    const next = Math.min(Math.max(current + delta, 1), event.seatsAvailable);
    setTickets(String(next));
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validCount) {
      setError(`Please enter a whole number between 1 and ${event.seatsAvailable}.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await bookingsApi.book(event.id, count);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/40 p-4 backdrop-blur-[2px] sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-tickets-title"
        className="w-full max-w-md rounded-lg border border-zinc-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <h2 id="book-tickets-title" className="text-base font-semibold text-zinc-900">
            Book tickets
          </h2>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close dialog">
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {/* noValidate: our own check gives a clearer message than the browser's tooltip */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-5 px-5 py-5">
            <div className="flex gap-3">
              <DateTile iso={event.dateTime} />
              <div className="min-w-0">
                <p className="font-medium leading-snug text-zinc-900">{event.name}</p>
                <p className="mt-0.5 text-sm text-zinc-500">{formatEventDate(event.dateTime)}</p>
                <p className="text-sm text-zinc-500">{event.venue}</p>
              </div>
            </div>

            <div>
              <label htmlFor="ticket-count" className="mb-1.5 block text-sm font-medium text-zinc-700">
                Number of tickets
              </label>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Decrease tickets"
                  disabled={!Number.isInteger(count) || count <= 1}
                  onClick={() => step(-1)}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </Button>
                <div className="w-20">
                  <Input
                    id="ticket-count"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={event.seatsAvailable}
                    value={tickets}
                    onChange={(e) => setTickets(e.target.value)}
                    className="text-center tabular-nums"
                    autoFocus
                  />
                </div>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Increase tickets"
                  disabled={count >= event.seatsAvailable}
                  onClick={() => step(1)}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
                <span className="ml-1 text-xs text-zinc-500">{event.seatsAvailable} available</span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md bg-zinc-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-zinc-900">Total</p>
                <p className="text-xs tabular-nums text-zinc-500">
                  {validCount ? count : '–'} × {formatCurrency(event.ticketPrice)}
                </p>
              </div>
              <p className="text-lg font-semibold tabular-nums text-zinc-900">
                {validCount ? formatCurrency(count * event.ticketPrice) : '–'}
              </p>
            </div>

            {error && <Alert tone="error">{error}</Alert>}
          </div>

          <div className="flex justify-end gap-2 border-t border-zinc-100 px-5 py-4">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Booking…' : 'Confirm booking'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
