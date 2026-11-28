
import { Link } from 'react-router-dom';

import { getAlbumRating } from '../utils/ratings.js';

import './ListeningAlbumCard.css';

export default function ListeningAlbumCard({ album, priority = false }) {
  const rating = getAlbumRating(album);

  return (
    <Link
      className="listening-album-card sound-nav"
      to={`/listening-room/${encodeURIComponent(album.id)}`}
      aria-label={`View ${album.title} by ${album.artist}`}
    >
      <div className="listening-album-visual">
        <img
          src={album.cover}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
        />

        <div
          className="listening-album-overlay"
          aria-hidden="true"
        >
          <span className="listening-album-title">
            {album.title}
          </span>

          <span className="listening-album-rating">
            {rating === null
              ? 'Not rated'
              : `★ ${rating.toFixed(2)}/10`}
          </span>
        </div>
      </div>
    </Link>
  );
}
