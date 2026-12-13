import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/client';
import {
  Alert,
  Badge,
  Button,
  DateTile,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Skeleton,
} from '../components/ui';
import { EVENT_CATEGORIES } from '../config/eventCategories';
import { EventItem } from '../types';
import { cx } from '../utils/cx';
import { formatCurrency, formatEventDate, isPast } from '../utils/format';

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

/** Converts an ISO timestamp to the local "YYYY-MM-DDTHH:mm" a datetime-local input expects. */
function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface EventRowProps {
  event: EventItem;
  isEditing: boolean;
  seatInput: string;
  onSeatInputChange: (value: string) => void;
  onAddSeats: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function EventRow({
  event,
  isEditing,
  seatInput,
  onSeatInputChange,
  onAddSeats,
  onEdit,
  onDelete,
}: EventRowProps) {
  const past = isPast(event.dateTime);

  return (
    <li
      className={cx(
        'flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between',
        isEditing && 'bg-zinc-50'
      )}
    >
      <div className="flex min-w-0 gap-3">
        <DateTile iso={event.dateTime} muted={past} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-zinc-900">{event.name}</p>
            {past && <Badge>Past</Badge>}
            {!past && event.seatsAvailable <= 0 && <Badge tone="danger">Sold out</Badge>}
            {isEditing && <Badge tone="warning">Editing</Badge>}
          </div>
          <p className="mt-0.5 flex flex-wrap gap-x-1.5 text-xs text-zinc-500">
            <span className="font-mono">{event.eventCode}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{event.category}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{formatEventDate(event.dateTime)}</span>
          </p>
          <p className="flex flex-wrap gap-x-1.5 text-xs text-zinc-500">
            <span>{event.venue}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatCurrency(event.ticketPrice)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium tabular-nums text-zinc-700">{event.seatsAvailable} seats</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 pl-15 sm:shrink-0 sm:pl-0">
        <div className="w-20">
          <Input
            type="number"
            min={1}
            placeholder="Seats"
            aria-label={`Add seats for ${event.name}`}
            value={seatInput}
            onChange={(e) => onSeatInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onAddSeats();
            }}
          />
        </div>
        <Button variant="secondary" onClick={onAddSeats} aria-label={`Add seats to ${event.name}`}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
        <span className="mx-1 h-5 w-px bg-zinc-200" aria-hidden="true" />
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${event.name}`} title="Edit">
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label={`Delete ${event.name}`}
          title="Delete"
          className="hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const loadEvents = useCallback(async () => {
    try {
      const res = await eventsApi.list(true);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const updateField = (key: keyof EventFormState) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const showResult = (result: { message?: string; error?: string }) => {
    setMessage(result.message ?? null);
    setError(result.error ?? null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    showResult({});

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await eventsApi.update(editingId, payload);
        showResult({ message: 'Event updated successfully.' });
      } else {
        await eventsApi.create(payload);
        showResult({ message: 'Event created successfully.' });
      }
      resetForm();
      await loadEvents();
    } catch (err) {
      showResult({ error: err instanceof Error ? err.message : 'Action failed' });
    } finally {
      setSubmitting(false);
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
    // On narrow screens the form sits above the list; bring it into view.
    formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const handleDelete = async ({ id, name }: EventItem) => {
    // Deleting is irreversible, so ask before removing the event and its bookings.
    const confirmed = window.confirm(
      `Delete "${name}"? All of its bookings will be removed too. This cannot be undone.`
    );
    if (!confirmed) return;
    showResult({});
    try {
      await eventsApi.remove(id);
      if (editingId === id) resetForm();
      showResult({ message: 'Event deleted.' });
      await loadEvents();
    } catch (err) {
      showResult({ error: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  const handleAddSeats = async ({ id, name }: EventItem) => {
    const seats = Number(seatInputs[id] ?? 0);
    if (!Number.isInteger(seats) || seats < 1) {
      showResult({ error: 'Enter a whole number of seats (1 or more) to add.' });
      return;
    }
    showResult({});
    try {
      await eventsApi.addSeats(id, seats);
      setSeatInputs((prev) => ({ ...prev, [id]: '' }));
      showResult({ message: `Added ${seats} seats to ${name}.` });
      await loadEvents();
    } catch (err) {
      showResult({ error: err instanceof Error ? err.message : 'Add seats failed' });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Admin event management"
        description="Create and update events, add seats, or remove events from the listing."
      />

      {(error || message) && (
        <div className="mt-6">
          {error && <Alert tone="error">{error}</Alert>}
          {message && (
            <Alert tone="success" onDismiss={() => setMessage(null)}>
              {message}
            </Alert>
          )}
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="scroll-mt-20 rounded-lg border border-zinc-200 bg-white shadow-xs lg:sticky lg:top-20 lg:order-2"
        >
          <div className="border-b border-zinc-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-zinc-900">
              {editingId ? 'Edit event' : 'New event'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {editingId
                ? 'Changes are visible to users as soon as you save.'
                : 'Publish a new event to the listing.'}
            </p>
          </div>

          <div className="space-y-4 px-5 py-5">
            <Field label="Event code" htmlFor="evt-code" hint="Must be unique, e.g. CONF-2026-01.">
              <Input
                id="evt-code"
                required
                value={form.eventCode}
                onChange={(e) => updateField('eventCode')(e.target.value)}
                className="font-mono"
              />
            </Field>

            <Field label="Event name" htmlFor="evt-name">
              <Input
                id="evt-name"
                required
                value={form.name}
                onChange={(e) => updateField('name')(e.target.value)}
              />
            </Field>

            <Field label="Venue" htmlFor="evt-venue">
              <Input
                id="evt-venue"
                required
                value={form.venue}
                onChange={(e) => updateField('venue')(e.target.value)}
              />
            </Field>

            <Field label="Category" htmlFor="evt-category">
              <Select
                id="evt-category"
                value={form.category}
                onChange={(e) => updateField('category')(e.target.value)}
                className="capitalize"
              >
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Date & time" htmlFor="evt-date">
              <Input
                id="evt-date"
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) => updateField('dateTime')(e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Ticket price" htmlFor="evt-price">
                <Input
                  id="evt-price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  leading="$"
                  leadingInset="pl-7"
                  value={form.ticketPrice}
                  onChange={(e) => updateField('ticketPrice')(e.target.value)}
                />
              </Field>
              <Field label="Seats available" htmlFor="evt-seats">
                <Input
                  id="evt-seats"
                  type="number"
                  min="0"
                  required
                  value={form.seatsAvailable}
                  onChange={(e) => updateField('seatsAvailable')(e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className="flex gap-2 border-t border-zinc-100 px-5 py-4">
            <Button type="submit" disabled={submitting} className="flex-1">
              {editingId ? 'Save changes' : 'Create event'}
            </Button>
            {editingId && (
              <Button variant="secondary" onClick={resetForm}>
                Cancel edit
              </Button>
            )}
          </div>
        </form>

        <section
          aria-labelledby="all-events-heading"
          className="rounded-lg border border-zinc-200 bg-white shadow-xs lg:order-1"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
            <h2 id="all-events-heading" className="text-sm font-semibold text-zinc-900">
              All events
            </h2>
            {!loading && <span className="text-xs tabular-nums text-zinc-500">{events.length} total</span>}
          </div>

          {loading ? (
            <div className="space-y-4 p-4" aria-busy="true">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-12 w-12 rounded-md" />
                  <div className="flex-1 space-y-2 pt-1">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={CalendarDays}
                title="No events yet"
                description="Use the form to publish your first event."
              />
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {events.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  isEditing={editingId === event.id}
                  seatInput={seatInputs[event.id] ?? ''}
                  onSeatInputChange={(value) =>
                    setSeatInputs((prev) => ({ ...prev, [event.id]: value }))
                  }
                  onAddSeats={() => handleAddSeats(event)}
                  onEdit={() => handleEdit(event)}
                  onDelete={() => handleDelete(event)}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
