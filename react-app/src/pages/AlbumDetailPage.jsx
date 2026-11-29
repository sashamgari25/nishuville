import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  subscribeToAlbum
} from '../services/publicContentQueries.js';

import {
  calculateTrackAverage,
  getAlbumRating
} from '../utils/ratings.js';

import './AlbumDetailPage.css';

function formatRating(value) {
  return typeof value === 'number' &&
    Number.isFinite(value)
    ? value.toFixed(2)
    : '—';
}


export default function AlbumDetailPage() {
  const { albumId } = useParams();
  return <AlbumDetailView key={albumId} albumId={albumId} />;
}

function AlbumDetailView({ albumId }) {

  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const unsubscribe = subscribeToAlbum(
      albumId,
      (result) => {
        if (!active) return;

        setAlbum(result);
        setLoading(false);
        setError('');
      },
      (err) => {
        if (!active) return;

        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [albumId]);

  if (loading) {
    return (
      <main className="page-container interior-page">
        <p role="status">Loading album...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page-container interior-page">
        <h1>Album unavailable</h1>
        <p role="alert">{error}</p>

        <Link to="/listening-room">
          ← Back to Listening Room
        </Link>
      </main>
    );
  }

  if (!album) {
    return (
      <main className="page-container interior-page">
        <p className="sub-eyebrow">
          404 / THE COLLECTION
        </p>

        <h1>Album not found.</h1>

        <Link
          className="album-back-link"
          to="/listening-room"
        >
          ← Back to Listening Room
        </Link>
      </main>
    );
  }

  const tracks = album.tracks ?? [];
  const trackAverage = calculateTrackAverage(tracks);
  const overallRating = getAlbumRating(album);

  return (
    <main className="page-container interior-page album-detail-page">
      <Link
        className="album-back-link sound-nav"
        to="/listening-room"
      >
        ← Back to Listening Room
      </Link>

      <div className="album-detail-hero">
        <div className="album-detail-art">
          <img
            src={album.cover}
            alt={`${album.title} album cover`}
          />
        </div>

        <div className="album-detail-intro">
          <p className="sub-eyebrow">
            THE COLLECTION / ALBUM
          </p>

          <h1>{album.title}</h1>

          <p className="album-detail-artist">
            {album.artist}
          </p>

          <div className="album-overall-rating">
            <span>MY RATING</span>

            <strong>
              {overallRating === null
                ? 'Not rated'
                : `★ ${formatRating(overallRating)}/10`}
            </strong>
          </div>

          {album.review && (
            <p className="album-detail-review">
              {album.review}
            </p>
          )}
        </div>
      </div>

      <section
        className="album-detail-section"
        aria-labelledby="tracklist-heading"
      >
        <div className="album-section-heading">
          <h2 id="tracklist-heading">
            Tracklist
          </h2>

          <span>
            {tracks.length}{' '}
            {tracks.length === 1 ? 'track' : 'tracks'}
          </span>
        </div>

        <ol className="album-tracklist">
          {tracks.map((track, index) => (
            <li
              className="album-track"
              key={`${index}-${track.title}`}
            >
              <span className="track-number">
                {String(index + 1).padStart(2, '0')}
              </span>

              <span className="track-title">
                {track.title}

                {Array.isArray(track.featuredArtists) &&
                    track.featuredArtists.length > 0 && (
                    <span className="track-features">
                        {' '}feat. {track.featuredArtists.join(', ')}
                    </span>
                )}
              </span>

              <span className="track-rating">
                {typeof track.rating === 'number'
                  ? `${track.rating.toFixed(1)}/10`
                  : '—'}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="album-detail-section"
        aria-labelledby="breakdown-heading"
      >
        <h2 id="breakdown-heading">
          Rating Breakdown
        </h2>

        <div className="album-rating-breakdown">
          <div>
            <span>Track average</span>
            <strong>
              {formatRating(trackAverage)}
            </strong>
            <small>60% weight</small>
          </div>

          <div>
            <span>Holistic rating</span>
            <strong>
              {formatRating(album.holisticRating)}
            </strong>
            <small>40% weight</small>
          </div>

          <div>
            <span>Overall rating</span>
            <strong>
              {formatRating(overallRating)}
            </strong>
            <small>Out of 10</small>
          </div>
        </div>
      </section>
    </main>
  );
}
