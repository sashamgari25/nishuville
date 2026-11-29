import { useEffect, useState } from 'react';
import { subscribeToGenreCatalog } from '../services/publicContentQueries.js';

export function useGenres() {
  const [genres, setGenres] = useState([]);
  useEffect(() => subscribeToGenreCatalog(
    (items) => setGenres([...new Set(items)].sort((a, b) => a.localeCompare(b))),
    (err) => console.warn('Genre catalog unavailable:', err.message)
  ), []);
  return genres;
}
