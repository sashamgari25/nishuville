
import { useEffect, useRef, useState } from 'react';

import ListeningAlbumCard from '../components/ListeningAlbumCard.jsx';
import useAlbumGridColumns from '../hooks/useAlbumGridColumns.js';

import { useContent } from '../context/ContentContext.js';
import { getAlbumRating } from '../utils/ratings.js';

import './ListeningRoomPage.css';

import NowPlayingVinyl from '../components/NowPlayingVinyl.jsx';

const ROWS_PER_PAGE = 8;

export default function ListeningRoomPage() {
  const { albums } = useContent();
  const [minimumRating, setMinimumRating] = useState(0);
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [sortBy, setSortBy] = useState('highest');
  const [currentPage, setCurrentPage] = useState(1);

  const filterPanelRef = useRef(null);

  const columns = useAlbumGridColumns();
  const albumsPerPage = columns * ROWS_PER_PAGE;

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

  // Generate the genre list from saved album data.
  const allGenres = [
    ...new Set(
      albums.flatMap((album) => album.genres ?? [])
    )
  ].sort((a, b) => a.localeCompare(b));

  // Filter albums by minimum rating and genre.
  const filteredAlbums = albums.filter((album) => {
    const rating = getAlbumRating(album);

    const matchesRating =
      minimumRating === 0 ||
      (rating !== null && rating >= minimumRating);

    const matchesGenre =
      selectedGenre === 'all' ||
      (album.genres ?? []).includes(selectedGenre);

    return matchesRating && matchesGenre;
  });

  // Sort albums after filtering.
  const sortedAlbums = [...filteredAlbums].sort((a, b) => {
    const ratingA = getAlbumRating(a);
    const ratingB = getAlbumRating(b);

    if (sortBy === 'artist') {
      return (
        a.artist.localeCompare(b.artist) ||
        a.title.localeCompare(b.title)
      );
    }

    if (sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }

    // Unrated albums always appear last.
    if (ratingA === null && ratingB === null) {
      return a.title.localeCompare(b.title);
    }

    if (ratingA === null) return 1;
    if (ratingB === null) return -1;

    if (sortBy === 'lowest') {
      return (
        ratingA - ratingB ||
        a.title.localeCompare(b.title)
      );
    }

    return (
      ratingB - ratingA ||
      a.title.localeCompare(b.title)
    );
  });

  // Responsive pagination: 8 rows per page.
  const totalPages = Math.max(
    1,
    Math.ceil(sortedAlbums.length / albumsPerPage)
  );

  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * albumsPerPage;

  const visibleAlbums = sortedAlbums.slice(
    startIndex,
    startIndex + albumsPerPage
  );

  // Reset pagination whenever the collection changes.
  function updateMinimumRating(value) {
    setMinimumRating(value);
    setCurrentPage(1);
  }

  function updateGenre(value) {
    setSelectedGenre(value);
    setCurrentPage(1);
  }

  function updateSort(value) {
    setSortBy(value);
    setCurrentPage(1);
  }

  function clearFilters() {
    setMinimumRating(0);
    setSelectedGenre('all');
    setCurrentPage(1);
  }

  function changePage(page) {
    const nextPage = Math.max(
      1,
      Math.min(totalPages, page)
    );

    setCurrentPage(nextPage);

    document
      .getElementById('listening-collection')
      ?.scrollIntoView({
        behavior: 'auto',
        block: 'start'
      });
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
            {sortedAlbums.length}{' '}
            {sortedAlbums.length === 1
              ? 'album'
              : 'albums'}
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

        {visibleAlbums.length > 0 ? (
          <div className="listening-album-grid">
            {visibleAlbums.map((album, index) => (
                <ListeningAlbumCard
                    key={album.id}
                    album={album}
                    priority={index === 0}
                />
            ))}
          </div>
        ) : (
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
        )}

        {totalPages > 1 && (
          <nav
            className="listening-pagination"
            aria-label="Album pages"
          >
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => changePage(safePage - 1)}
              aria-label="Previous page"
            >
              ←
            </button>

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                key={page}
                type="button"
                className={
                  page === safePage ? 'active' : ''
                }
                aria-current={
                  page === safePage ? 'page' : undefined
                }
                onClick={() => changePage(page)}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => changePage(safePage + 1)}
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
