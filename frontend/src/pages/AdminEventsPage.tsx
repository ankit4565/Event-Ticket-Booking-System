import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/client';
import { EventItem } from '../types';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const EMPTY_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const res = await eventsApi.list(true);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        await eventsApi.update(editingId, payload);
        setMessage('Event updated successfully.');
      } else {
        await eventsApi.create(payload);
        setMessage('Event created successfully.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleEdit = (event: EventItem) => {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalDateTimeInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const handleDelete = async ({ id, name }: EventItem) => {
    // Deleting is irreversible, so ask before removing the event and its bookings.
    const confirmed = window.confirm(
      `Delete "${name}"? All of its bookings will be removed too. This cannot be undone.`
    );
    if (!confirmed) return;
    setError(null);
    setMessage(null);
    try {
      await eventsApi.remove(id);
      setMessage('Event deleted.');
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddSeats = async (id: string) => {
    const seats = Number(seatInputs[id] ?? 0);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of seats (>= 1) to add.');
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await eventsApi.addSeats(id, seats);
      setSeatInputs((prev) => ({ ...prev, [id]: '' }));
      setMessage(`Added ${seats} seats.`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Add seats failed');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Event Management</h1>
      <p className="mt-1 text-sm text-slate-600">
        Create, edit, delete events, or allocate additional seats.
      </p>

      {error && (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}
      {message && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-3"
      >
        <div>
          <label htmlFor="evt-code" className="block text-sm font-medium text-slate-700">
            Event Code
          </label>
          <input
            id="evt-code"
            required
            value={form.eventCode}
            onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
            placeholder="CONF-2026-01"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="evt-name" className="block text-sm font-medium text-slate-700">
            Event Name
          </label>
          <input
            id="evt-name"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="AI Summit"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="evt-venue" className="block text-sm font-medium text-slate-700">
            Venue
          </label>
          <input
            id="evt-venue"
            required
            value={form.venue}
            onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
            placeholder="Metro Arena"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="evt-category" className="block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="evt-category"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div>
          <label htmlFor="evt-date" className="block text-sm font-medium text-slate-700">
            Date &amp; Time
          </label>
          <input
            id="evt-date"
            type="datetime-local"
            required
            value={form.dateTime}
            onChange={(e) => setForm((f) => ({ ...f, dateTime: e.target.value }))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="evt-price" className="block text-sm font-medium text-slate-700">
              Ticket Price
            </label>
            <input
              id="evt-price"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.ticketPrice}
              onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="evt-seats" className="block text-sm font-medium text-slate-700">
              Seats Available
            </label>
            <input
              id="evt-seats"
              type="number"
              min="0"
              required
              value={form.seatsAvailable}
              onChange={(e) => setForm((f) => ({ ...f, seatsAvailable: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            {editingId ? 'Save Changes' : 'Create Event'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {events.map((event) => (
          <div
            key={event.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-indigo-600">{event.eventCode}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-700">
                  {event.category}
                </span>
              </div>
              <p className="font-semibold text-slate-900">{event.name}</p>
              <p className="text-sm text-slate-600">
                {event.venue} &middot; {new Date(event.dateTime).toLocaleString()} &middot; $
                {event.ticketPrice.toFixed(2)} &middot; {event.seatsAvailable} seats
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  placeholder="+Seats"
                  aria-label={`Add seats for ${event.name}`}
                  value={seatInputs[event.id] ?? ''}
                  onChange={(e) =>
                    setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                  }
                  className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleAddSeats(event.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  <Plus className="h-4 w-4" />
                  Add Seats
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleEdit(event)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-4 w-4" />
                Edit
              </button>

              <button
                type="button"
                onClick={() => handleDelete(event)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
