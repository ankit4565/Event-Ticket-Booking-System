import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEvent, jsonResponse, mockFetch, renderApp, signInAs } from './helpers';

describe('Authentication', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows the API error message when login fails and stays on the login page', async () => {
    mockFetch((url) =>
      url.endsWith('/api/auth/login')
        ? jsonResponse({ error: { message: 'Invalid email or password' } }, 401)
        : undefined
    );

    renderApp('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(localStorage.getItem('stagepass_token')).toBeNull();
  });

  it('registers a new account, stores the session and opens the dashboard', async () => {
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/api/auth/register')) {
        return jsonResponse(
          {
            token: 'new-token',
            user: { id: 'u2', name: 'Bob', email: 'bob@example.com', role: 'USER', createdAt: '' },
          },
          201
        );
      }
      if (url.endsWith('/api/events')) return jsonResponse({ events: [buildEvent()] });
      return undefined;
    });

    renderApp('/register');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/full name/i), 'Bob');
    await user.type(screen.getByLabelText(/email/i), 'bob@example.com');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Synthwave Live')).toBeInTheDocument();
    expect(localStorage.getItem('stagepass_token')).toBe('new-token');
    const [, init] = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/register'))!;
    expect(JSON.parse(String(init?.body))).toEqual({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'secret123',
    });
  });

  it('logs out, clears the stored session and returns to the login page', async () => {
    signInAs('USER');
    mockFetch((url) =>
      url.endsWith('/api/events') ? jsonResponse({ events: [buildEvent()] }) : undefined
    );

    renderApp('/');
    await screen.findByText('Synthwave Live');

    await userEvent.setup().click(screen.getByRole('button', { name: /logout/i }));

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(localStorage.getItem('stagepass_token')).toBeNull();
    expect(localStorage.getItem('stagepass_user')).toBeNull();
  });

  it('keeps regular users out of the admin console', async () => {
    signInAs('USER');
    mockFetch((url) =>
      url.endsWith('/api/events') ? jsonResponse({ events: [buildEvent()] }) : undefined
    );

    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /admin event management/i })
    ).not.toBeInTheDocument();
  });

  it('sends the bearer token with authenticated requests', async () => {
    signInAs('USER');
    const fetchMock = mockFetch((url) =>
      url.endsWith('/api/events') ? jsonResponse({ events: [] }) : undefined
    );

    renderApp('/');

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer user-token');
  });

  it('signs the user out and returns to login when the session token has expired', async () => {
    signInAs('USER');
    mockFetch((url) =>
      url.endsWith('/api/events')
        ? jsonResponse({ error: { message: 'Invalid or expired token' } }, 401)
        : undefined
    );

    renderApp('/');

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(localStorage.getItem('stagepass_token')).toBeNull();
    expect(localStorage.getItem('stagepass_user')).toBeNull();
  });

  it.each([
    { button: /demo user/i, email: 'user@stagepass.dev', password: 'User123!', role: 'USER' },
    { button: /demo admin/i, email: 'admin@stagepass.dev', password: 'Admin123!', role: 'ADMIN' },
  ])('signs in with one click using the $role demo account', async ({ button, email, password, role }) => {
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/api/auth/login')) {
        return jsonResponse({
          token: 'demo-token',
          user: { id: 'd1', name: 'Demo', email, role, createdAt: '' },
        });
      }
      if (url.startsWith('/api/events')) return jsonResponse({ events: [buildEvent()] });
      return undefined;
    });

    renderApp('/login');
    expect(screen.getByText(email)).toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole('button', { name: button }));

    await waitFor(() => expect(localStorage.getItem('stagepass_token')).toBe('demo-token'));
    const [, init] = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/api/auth/login'))!;
    expect(JSON.parse(String(init?.body))).toEqual({ email, password });
  });
});
