import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';

const futureIso = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const mockEvents = [
  {
    id: 'evt-1',
    eventCode: 'CONC-01',
    name: 'Synthwave Live',
    venue: 'Starlight Hall',
    category: 'concert',
    dateTime: futureIso(5),
    ticketPrice: 75,
    seatsAvailable: 10,
  },
  {
    id: 'evt-2',
    eventCode: 'SOLD-02',
    name: 'Sold Out Derby',
    venue: 'City Stadium',
    category: 'sports',
    dateTime: futureIso(8),
    ticketPrice: 120,
    seatsAvailable: 0,
  },
  {
    id: 'evt-3',
    eventCode: 'PAST-03',
    name: 'Started Play',
    venue: 'Royal Theatre',
    category: 'theatre',
    dateTime: pastIso(1),
    ticketPrice: 50,
    seatsAvailable: 15,
  },
];

function jsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

describe('StagePass Frontend SPA', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated visitors to Login and signs in to show Events Dashboard', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/login')) {
        return jsonResponse({
          token: 'jwt-token',
          user: { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER', createdAt: '' },
        });
      }
      if (url.endsWith('/api/events')) {
        return jsonResponse({ events: mockEvents });
      }
      return jsonResponse({ error: { message: 'Not found' } }, 404);
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Synthwave Live')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('disables Book button when event is sold out or already started, and books available event', async () => {
    localStorage.setItem('stagepass_token', 'jwt-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER', createdAt: '' })
    );

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith('/api/events')) {
        return jsonResponse({ events: mockEvents });
      }
      if (url.endsWith('/api/events/evt-1/book')) {
        return jsonResponse(
          {
            booking: {
              id: 'b1',
              userId: 'u1',
              eventId: 'evt-1',
              tickets: 2,
              totalPrice: 150,
              bookedAt: new Date().toISOString(),
              status: 'confirmed',
              event: mockEvents[0],
            },
          },
          201
        );
      }
      return jsonResponse({});
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Synthwave Live')).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole('button', { name: /book/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled(); // Sold Out
    expect(bookButtons[2]).toBeDisabled(); // Past event

    const user = userEvent.setup();
    await user.click(bookButtons[0]);

    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events/evt-1/book',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('shows My Bookings and allows cancelling an upcoming confirmed booking', async () => {
    localStorage.setItem('stagepass_token', 'jwt-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER', createdAt: '' })
    );

    let bookings = [
      {
        id: 'b1',
        userId: 'u1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: 150,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: mockEvents[0],
      },
      {
        id: 'b2',
        userId: 'u1',
        eventId: 'evt-3',
        tickets: 1,
        totalPrice: 50,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: mockEvents[2], // past event
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith('/api/bookings/me')) {
        return jsonResponse({ bookings });
      }
      if (url.endsWith('/api/bookings/b1/cancel')) {
        bookings = bookings.map((b) => (b.id === 'b1' ? { ...b, status: 'cancelled' } : b));
        return jsonResponse({ booking: bookings[0] });
      }
      return jsonResponse({});
    });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Synthwave Live')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1); // Only upcoming confirmed booking is cancellable

    const user = userEvent.setup();
    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
    });
  });

  it('allows ADMIN users to access Admin Console and create an event', async () => {
    localStorage.setItem('stagepass_token', 'admin-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'admin@stagepass.dev', role: 'ADMIN', createdAt: '' })
    );

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = String(input);
      if (url.startsWith('/api/events') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({ events: mockEvents });
      }
      if (url === '/api/events' && init?.method === 'POST') {
        return jsonResponse({ event: { ...mockEvents[0], id: 'evt-new', eventCode: 'NEW-99' } }, 201);
      }
      return jsonResponse({});
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /admin event management/i })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/event code/i), 'NEW-99');
    await user.type(screen.getByLabelText(/event name/i), 'AI Summit');
    await user.type(screen.getByLabelText(/venue/i), 'Expo Hall');
    await user.type(screen.getByLabelText(/date & time/i), '2027-05-10T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '99');
    await user.type(screen.getByLabelText(/seats available/i), '100');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });
});