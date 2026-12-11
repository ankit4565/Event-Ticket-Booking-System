import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEvent, jsonResponse, mockFetch, renderApp, signInAs } from './helpers';

const concert = buildEvent();

function isGet(init: RequestInit | undefined) {
  return !init?.method || init.method === 'GET';
}

function bodyOf(fetchMock: ReturnType<typeof mockFetch>, url: string, method: string) {
  const call = fetchMock.mock.calls.find(([u, i]) => String(u) === url && i?.method === method);
  return call ? JSON.parse(String(call[1]?.body)) : undefined;
}

describe('Admin event management', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    signInAs('ADMIN');
  });

  it('loads past events too, so admins can manage every event', async () => {
    const fetchMock = mockFetch((url, init) =>
      url.startsWith('/api/events') && isGet(init) ? jsonResponse({ events: [concert] }) : undefined
    );

    renderApp('/admin');

    await screen.findByText('Synthwave Live');
    expect(fetchMock).toHaveBeenCalledWith('/api/events?includePast=true', expect.anything());
  });

  it('pre-fills the form when editing and sends the changes with PUT', async () => {
    const fetchMock = mockFetch((url, init) => {
      if (url.startsWith('/api/events') && isGet(init)) return jsonResponse({ events: [concert] });
      if (url === '/api/events/evt-1' && init?.method === 'PUT') {
        return jsonResponse({ event: { ...concert, ticketPrice: 90 } });
      }
      return undefined;
    });

    renderApp('/admin');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /edit/i }));

    expect(screen.getByLabelText(/event code/i)).toHaveValue('CONC-01');
    expect(screen.getByLabelText(/event name/i)).toHaveValue('Synthwave Live');

    const price = screen.getByLabelText(/ticket price/i);
    await user.clear(price);
    await user.type(price, '90');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText(/event updated successfully/i)).toBeInTheDocument();
    expect(bodyOf(fetchMock, '/api/events/evt-1', 'PUT')).toMatchObject({
      eventCode: 'CONC-01',
      ticketPrice: 90,
      seatsAvailable: 10,
    });
    expect(screen.getByRole('button', { name: /create event/i })).toBeInTheDocument();
  });

  it('shows the server error when an event code is already taken', async () => {
    mockFetch((url, init) => {
      if (url.startsWith('/api/events') && isGet(init)) return jsonResponse({ events: [] });
      if (url === '/api/events' && init?.method === 'POST') {
        return jsonResponse({ error: { message: 'Event code already exists' } }, 409);
      }
      return undefined;
    });

    renderApp('/admin');
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: /admin event management/i });
    await user.type(screen.getByLabelText(/event code/i), 'CONC-01');
    await user.type(screen.getByLabelText(/event name/i), 'Duplicate');
    await user.type(screen.getByLabelText(/venue/i), 'Hall');
    await user.type(screen.getByLabelText(/date & time/i), '2027-05-10T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '10');
    await user.type(screen.getByLabelText(/seats available/i), '5');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('Event code already exists')).toBeInTheDocument();
    expect(screen.getByLabelText(/event code/i)).toHaveValue('CONC-01');
  });

  it('adds seats to an event', async () => {
    let seats = 10;
    const fetchMock = mockFetch((url, init) => {
      if (url.startsWith('/api/events') && isGet(init)) {
        return jsonResponse({ events: [{ ...concert, seatsAvailable: seats }] });
      }
      if (url === '/api/events/evt-1/add-seats') {
        seats += 25;
        return jsonResponse({ event: { ...concert, seatsAvailable: seats } });
      }
      return undefined;
    });

    renderApp('/admin');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/add seats for synthwave live/i), '25');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(await screen.findByText(/added 25 seats/i)).toBeInTheDocument();
    expect(bodyOf(fetchMock, '/api/events/evt-1/add-seats', 'POST')).toEqual({ seats: 25 });
    expect(await screen.findByText(/35 seats/)).toBeInTheDocument();
  });

  it('rejects an invalid seat count without calling the API', async () => {
    const fetchMock = mockFetch((url, init) =>
      url.startsWith('/api/events') && isGet(init) ? jsonResponse({ events: [concert] }) : undefined
    );

    renderApp('/admin');
    const user = userEvent.setup();
    await screen.findByText('Synthwave Live');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(await screen.findByText(/whole number of seats/i)).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock).not.toHaveBeenCalledWith('/api/events/evt-1/add-seats', expect.anything())
    );
  });

  it('deletes an event only after the admin confirms', async () => {
    let events = [concert];
    const fetchMock = mockFetch((url, init) => {
      if (url.startsWith('/api/events') && isGet(init)) return jsonResponse({ events });
      if (url === '/api/events/evt-1' && init?.method === 'DELETE') {
        events = [];
        return jsonResponse({ message: 'Event deleted successfully' });
      }
      return undefined;
    });
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValueOnce(false);

    renderApp('/admin');
    const user = userEvent.setup();
    const deleteButton = await screen.findByRole('button', { name: /delete/i });

    await user.click(deleteButton);
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining('Synthwave Live'));
    expect(fetchMock).not.toHaveBeenCalledWith('/api/events/evt-1', expect.anything());

    confirmSpy.mockReturnValueOnce(true);
    await user.click(deleteButton);

    expect(await screen.findByText(/event deleted/i)).toBeInTheDocument();
    expect(screen.queryByText('Synthwave Live')).not.toBeInTheDocument();
  });
});
