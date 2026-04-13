const CLIENT_ID = 'plexy-custom-client';
const PRODUCT_NAME = 'Plexy';

const PLEX_HEADERS = {
  Accept: 'application/json',
  'X-Plex-Product': PRODUCT_NAME,
  'X-Plex-Version': '1.0.0',
  'X-Plex-Client-Identifier': CLIENT_ID,
};

interface PlexPin {
  id: number;
  code: string;
  authToken: string | null;
}

export async function requestPin(): Promise<PlexPin> {
  const res = await fetch('/plex-api/api/v2/pins', {
    method: 'POST',
    headers: {
      ...PLEX_HEADERS,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'strong=true',
  });
  if (!res.ok) throw new Error(`PIN request failed: ${res.status}`);
  const data = await res.json();
  return { id: data.id, code: data.code, authToken: data.authToken };
}

export function getLoginUrl(pinCode: string): string {
  const params = new URLSearchParams({
    clientID: CLIENT_ID,
    code: pinCode,
    'context[device][product]': PRODUCT_NAME,
  });
  return `https://app.plex.tv/auth#?${params.toString()}`;
}

export async function checkPin(pinId: number): Promise<string | null> {
  const res = await fetch(`/plex-api/api/v2/pins/${pinId}`, {
    headers: PLEX_HEADERS,
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.authToken || null;
}

export function saveToken(token: string) {
  localStorage.setItem('plex_token', token);
}

export function getToken(): string | null {
  return localStorage.getItem('plex_token');
}

export function clearToken() {
  localStorage.removeItem('plex_token');
  localStorage.removeItem('plex_server');
}

export function getPlexHeaders() {
  return {
    ...PLEX_HEADERS,
    'X-Plex-Token': getToken() || '',
  };
}
