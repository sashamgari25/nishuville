
import { useEffect, useState } from 'react';

import {
  getAdminContentPage
} from '../services/adminContentQueries.js';

export function useAdminContentPage(
  collectionName,
  enabled = true
) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cursors, setCursors] = useState([null]);
  const [items, setItems] = useState([]);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
    }, 350);

    return () => clearTimeout(timeout);
  }, [search]);

  // Only track the current page's cursor.
  const cursor = cursors[page - 1] ?? null;
  const waitingForSearch = search !== debouncedSearch;

  useEffect(() => {
    if (!enabled || waitingForSearch) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const result = await getAdminContentPage({
          collectionName,
          search: debouncedSearch,
          cursor
        });

        if (cancelled) return;

        setItems(result.items);
        setHasNextPage(result.hasNextPage);

        if (result.hasNextPage && result.nextCursor) {
          setCursors((old) => {
            if (old[page]?.id === result.nextCursor.id) {
              return old;
            }

            const next = old.slice(0, page);
            next[page] = result.nextCursor;

            return next;
          });
        }
      } catch (err) {
        if (cancelled) return;

        setError(
          err.message || 'Failed to load content.'
        );
        setItems([]);
        setHasNextPage(false);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [
    collectionName,
    enabled,
    debouncedSearch,
    cursor,
    page,
    refreshKey,
    waitingForSearch
  ]);

  function updateSearch(value) {
    setSearch(value);
    setPage(1);
    setCursors([null]);
    setHasNextPage(false);
  }

  function nextPage() {
    if (
      !loading &&
      !waitingForSearch &&
      hasNextPage &&
      cursors[page]
    ) {
      setPage((current) => current + 1);
    }
  }

  function previousPage() {
    if (
      !loading &&
      !waitingForSearch &&
      page > 1
    ) {
      setPage((current) => current - 1);
    }
  }

  function refresh() {
    setPage(1);
    setCursors([null]);
    setRefreshKey((current) => current + 1);
  }

  return {
    items,
    search,
    updateSearch,
    page,
    loading: enabled && (loading || waitingForSearch),
    error,
    hasNextPage,
    nextPage,
    previousPage,
    refresh
  };
}
