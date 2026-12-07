export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'private, no-store, max-age=0');

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !secretKey) {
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
    stage = 'request';
    const upstream = await fetch(query, {
      headers: {
        apikey: secretKey,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!upstream.ok) {
      console.error('SUPABASE_NOTES_QUERY_FAILED', { status: upstream.status });
      return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    }

    stage = 'parse-response';
    const data = await upstream.json();
    if (!Array.isArray(data)) {
      console.error('SUPABASE_NOTES_RESPONSE_INVALID');
      return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    }

    const notes = data
      .filter((note) => typeof note.title === 'string' && typeof note.content === 'string')
      .map(({ title, content }) => ({ title, content }));
    return response.status(200).json({ notes });
  } catch (error) {
    const causeCode = error?.cause?.code;
    console.error('SUPABASE_NOTES_CLIENT_FAILED', {
      stage,
      name: error instanceof Error ? error.name : 'UnknownError',
      causeCode: typeof causeCode === 'string' && /^[A-Za-z0-9_]{1,40}$/u.test(causeCode)
        ? causeCode
        : 'unclassified',
    });
    return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
  }
}

