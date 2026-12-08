const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = (configuredBaseUrl || 'http://localhost:4000/api/v1').replace(/\/+$/, '');

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface ApiErrorPayload {
  message?: string;
}

function readErrorMessage(payload: unknown, fallback: string): string {
  if (
    payload &&
    typeof payload === 'object' &&
    'message' in payload &&
    typeof payload.message === 'string'
  ) {
    return payload.message;
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    if (init?.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new Error('Could not reach Bridge. Check that the API is running and try again.');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  if (!response.ok) {
    throw new Error(readErrorMessage(payload, `Request failed (${response.status})`));
  }

  if (!payload || typeof payload !== 'object' || !('success' in payload)) {
    throw new Error('Bridge returned an unexpected response. Please try again.');
  }

  const envelope = payload as ApiEnvelope<T> & ApiErrorPayload;
  if (!envelope.success) {
    throw new Error(envelope.message || 'The request could not be completed.');
  }

  return envelope.data;
}

export function getApi<T>(path: string): Promise<T> {
  return request<T>(path);
}

export function postApi<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
