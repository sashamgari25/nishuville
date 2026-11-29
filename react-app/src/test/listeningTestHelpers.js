import { vi } from 'vitest';
import { getAlbumRating } from '../utils/ratings.js';

export function makeAlbums(count) {
  return Array.from({ length: count }, (_, i) => {
    const number = i + 1;
    const rating = (number % 10) + 1;
    return {
      id: `album-${number}`,
      title: `Album ${String(number).padStart(4, '0')}`,
      artist: `Artist ${String(count + 1 - number).padStart(4, '0')}`,
      cover: `/assets/album-${number}.jpg`,
      genres: [number % 2 === 0 ? 'Jazz' : 'Rock'],
      tracks: [{ title: 'Track 1', rating }],
      holisticRating: rating
    };
  });
}

// Fake the Firestore boundary, not the page under test. It returns only the
// requested server page, allowing the real hook, slider and cursor UI to run.
export function fakeListeningService(source) {
  function matching({ genre = 'all', minimumRating = 0, sortBy = 'highest' } = {}) {
    const filtered = source.filter((album) => {
      const rating = getAlbumRating(album);
      return (genre === 'all' || (album.genres ?? []).includes(genre)) &&
        (minimumRating === 0 || (rating !== null && rating >= minimumRating));
    });
    return filtered.sort((a, b) => {
      const x = getAlbumRating(a), y = getAlbumRating(b);
      if (sortBy === 'artist') return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (x === null) return y === null ? a.title.localeCompare(b.title) : 1;
      if (y === null) return -1;
      return (sortBy === 'lowest' ? x - y : y - x) || a.title.localeCompare(b.title);
    });
  }
  return {
    getListeningCount: vi.fn(async (filters) => matching(filters).length),
    getListeningPage: vi.fn(async ({ pageSize, cursor, ...filters }) => {
      const data = matching(filters);
      const start = cursor ? Number(cursor.offset) : 0;
      const end = Math.min(data.length, start + pageSize);
      return {
        items: data.slice(start, end),
        hasNextPage: end < data.length,
        nextCursor: end < data.length ? { id: data[end - 1].id, offset: end } : null
      };
    }),
    subscribeToGenreCatalog: (onData) => {
      queueMicrotask(() => onData([...new Set(source.flatMap((a) => a.genres ?? []))]));
      return () => {};
    }
  };
}
