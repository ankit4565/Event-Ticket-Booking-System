import { Clock, MapPin } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate, isPast } from '../utils/format';
import { Button, DateTile } from './ui';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

/** Seats at or below this count are flagged as nearly sold out. */
const LOW_SEATS_THRESHOLD = 10;

function SeatStatus({ seats, started }: { seats: number; started: boolean }) {
  if (started) return <span className="text-zinc-500">Already started</span>;
  if (seats <= 0) return <span className="font-medium text-red-600">Sold out</span>;
  if (seats <= LOW_SEATS_THRESHOLD) {
    return <span className="font-medium text-amber-600">Only {seats} seats left</span>;
  }
  return <span className="text-zinc-500">{seats} seats available</span>;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const started = isPast(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;

  return (
    <article className="flex flex-col rounded-lg border border-zinc-200 bg-white p-5 shadow-xs transition hover:border-zinc-300 hover:shadow-sm">
      <div className="flex items-start gap-4">
        <DateTile iso={event.dateTime} muted={started} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              {event.category}
            </p>
            <p className="font-mono text-[11px] text-zinc-400">{event.eventCode}</p>
          </div>
          <h3 className="mt-1 font-semibold leading-snug text-zinc-900">{event.name}</h3>
        </div>
      </div>

      <div className="mb-5 mt-4 space-y-1.5 text-sm text-zinc-600">
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
          <span className="truncate">{event.venue}</span>
        </p>
        <p className="flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
          <span>{formatEventDate(event.dateTime)}</span>
        </p>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-zinc-100 pt-4">
        <div>
          <p className="text-lg font-semibold tabular-nums text-zinc-900">
            {formatCurrency(event.ticketPrice)}
          </p>
          <p className="text-xs">
            <SeatStatus seats={event.seatsAvailable} started={started} />
          </p>
        </div>

        <Button
          aria-label={`Book ${event.name}`}
          disabled={started || soldOut}
          onClick={() => onBook(event)}
        >
          {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
        </Button>
      </div>
    </article>
  );
}
