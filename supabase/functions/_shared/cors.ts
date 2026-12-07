declare const Deno: {
  env: { get(key: string): string | undefined };
};

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:8081',
  'http://127.0.0.1:8081',
  'http://localhost:19006',
  'http://127.0.0.1:19006',
  'http://localhost:19000',
  'http://127.0.0.1:19000',
];

function configuredOrigins(): string[] {
  const value = Deno.env.get('ALLOWED_ORIGINS');
  if (!value) return DEFAULT_ALLOWED_ORIGINS;

  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 0 ? origins : DEFAULT_ALLOWED_ORIGINS;
}

/**
 * Builds the CORS headers for a request.
 *
 * Browser origins are only allowed when they are listed in ALLOWED_ORIGINS or
 * match one of the local Expo Web defaults. Non-browser clients (Android) do
 * not send an Origin header and are allowed with a wildcard.
 */
export function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  const allowedOrigins = configuredOrigins();
  const allowAnyOrigin = allowedOrigins.includes('*');
  const permitted = !origin || allowAnyOrigin || allowedOrigins.includes(origin);

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, apikey, content-type, x-client-info, x-region, x-supabase-api-version',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };

  if (permitted) {
    headers['Access-Control-Allow-Origin'] = origin ?? '*';
  }

  return headers;
}

export function optionsResponse(request: Request): Response {
  const headers = getCorsHeaders(request);
  if (!headers['Access-Control-Allow-Origin']) {
    return new Response('Origin not allowed.', { status: 403, headers });
  }

  return new Response(null, { status: 204, headers });
}
