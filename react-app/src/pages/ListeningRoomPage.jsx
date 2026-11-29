
import { useEffect, useRef, useState } from 'react';

import ListeningAlbumCard from '../components/ListeningAlbumCard.jsx';
import useAlbumGridColumns from '../hooks/useAlbumGridColumns.js';

import { useListeningPage } from '../hooks/useListeningPage.js';
import { useGenres } from '../hooks/useGenres.js';

import './ListeningRoomPage.css';

import NowPlayingVinyl from '../components/NowPlayingVinyl.jsx';

const ROWS_PER_PAGE = 8;

export default function ListeningRoomPage() {
  const [minimumRating, setMinimumRating] = useState(0);
  const [debouncedMinimumRating, setDebouncedMinimumRating] =
    useState(minimumRating);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedMinimumRating(minimumRating);
    }, 300);

    return () => clearTimeout(timeout);
  }, [minimumRating]);
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [sortBy, setSortBy] = useState('highest');
  const columns = useAlbumGridColumns();
  const albumsPerPage = columns * ROWS_PER_PAGE;
  const allGenres = useGenres();

  return (
    <ListeningRoomView
      key={`${sortBy}|${selectedGenre}|${debouncedMinimumRating}|${albumsPerPage}`}
      minimumRating={minimumRating}
      debouncedMinimumRating={debouncedMinimumRating}
      selectedGenre={selectedGenre}
      sortBy={sortBy}
      albumsPerPage={albumsPerPage}
      setMinimumRating={setMinimumRating}
      setSelectedGenre={setSelectedGenre}
      setSortBy={setSortBy}
      allGenres={allGenres}
    />
  );
}

function ListeningRoomView({
  minimumRating, debouncedMinimumRating, selectedGenre, sortBy,
  albumsPerPage, setMinimumRating, setSelectedGenre, setSortBy, allGenres
}) {
  const filterPanelRef = useRef(null);
  const {
    items: visibleAlbums, page: safePage, total, loading,
    error, hasNextPage, nextPage, previousPage
  } = useListeningPage({
    sortBy, genre: selectedGenre,
    minimumRating: debouncedMinimumRating,
    pageSize: albumsPerPage
  });
  const totalPages = Math.max(1, Math.ceil(total / albumsPerPage));

  // Close the filter panel when clicking outside,
  // or when the Escape key is pressed.
  useEffect(() => {
    function handlePointerDown(event) {
      const panel = filterPanelRef.current;

      if (panel && !panel.contains(event.target)) {
        panel.open = false;
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        const panel = filterPanelRef.current;

        if (panel?.open) {
          panel.open = false;
          panel.querySelector('summary')?.focus();
        }
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener(
        'pointerdown',
        handlePointerDown
      );

      document.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, []);

  function updateMinimumRating(value) { setMinimumRating(value); }
  function updateGenre(value) { setSelectedGenre(value); }
  function updateSort(value) { setSortBy(value); }
  function clearFilters() {
    setMinimumRating(0);
    setSelectedGenre('all');
  }

  function scrollToCollection() {
    document
      .getElementById('listening-collection')
      ?.scrollIntoView({
        behavior: 'auto',
        block: 'start'
      });
  }

  function goToPreviousPage() {
    previousPage();
    scrollToCollection();
  }

  function goToNextPage() {
    nextPage();
    scrollToCollection();
  }


  return (
    <main className="page-container interior-page">
      
      <div className="listening-hero">
        <div className="interior-heading">
          <p className="sub-eyebrow">
            02 / THE COLLECTION
          </p>

          <h1>
            Listening Room
            <span
              className="heading-dot"
              aria-hidden="true"
            />
          </h1>

          <p>
            A personal archive of albums, favourites
            and everything in between.
          </p>
        </div>

        <NowPlayingVinyl />
      </div>


      <section
        id="listening-collection"
        className="listening-collection"
        aria-label="Album collection"
      >
        <div className="listening-toolbar">
          <p className="listening-count" role="status">
            {total}{' '}
            {total === 1 ? 'album' : 'albums'}
          </p>

          <div className="listening-controls">
            <details
              className="listening-filter-panel"
              ref={filterPanelRef}
            >
              <summary>
                Filters
                {(minimumRating > 0 ||
                  selectedGenre !== 'all') && (
                  <span className="listening-active-indicator">
                    •
                  </span>
                )}
              </summary>

              <div className="listening-filter-content">
                <div className="listening-rating-heading">
                  <label htmlFor="minimum-album-rating">
                    Minimum rating
                  </label>

                  <output htmlFor="minimum-album-rating">
                    {minimumRating === 0
                      ? 'Any'
                      : `${minimumRating.toFixed(1)}+`}
                  </output>
                </div>

                <input
                  id="minimum-album-rating"
                  className="listening-rating-slider"
                  type="range"
                  min="0"
                  max="10"
                  step="0.1"
                  value={minimumRating}
                  onChange={(event) =>
                    updateMinimumRating(
                      Number(event.target.value)
                    )
                  }
                />

                <div
                  className="listening-slider-labels"
                  aria-hidden="true"
                >
                  <span>0.0</span>
                  <span>10.0</span>
                </div>

                <label htmlFor="album-genre">
                  Genre
                </label>

                <select
                  id="album-genre"
                  value={selectedGenre}
                  onChange={(event) =>
                    updateGenre(event.target.value)
                  }
                  disabled={allGenres.length === 0}
                >
                  <option value="all">
                    All genres
                  </option>

                  {allGenres.map((genre) => (
                    <option
                      key={genre}
                      value={genre}
                    >
                      {genre}
                    </option>
                  ))}
                </select>

                {allGenres.length === 0 && (
                  <p className="listening-filter-note">
                    Genre filtering will be available
                    when album genres are added.
                  </p>
                )}

                <button
                  type="button"
                  className="listening-clear-filters"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            </details>

            <div className="listening-sort">
              <label htmlFor="album-sort">
                Sort
              </label>

              <select
                id="album-sort"
                value={sortBy}
                onChange={(event) =>
                  updateSort(event.target.value)
                }
              >
                <option value="highest">
                  Highest rated
                </option>

                <option value="lowest">
                  Lowest rated
                </option>

                <option value="artist">
                  Artist A–Z
                </option>

                <option value="title">
                  Album A–Z
                </option>
              </select>
            </div>
          </div>
        </div>

        {loading && (
          <p role="status">Loading albums...</p>
        )}

        {error && (
          <p role="alert">
            Unable to load albums: {error}
          </p>
        )}

        {!loading && !error && visibleAlbums.length > 0 ? (
          <div className="listening-album-grid">
            {visibleAlbums.map((album, index) => (
                <ListeningAlbumCard
                    key={album.id}
                    album={album}
                    priority={index === 0}
                />
            ))}
          </div>
        ) : !loading && !error ? (
          <div className="listening-empty">
            <p>
              No albums match your filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>
        ) : null}
        {totalPages > 1 && (
          <nav
            className="listening-pagination"
            aria-label="Album pages"
          >
            <button
              type="button"
              disabled={loading || safePage === 1}
              onClick={goToPreviousPage}
              aria-label="Previous page"
            >
              ←
            </button>

            <span aria-live="polite">
              Page {safePage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={loading || !hasNextPage}
              onClick={goToNextPage}
              aria-label="Next page"
            >
              →
            </button>
          </nav>
        )}

      </section>
    </main>
  );
}
