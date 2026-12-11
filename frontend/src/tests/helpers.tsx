import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../App';
import { EventItem, Role } from '../types';

/** ISO timestamp `days` days from now (negative values go into the past). */
export const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

export function buildEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'evt-1',
    eventCode: 'CONC-01',
    name: 'Synthwave Live',
    venue: 'Starlight Hall',
    category: 'concert',
    dateTime: daysFromNow(5),
    ticketPrice: 75,
    seatsAvailable: 10,
    ...overrides,
  };
}

/** Resolves to a JSON `Response`, mirroring what `fetch` returns from the API. */
export function jsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

/** Seeds localStorage with a session so protected routes render immediately. */
export function signInAs(role: Role = 'USER') {
  localStorage.setItem('stagepass_token', `${role.toLowerCase()}-token`);
  localStorage.setItem(
    'stagepass_user',
    JSON.stringify({
      id: role === 'ADMIN' ? 'a1' : 'u1',
      name: role === 'ADMIN' ? 'Admin' : 'Alice',
      email: role === 'ADMIN' ? 'admin@stagepass.dev' : 'alice@example.com',
      role,
      createdAt: '',
    })
  );
}

type FetchHandler = (url: string, init: RequestInit | undefined) => Promise<Response> | undefined;

/**
 * Replaces global fetch with a router-style mock. Return `undefined` from the
 * handler to fall through to an empty 200 response.
 */
export function mockFetch(handler: FetchHandler) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation((input, init) => handler(String(input), init) ?? jsonResponse({}));
}

export function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}
