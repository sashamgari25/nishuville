import { useEffect, useState } from 'react';
import { getListeningCount, getListeningPage } from '../services/publicContentQueries.js';

// Remount this hook via the ListeningPageData key when filters/page size change.
// This prevents stale cursors and stale responses crossing between query variants.
export function useListeningPage({ sortBy, genre, minimumRating, pageSize }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [cursors, setCursors] = useState([null]);
  const [total, setTotal] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadedPage, setLoadedPage] = useState(null);
  const [error, setError] = useState('');
  const cursor = cursors[page - 1] ?? null;

  useEffect(() => {
    let active = true;
    getListeningCount({ sortBy, genre, minimumRating })
      .then((count) => { if (active) setTotal(count); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [sortBy, genre, minimumRating]);

  useEffect(() => {
    let active = true;
    getListeningPage({ sortBy, genre, minimumRating, pageSize, cursor })
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setHasNextPage(result.hasNextPage);
        if (result.hasNextPage && result.nextCursor) {
          setCursors((old) => {
            if (old[page]?.id === result.nextCursor.id) return old;
            const next = old.slice(0, page);
            next[page] = result.nextCursor;
            return next;
          });
        }
        setLoadedPage(page);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        setItems([]);
        setLoadedPage(page);
        setLoading(false);
      });
    return () => { active = false; };
  }, [sortBy, genre, minimumRating, pageSize, page, cursor]);

  const isLoading = loading || loadedPage !== page;
  return {
    items, page, total, loading: isLoading, error, hasNextPage,
    nextPage() { if (!isLoading && hasNextPage && cursors[page]) setPage((p) => p + 1); },
    previousPage() { if (!isLoading && page > 1) setPage((p) => p - 1); }
  };
}
