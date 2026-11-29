const MUSICBRAINZ_API = '/api/musicbrainz';
const COVER_ART_API = 'https://coverartarchive.org';

// MusicBrainz requests must be paced.
const REQUEST_INTERVAL = 1100;

let nextRequestAt = 0;
let requestQueue = Promise.resolve();

function musicBrainzRequest(path) {
  const task = requestQueue
    .catch(() => {})
    .then(async () => {
      const wait = Math.max(0, nextRequestAt - Date.now());

      if (wait > 0) {
        await new Promise((resolve) => setTimeout(resolve, wait));
      }

      nextRequestAt = Date.now() + REQUEST_INTERVAL;

      const response = await fetch(`${MUSICBRAINZ_API}?path=${encodeURIComponent(path)}`, {
        headers: {
          Accept: 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(
          `MusicBrainz request failed: ${response.status}`
        );
      }

      return response.json();
    });

  requestQueue = task.catch(() => {});
  return task;
}

// 1. Search for album release groups.
export async function searchAlbums(albumName, artistName) {
  const album = albumName.trim();
  const artist = artistName.trim();

  if (!album || !artist) {
    throw new Error('Enter an album and artist.');
  }

  const query = encodeURIComponent(
    `releasegroup:"${album}" AND artist:"${artist}"`
  );

  const data = await musicBrainzRequest(
    `/release-group/?query=${query}&fmt=json&limit=10`
  );

  return data['release-groups'] ?? [];
}

// 2. Get editions belonging to a release group.
export async function getReleases(releaseGroupId) {
  const data = await musicBrainzRequest(
    `/release?release-group=${encodeURIComponent(
      releaseGroupId
    )}&fmt=json&limit=100`
  );

  return data.releases ?? [];
}

// 3. Fetch the exact edition and its tracklist.
export async function getTracklist(releaseId) {
  const data = await musicBrainzRequest(
    `/release/${encodeURIComponent(
      releaseId
    )}?inc=recordings&fmt=json`
  );

  return (data.media ?? []).flatMap((medium) =>
    (medium.tracks ?? []).map((track) => ({
      title: track.title ?? track.recording?.title ?? '',
      rating: null,
      featuredArtists: [],
      musicbrainzRecordingId: track.recording?.id ?? null,
      disc: medium.position ?? 1,
      position: track.position ?? null
    }))
  );
}

// 4. Find official archived artwork for an edition.
export async function getCoverArt(releaseId) {
  const response = await fetch(
    `${COVER_ART_API}/release/${encodeURIComponent(releaseId)}`
  );

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error(
      `Cover Art Archive request failed: ${response.status}`
    );
  }

  const data = await response.json();

  const frontCover = (data.images ?? []).find(
    (image) => image.front === true
  );

  return frontCover?.thumbnails?.['500']
    ?? frontCover?.image
    ?? null;
}

// 5. Build a draft using the chosen edition.
export async function importAlbum(release, alternatives = []) {
  const tracks = await getTracklist(release.id);

  if (tracks.length === 0) {
    throw new Error(
      'No tracklist was found for this edition.'
    );
  }

  let cover = '';
  let coverArtReleaseId = null;

  const candidates = [
    release,
    ...alternatives.filter((item) => item.id !== release.id)
  ];

  for (const candidate of candidates.slice(0, 8)) {
    try {
        const artwork = await getCoverArt(candidate.id);

        if (artwork) {
        cover = artwork;
        coverArtReleaseId = candidate.id;
        break;
        }
    } catch (error) {
        console.warn(
        `Artwork unavailable for ${candidate.id}:`,
        error
        );
    }
  }

  const artist = (release['artist-credit'] ?? [])
    .map((credit) =>
      typeof credit === 'string'
        ? credit
        : `${credit.name ?? ''}${credit.joinphrase ?? ''}`
    )
    .join('')
    .trim();

  return {
    title: release.title,
    artist,
    cover,
    holisticRating: null,
    tracks,
    musicbrainzReleaseId: release.id,
    coverArtReleaseId
  };
}