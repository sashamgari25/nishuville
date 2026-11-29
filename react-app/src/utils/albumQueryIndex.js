import { getAlbumRating } from './ratings.js';
import { normalizeSearchText } from './searchIndex.js';

// Search tokens combine genre + minimum rating in ONE array-contains filter.
// This preserves title/artist sorting when minimum-rating filtering is enabled.
// The Listening Room slider uses tenths, so keys cover 0.0–10.0.
export function buildBrowseKeys(album) {
  const score = getAlbumRating(album);
  const genres = [...new Set((album.genres ?? [])
    .map(normalizeSearchText).filter(Boolean))];
  const groups = ['all', ...genres.map((genre) => `genre:${genre}`)];
  const maxTenth = score == null ? 0 : Math.min(100, Math.floor((score + 1e-8) * 10));
  const keys = [];
  for (const group of groups) {
    keys.push(`${group}|0`); // Unrated albums still appear when no minimum is set.
    for (let tenth = 1; tenth <= maxTenth; tenth += 1) {
      keys.push(`${group}|${tenth}`);
    }
  }
  return keys;
}

export function buildAlbumQueryIndex(album) {
  const rating = getAlbumRating(album);
  return {
    ratingScore: rating == null ? -1 : rating,
    ratingSortHigh: rating == null ? 999 : -rating,
    ratingSortLow: rating == null ? 999 : rating,
    browseKeys: buildBrowseKeys(album)
  };
}

export function listeningFilterKey({ genre = 'all', minimumRating = 0 } = {}) {
  const group = genre === 'all' ? 'all' : `genre:${normalizeSearchText(genre)}`;
  const tenth = Math.max(0, Math.min(100, Math.round(minimumRating * 10)));
  return `${group}|${tenth}`;
}
