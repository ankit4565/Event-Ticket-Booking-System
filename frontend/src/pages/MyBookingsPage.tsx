import { useCallback, useEffect, useState } from 'react';
import { Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/client';
import {
  Alert,
  Badge,
  BadgeTone,
  Button,
  buttonClasses,
  DateTile,
  EmptyState,
  PageHeader,
  Skeleton,
} from '../components/ui';
import { BookingItem } from '../types';
import { cx } from '../utils/cx';
import { formatCurrency, formatEventDate, formatShortDate, isPast, pluralize } from '../utils/format';

type DisplayStatus = 'upcoming' | 'past' | 'cancelled';

const STATUS_BADGE: Record<DisplayStatus, { label: string; tone: BadgeTone }> = {
  upcoming: { label: 'Confirmed', tone: 'success' },
  past: { label: 'Past', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

/** A confirmed booking for an event that already happened is shown as Past. */
function displayStatus(booking: BookingItem): DisplayStatus {
  if (booking.status === 'cancelled') return 'cancelled';
  return isPast(booking.event.dateTime) ? 'past' : 'upcoming';
}

/** Upcoming bookings first (soonest event first), then the rest (most recently booked first). */
function sortBookings(bookings: BookingItem[]): BookingItem[] {
  return [...bookings].sort((a, b) => {
    const aUpcoming = displayStatus(a) === 'upcoming';
    const bUpcoming = displayStatus(b) === 'upcoming';
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
    return aUpcoming
      ? new Date(a.event.dateTime).getTime() - new Date(b.event.dateTime).getTime()
      : new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime();
  });
}

function BookingSkeleton() {
  return (
    <div className="flex gap-4 rounded-lg border border-zinc-200 bg-white p-5">
      <Skeleton className="h-12 w-12 rounded-md" />
      <div className="flex-1 space-y-2 pt-1">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/4" />
      </div>
    </div>
  );
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await bookingsApi.myBookings();
      // Sort once on load, so a cancelled booking stays in place instead of jumping.
      setBookings(sortBookings(res.bookings));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    setError(null);
    try {
      const res = await bookingsApi.cancel(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="My bookings"
        description="Your tickets and booking history. You can cancel an upcoming booking until the event starts."
      />

      {error && (
        <Alert tone="error" className="mt-6">
          {error}
        </Alert>
      )}

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            <BookingSkeleton />
            <BookingSkeleton />
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No bookings yet"
            description="When you book tickets for an event, they will show up here."
            action={
              <Link to="/" className={buttonClasses('secondary')}>
                Browse events
              </Link>
            }
          />
        ) : (
          <ul className="space-y-3">
            {bookings.map((booking) => {
              const status = displayStatus(booking);
              const badge = STATUS_BADGE[status];
              const unitPrice = booking.totalPrice / booking.tickets;

              return (
                <li
                  key={booking.id}
                  className={cx(
                    'rounded-lg border border-zinc-200 p-4 shadow-xs sm:p-5',
                    status === 'upcoming' ? 'bg-white' : 'bg-zinc-50/60'
                  )}
                >
                  <div className="flex gap-4">
                    <DateTile iso={booking.event.dateTime} muted={status !== 'upcoming'} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2
                              className={cx(
                                'font-semibold leading-snug',
                                status === 'upcoming' ? 'text-zinc-900' : 'text-zinc-600'
                              )}
                            >
                              {booking.event.name}
                            </h2>
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                          </div>
                          <p className="mt-1 text-sm text-zinc-500">
                            {formatEventDate(booking.event.dateTime)}
                          </p>
                          <p className="text-sm text-zinc-500">{booking.event.venue}</p>
                        </div>

                        <div className="sm:text-right">
                          <p className="font-semibold tabular-nums text-zinc-900">
                            {formatCurrency(booking.totalPrice)}
                          </p>
                          <p className="text-xs tabular-nums text-zinc-500">
                            {pluralize(booking.tickets, 'ticket')} × {formatCurrency(unitPrice)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
                        <p className="text-xs text-zinc-400">
                          Booked {formatShortDate(booking.bookedAt)} · Ref{' '}
                          <span className="font-mono">{booking.id.slice(0, 8).toUpperCase()}</span>
                        </p>
                        {status === 'upcoming' && (
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={cancellingId === booking.id}
                            onClick={() => handleCancel(booking.id)}
                          >
                            {cancellingId === booking.id ? 'Cancelling…' : 'Cancel booking'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
