import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { bookingsApi } from '../api/client';
import { BookingItem } from '../types';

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
      setBookings(res.bookings);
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
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
      <p className="mt-1 text-sm text-slate-600">
        Review your reservations or cancel upcoming confirmed bookings.
      </p>

      {error && (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="text-sm text-slate-500">Loading your bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-medium text-slate-700">You have no bookings yet.</p>
          </div>
        ) : (
          bookings.map((booking) => {
            const canCancel =
              booking.status === 'confirmed' &&
              new Date(booking.event.dateTime) > new Date();

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">{booking.event.name}</h2>
                  <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {new Date(booking.event.dateTime).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Ticket className="h-4 w-4 text-slate-400" />
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} &middot; $
                      {booking.totalPrice.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Booked on {new Date(booking.bookedAt).toLocaleString()}
                  </p>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
