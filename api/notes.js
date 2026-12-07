import { createClient } from '@supabase/supabase-js';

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

  try {
    const supabase = createClient(supabaseUrl, secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
    const { data, error } = await supabase
      .from('learning_notes')
      .select('title,content')
      .order('created_at', { ascending: true });

    if (error || !Array.isArray(data)) {
      console.error('SUPABASE_NOTES_QUERY_FAILED', {
        code: typeof error?.code === 'string' ? error.code : 'unknown',
      });
      return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    }

    const notes = data
      .filter((note) => typeof note.title === 'string' && typeof note.content === 'string')
      .map(({ title, content }) => ({ title, content }));
    return response.status(200).json({ notes });
  } catch (error) {
    console.error('SUPABASE_NOTES_CLIENT_FAILED', {
      name: error instanceof Error ? error.name : 'UnknownError',
    });
    return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
  }
}

