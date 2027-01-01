const API_BASE = '/api';

export function getStoredToken(): string | null {
  return localStorage.getItem('prismchart_token');
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem('prismchart_token', token);
  } else {
    localStorage.removeItem('prismchart_token');
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
