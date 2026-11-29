import test from 'node:test';
import assert from 'node:assert/strict';
import { handler } from '../netlify/functions/musicbrainz.mjs';

test('MusicBrainz proxy rejects unsafe paths and write methods', async () => {
  assert.equal((await handler({httpMethod:'POST'})).statusCode,405);
  assert.equal((await handler({httpMethod:'GET',queryStringParameters:{path:'https://evil.example'}})).statusCode,400);
  assert.equal((await handler({httpMethod:'GET',queryStringParameters:{path:'/artist/'}})).statusCode,400);
});

test('MusicBrainz proxy identifies its client and supports release search', async () => {
  const originalFetch = globalThis.fetch;
  try {
    let requested;
    globalThis.fetch = async (url,options) => {
      requested={url,options};
      return {ok:true,status:200,text:async()=>'{"releases":[]}'};
    };
    const result = await handler({httpMethod:'GET',queryStringParameters:{path:'/release?release-group=sample&fmt=json'}});
    assert.equal(result.statusCode,200);
    assert.ok(requested.url.startsWith('https://musicbrainz.org/ws/2/release?'));
    assert.ok(requested.options.headers['User-Agent'].includes('Nishuville'));
  } finally { globalThis.fetch=originalFetch; }
});
