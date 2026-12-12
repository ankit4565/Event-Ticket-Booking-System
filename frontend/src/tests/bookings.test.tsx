import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEvent, daysFromNow, jsonResponse, mockFetch, renderApp, signInAs } from './helpers';

const pastEvent = buildEvent({
  id: 'evt-3',
  eventCode: 'PAST-03',
  name: 'Started Play',
  dateTime: daysFromNow(-1),
});

describe('My Bookings', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    signInAs('USER');
  });

  it('labels confirmed bookings for events that already happened as Past, without a Cancel button', async () => {
    mockFetch((url) =>
      url.endsWith('/api/bookings/me')
        ? jsonResponse({
            bookings: [
              {
                id: 'b9',
                userId: 'u1',
                eventId: 'evt-3',
                tickets: 1,
                totalPrice: 75,
                bookedAt: daysFromNow(-3),
                status: 'confirmed',
                event: pastEvent,
              },
            ],
          })
        : undefined
    );

    renderApp('/bookings');

    expect(await screen.findByText('Started Play')).toBeInTheDocument();
    expect(screen.getByText('Past')).toBeInTheDocument();
    expect(screen.queryByText(/^confirmed$/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('shows an empty state that links back to the events list', async () => {
    mockFetch((url) =>
      url.endsWith('/api/bookings/me') ? jsonResponse({ bookings: [] }) : undefined
    );

    renderApp('/bookings');

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });
});
