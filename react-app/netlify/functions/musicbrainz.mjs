// Netlify Function: read-only MusicBrainz proxy with an identifying User-Agent.
// Only the few API paths used by the private importer are accepted.
const allowedPath = /^\/(?:release-group\/|release|release\/[a-f0-9-]{36})(?:\?.*)?$/i;
const userAgent = 'Nishuville/1.0 (https://nishuville.netlify.app)';

export async function handler(event) {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Method not allowed' };
  const path = event.queryStringParameters?.path ?? '';
  if (path.length > 1400 || !allowedPath.test(path)) return { statusCode: 400, body: 'Invalid MusicBrainz path' };
  try {
    const response = await fetch(`https://musicbrainz.org/ws/2${path}`, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    const body = await response.text();
    return {
      statusCode: response.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': response.ok ? 'public, max-age=300' : 'no-store' },
      body
    };
  } catch (error) {
    console.error('MusicBrainz upstream failed:', error);
    return { statusCode: 502, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'MusicBrainz temporarily unavailable' }) };
  }
}
