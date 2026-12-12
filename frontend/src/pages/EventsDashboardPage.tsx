import { FormEvent, useCallback, useEffect, useState } from 'react';
import { MapPin, RotateCcw, Search, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { eventsApi, EventSearchParams } from '../api/client';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { Alert, Button, EmptyState, Input, PageHeader, Select, Skeleton } from '../components/ui';
import { EventItem } from '../types';
import { pluralize } from '../utils/format';

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

function hasActiveFilters(filters?: EventSearchParams): filters is EventSearchParams {
  return (
    !!filters && Object.values(filters).some((v) => v !== undefined && v !== '' && v !== false)
  );
}

function EventCardSkeleton() {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex gap-4">
        <Skeleton className="h-12 w-12 rounded-md" />
        <div className="flex-1 space-y-2 pt-1">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
      <div className="mt-5 space-y-2">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <div className="mt-6 flex items-end justify-between border-t border-zinc-100 pt-4">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-9 w-16 rounded-md" />
      </div>
    </div>
  );
}

export function EventsDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (activeFilters?: EventSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = hasActiveFilters(activeFilters)
        ? await eventsApi.search(activeFilters)
        : await eventsApi.list();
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

  const updateFilter = (key: keyof EventSearchParams) => (value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    void loadEvents(filters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    void loadEvents();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Upcoming events"
        description="Find and book concerts, conferences, sports and theatre."
        actions={
          !loading && (
            <p className="hidden text-sm tabular-nums text-zinc-500 sm:block">
              {pluralize(events.length, 'event')}
            </p>
          )
        }
      />

      {bookingConfirmed && (
        <Alert tone="success" className="mt-6" onDismiss={() => setBookingConfirmed(false)}>
          Tickets booked successfully!{' '}
          <Link to="/bookings" className="font-medium underline underline-offset-4">
            View in My Bookings
          </Link>
        </Alert>
      )}

      <form
        onSubmit={handleSearch}
        className="mt-6 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs sm:p-4"
      >
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
          <Input
            type="text"
            aria-label="Search by event name"
            placeholder="Search events"
            leading={<Search className="h-4 w-4" aria-hidden="true" />}
            value={filters.name ?? ''}
            onChange={(e) => updateFilter('name')(e.target.value)}
          />
          <Input
            type="text"
            aria-label="Filter by venue"
            placeholder="Venue"
            leading={<MapPin className="h-4 w-4" aria-hidden="true" />}
            value={filters.venue ?? ''}
            onChange={(e) => updateFilter('venue')(e.target.value)}
          />
          <Select
            aria-label="Filter by category"
            value={filters.category ?? ''}
            onChange={(e) => updateFilter('category')(e.target.value)}
            className="capitalize"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_0.8fr_0.8fr_auto]">
          <div className="col-span-2 sm:col-span-1">
            <Input
              type="date"
              aria-label="Start date"
              leading="From"
              leadingInset="pl-12"
              value={filters.startDate ?? ''}
              onChange={(e) => updateFilter('startDate')(e.target.value)}
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Input
              type="date"
              aria-label="End date"
              leading="To"
              leadingInset="pl-9"
              value={filters.endDate ?? ''}
              onChange={(e) => updateFilter('endDate')(e.target.value)}
            />
          </div>
          <Input
            type="number"
            min="0"
            aria-label="Minimum price"
            placeholder="Min price"
            leading="$"
            leadingInset="pl-7"
            value={filters.minPrice ?? ''}
            onChange={(e) => updateFilter('minPrice')(e.target.value)}
          />
          <Input
            type="number"
            min="0"
            aria-label="Maximum price"
            placeholder="Max price"
            leading="$"
            leadingInset="pl-7"
            value={filters.maxPrice ?? ''}
            onChange={(e) => updateFilter('maxPrice')(e.target.value)}
          />
          <div className="col-span-2 flex justify-end gap-2 lg:col-span-1">
            <Button variant="ghost" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </Button>
            <Button type="submit">Search</Button>
          </div>
        </div>
      </form>

      {error && (
        <Alert tone="error" className="mt-6">
          {error}
        </Alert>
      )}

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No upcoming events matched"
            description="Try a different search, or reset the filters to see every upcoming event."
            action={
              <Button variant="secondary" onClick={handleReset}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
            ))}
          </div>
        )}
      </div>

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={() => {
            setBookingConfirmed(true);
            setSelectedEvent(null);
            void loadEvents(filters);
          }}
        />
      )}
    </div>
  );
}
