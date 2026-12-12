import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEvent, jsonResponse, mockFetch, renderApp, signInAs } from './helpers';

const concert = buildEvent();
const conference = buildEvent({
  id: 'evt-2',
  eventCode: 'CONF-02',
  name: 'Cloud Summit',
  venue: 'Expo Centre',
  category: 'conference',
  ticketPrice: 200,
  seatsAvailable: 50,
});

describe('Events dashboard', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    signInAs('USER');
  });

  it('sends the chosen filters to the search endpoint and shows only matching events', async () => {
    const fetchMock = mockFetch((url) => {
      if (url.startsWith('/api/events/search')) return jsonResponse({ events: [conference] });
      if (url.endsWith('/api/events')) return jsonResponse({ events: [concert, conference] });
      return undefined;
    });

    renderApp('/');
    await screen.findByText('Synthwave Live');

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/search by event name/i), 'summit');
    await user.selectOptions(screen.getByLabelText(/filter by category/i), 'conference');
    await user.type(screen.getByLabelText(/minimum price/i), '100');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() => expect(screen.queryByText('Synthwave Live')).not.toBeInTheDocument());
    expect(screen.getByText('Cloud Summit')).toBeInTheDocument();

    const searchUrl = String(
      fetchMock.mock.calls.find(([u]) => String(u).startsWith('/api/events/search'))![0]
    );
    const params = new URL(searchUrl, 'http://localhost').searchParams;
    expect(params.get('name')).toBe('summit');
    expect(params.get('category')).toBe('conference');
    expect(params.get('minPrice')).toBe('100');
    expect(params.has('venue')).toBe(false);
  });

  it('resets the filters and reloads every upcoming event', async () => {
    mockFetch((url) => {
      if (url.startsWith('/api/events/search')) return jsonResponse({ events: [] });
      if (url.endsWith('/api/events')) return jsonResponse({ events: [concert, conference] });
      return undefined;
    });

    renderApp('/');
    await screen.findByText('Synthwave Live');

    const user = userEvent.setup();
    const nameInput = screen.getByLabelText(/search by event name/i);
    await user.type(nameInput, 'nothing-matches');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(await screen.findByText(/no upcoming events matched/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset/i }));

    expect(await screen.findByText('Synthwave Live')).toBeInTheDocument();
    expect(nameInput).toHaveValue('');
  });

  it('previews the total price and rejects more tickets than seats available without calling the API', async () => {
    const fetchMock = mockFetch((url) =>
      url.endsWith('/api/events') ? jsonResponse({ events: [concert] }) : undefined
    );

    renderApp('/');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /book synthwave live/i }));

    const ticketInput = screen.getByLabelText(/number of tickets/i);

    await user.clear(ticketInput);
    await user.type(ticketInput, '3');
    expect(screen.getByText('$225.00')).toBeInTheDocument();

    await user.clear(ticketInput);
    await user.type(ticketInput, '11');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(
      await screen.findByText(/whole number between 1 and 10/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      '/api/events/evt-1/book',
      expect.anything()
    );
  });

  it('shows the server error inside the modal when booking is rejected', async () => {
    mockFetch((url) => {
      if (url.endsWith('/api/events')) return jsonResponse({ events: [concert] });
      if (url.endsWith('/api/events/evt-1/book')) {
        return jsonResponse({ error: { message: 'Not enough seats available' } }, 400);
      }
      return undefined;
    });

    renderApp('/');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /book synthwave live/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText('Not enough seats available')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /book tickets/i })).toBeInTheDocument();
  });

  it('confirms a successful booking and refreshes seat availability', async () => {
    let seats = 10;
    mockFetch((url) => {
      if (url.endsWith('/api/events')) {
        return jsonResponse({ events: [{ ...concert, seatsAvailable: seats }] });
      }
      if (url.endsWith('/api/events/evt-1/book')) {
        seats -= 4;
        return jsonResponse({ booking: { id: 'b1' } }, 201);
      }
      return undefined;
    });

    renderApp('/');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /book synthwave live/i }));
    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '4');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/tickets booked successfully/i)).toBeInTheDocument();
    expect(await screen.findByText(/only 6 seats left/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /book tickets/i })).not.toBeInTheDocument();
  });

  it('opens an accessible dialog with ticket stepper buttons that closes on Escape', async () => {
    mockFetch((url) =>
      url.endsWith('/api/events')
        ? jsonResponse({ events: [{ ...concert, seatsAvailable: 2 }] })
        : undefined
    );

    renderApp('/');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /book synthwave live/i }));

    const dialog = screen.getByRole('dialog', { name: /book tickets/i });
    const ticketInput = within(dialog).getByLabelText(/number of tickets/i);
    const decrease = within(dialog).getByRole('button', { name: /decrease tickets/i });
    const increase = within(dialog).getByRole('button', { name: /increase tickets/i });

    expect(ticketInput).toHaveValue(1);
    expect(decrease).toBeDisabled();

    await user.click(increase);
    expect(ticketInput).toHaveValue(2);
    expect(within(dialog).getByText('$150.00')).toBeInTheDocument();
    expect(increase).toBeDisabled(); // cannot exceed the 2 seats available

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
