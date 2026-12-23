/* ============================================================================
   VERCEL SERVERLESS PROXY — FREE PUBLIC LISTENBRAINZ API (ZERO SECRETS)
   Avoids any browser CORS restrictions when Spotify Lab fetches Joel's public
   24/7 ListenBrainz listening log (synced automatically from Spotify).
   ============================================================================ */

export default async function handler(req, res) {
  const { user, endpoint = 'listens', count = '100', min_ts = '', max_ts = '' } = req.query || {};
  const cleanUser = String(user || '').trim();
  if (!cleanUser || !/^[a-zA-Z0-9._-]+$/.test(cleanUser)) {
    return res.status(400).json({ error: 'Invalid ListenBrainz username.' });
  }

  const allowed = endpoint === 'playing-now' ? 'playing-now' : 'listens';
  const params = new URLSearchParams();
  if (allowed === 'listens') {
    params.set('count', String(Math.min(100, Math.max(1, Number(count) || 100))));
    if (min_ts && /^\d+$/.test(String(min_ts))) params.set('min_ts', String(min_ts));
    if (max_ts && /^\d+$/.test(String(max_ts))) params.set('max_ts', String(max_ts));
  }

  const qs = params.toString();
  const targetUrl = `https://api.listenbrainz.org/1/user/${encodeURIComponent(cleanUser)}/${allowed}${qs ? `?${qs}` : ''}`;

  try {
    const upstream = await fetch(targetUrl, {
      headers: { Accept: 'application/json', 'User-Agent': 'joelsanto-spotify-lab/1.0' },
    });
    const text = await upstream.text();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(502).json({ error: err?.message || 'Failed to reach ListenBrainz API.' });
  }
}
