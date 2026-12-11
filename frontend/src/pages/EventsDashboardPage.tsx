import { FormEvent, useCallback, useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { eventsApi, EventSearchParams } from '../api/client';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { EventItem } from '../types';

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (activeFilters?: EventSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const hasFilters =
        activeFilters &&
        Object.values(activeFilters).some((v) => v !== undefined && v !== '' && v !== false);
      const res = hasFilters ? await eventsApi.search(activeFilters) : await eventsApi.list();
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

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    void loadEvents(filters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    void loadEvents();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Upcoming Events</h1>
          <p className="text-sm text-slate-600">
            Discover concerts, conferences, sports, and theatre near you.
          </p>
        </div>
      </div>

      {banner && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {banner}
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="mb-8 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
      >
        <input
          type="text"
          aria-label="Search by event name"
          placeholder="Search event name..."
          value={filters.name ?? ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <input
          type="text"
          aria-label="Filter by venue"
          placeholder="Venue..."
          value={filters.venue ?? ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <select
          aria-label="Filter by category"
          value={filters.category ?? ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            aria-label="Minimum price"
            placeholder="Min $"
            value={filters.minPrice ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
            className="w-1/2 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            aria-label="Maximum price"
            placeholder="Max $"
            value={filters.maxPrice ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
            className="w-1/2 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <input
          type="date"
          aria-label="Start date"
          value={filters.startDate ?? ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <input
          type="date"
          aria-label="End date"
          value={filters.endDate ?? ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />

        <div className="flex gap-2 sm:col-span-2 lg:justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Search className="h-4 w-4" />
            Search
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-medium text-slate-700">No upcoming events matched.</p>
          <p className="mt-1 text-sm text-slate-500">Try adjusting your search filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={() => {
            setSelectedEvent(null);
            setBanner('Tickets booked successfully!');
            void loadEvents(filters);
          }}
        />
      )}
    </div>
  );
}
