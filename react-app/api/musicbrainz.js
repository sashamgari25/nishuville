
const allowedPath =
  /^\/(?:release-group\/|release|release\/[a-f0-9-]{36})(?:\?.*)?$/i;

const userAgent =
  'Nishuville/1.0 (https://github.com/sashamgari25/nishuville)';

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).send('Method not allowed');
  }

  const path = request.query.path ?? '';

  if (
    typeof path !== 'string' ||
    path.length > 1400 ||
    !allowedPath.test(path)
  ) {
    return response.status(400).send('Invalid MusicBrainz path');
  }

  try {
    const upstream = await fetch(
      `https://musicbrainz.org/ws/2${path}`,
      {
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(12000)
      }
    );

    const body = await upstream.text();

    response.setHeader(
      'Content-Type',
      'application/json; charset=utf-8'
    );

    response.setHeader(
      'Cache-Control',
      upstream.ok ? 'public, max-age=300' : 'no-store'
    );

    return response.status(upstream.status).send(body);
  } catch (error) {
    console.error('MusicBrainz upstream failed:', error);

    response.setHeader('Cache-Control', 'no-store');

    return response.status(502).json({
      error: 'MusicBrainz temporarily unavailable'
    });
  }
}
