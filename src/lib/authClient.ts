// Strictly in-memory session token holder (never written to localStorage or sessionStorage)
let memoryAuthToken: string | null = null;

export function setInMemoryAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return memoryAuthToken;
}

export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers ?? {});
  if (memoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }
  return fetch(input, {
    ...init,
    headers,
  });
}

export async function downloadAuthenticatedBinary(
  objectKeyOrUrl: string,
  fileName?: string
): Promise<boolean> {
  const url = objectKeyOrUrl.startsWith('/api/')
    ? objectKeyOrUrl
    : `/api/storage/binary/object?key=${encodeURIComponent(objectKeyOrUrl)}`;

  const res = await authFetch(url);
  if (!res.ok) return false;
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = fileName || 'download.bin';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  return true;
}
