import { get as httpsGet } from 'node:https';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

let loginVerifier;

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'private, no-store, max-age=0');

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const authorization = request.headers.authorization;
  if (typeof authorization !== 'string' || !authorization.trim()) {
    return response.status(401).json({ error: 'LOGIN_REQUIRED' });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  // API keys contain no whitespace; remove copy/paste line breaks before using as a header.
  const secretKey = process.env.SUPABASE_SECRET_KEY?.replace(/\s/gu, '');
  if (!supabaseUrl || !secretKey) {
    return response.status(500).json({ error: 'SERVER_CONFIGURATION_MISSING' });
  }

  try {
    loginVerifier ??= createLoginVerifier({ config, supabaseSecretKey: secretKey });
    const identity = await loginVerifier(authorization);
    if (!identity) return response.status(401).json({ error: 'LOGIN_REQUIRED' });
  } catch {
    return response.status(500).json({ error: 'SERVER_CONFIGURATION_MISSING' });
  }

  let stage = 'parse-url';
  try {
    const baseUrl = new URL(supabaseUrl);
    if (baseUrl.protocol !== 'https:') {
      return response.status(500).json({ error: 'SERVER_CONFIGURATION_MISSING' });
    }
    const query = new URL('/rest/v1/learning_notes', baseUrl);
    query.searchParams.set('select', 'title,content');
    query.searchParams.set('order', 'created_at.asc');
    stage = 'request-create';
    const upstream = await new Promise((resolve, reject) => {
      const upstreamRequest = httpsGet(query, {
        headers: {
          apikey: secretKey,
          Accept: 'application/json',
        },
      }, (upstreamResponse) => {
        stage = 'response';
        let body = '';
        upstreamResponse.setEncoding('utf8');
        upstreamResponse.on('data', (chunk) => { body += chunk; });
        upstreamResponse.on('end', () => resolve({
          status: upstreamResponse.statusCode || 0,
          body,
        }));
      });
      upstreamRequest.setTimeout(10000, () => {
        const timeout = new Error('Supabase request timed out');
        timeout.code = 'ETIMEDOUT';
        upstreamRequest.destroy(timeout);
      });
      upstreamRequest.on('error', reject);
      stage = 'request-wait';
    });

    if (upstream.status < 200 || upstream.status >= 300) {
      console.error('SUPABASE_NOTES_QUERY_FAILED', { status: upstream.status });
      return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    }

    stage = 'parse-response';
    const data = JSON.parse(upstream.body);
    if (!Array.isArray(data)) {
      console.error('SUPABASE_NOTES_RESPONSE_INVALID');
      return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    }

    const notes = data
      .filter((note) => typeof note.title === 'string' && typeof note.content === 'string')
      .map(({ title, content }) => ({ title, content }));
    return response.status(200).json({ notes });
  } catch (error) {
    const errorCode = error?.code ?? error?.cause?.code;
    console.error('SUPABASE_NOTES_CLIENT_FAILED', {
      stage,
      name: error instanceof Error ? error.name : 'UnknownError',
      errorCode: typeof errorCode === 'string' && /^[A-Za-z0-9_]{1,40}$/u.test(errorCode)
        ? errorCode
        : 'unclassified',
    });
    return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
  }
}
