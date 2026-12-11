import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { bookingsApi } from '../api/client';
import { EventItem } from '../types';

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
  const total = validCount ? (count * event.ticketPrice).toFixed(2) : '0.00';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-xs text-indigo-600">{event.eventCode}</p>
            <h2 className="text-xl font-bold text-slate-900">Book Tickets</h2>
            <p className="mt-1 text-sm text-slate-600">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* noValidate: our own check below gives a clearer message than the browser's tooltip */}
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="ticket-count" className="block text-sm font-medium text-slate-700">
              Number of tickets
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <p className="mt-1 text-xs text-slate-500">
              {event.seatsAvailable} seats available &middot; ${event.ticketPrice.toFixed(2)} each
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-medium text-slate-600">Total Price</span>
            <span className="text-lg font-bold text-slate-900">${total}</span>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
