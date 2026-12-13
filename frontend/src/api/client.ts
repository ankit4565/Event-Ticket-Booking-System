import { TOKEN_STORAGE_KEY } from '../config/storageKeys';
import { BookingItem, EventItem, User } from '../types';

let unauthorizedHandler: (() => void) | null = null;

/**
 * Registers a callback for when an authenticated request is rejected with 401
 * (expired or invalid token). AuthContext uses it to end the session, which
 * keeps this module free of any React or routing knowledge.
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Only a request that carried a token means "session expired"; a failed
    // login also returns 401 but must keep the user on the form with the message.
    if (res.status === 401 && token) {
      unauthorizedHandler?.();
    }
    throw new Error(data?.error?.message ?? `Request failed (${res.status})`);
  }

  return data as T;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export const eventsApi = {
  list: (includePast = false) =>
    apiRequest<{ events: EventItem[] }>(
      includePast ? '/api/events?includePast=true' : '/api/events'
    ),
  search: (params: EventSearchParams) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== false) {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return apiRequest<{ events: EventItem[] }>(qs ? `/api/events/search?${qs}` : '/api/events');
  },
  create: (payload: Omit<EventItem, 'id'>) =>
    apiRequest<{ event: EventItem }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Partial<Omit<EventItem, 'id'>>) =>
    apiRequest<{ event: EventItem }>(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    apiRequest<{ message: string }>(`/api/events/${id}`, {
      method: 'DELETE',
    }),
  addSeats: (id: string, seats: number) =>
    apiRequest<{ event: EventItem }>(`/api/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),
};

export const bookingsApi = {
  book: (eventId: string, tickets: number) =>
    apiRequest<{ booking: BookingItem }>(`/api/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),
  myBookings: () => apiRequest<{ bookings: BookingItem[] }>('/api/bookings/me'),
  cancel: (bookingId: string) =>
    apiRequest<{ booking: BookingItem }>(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),
};
