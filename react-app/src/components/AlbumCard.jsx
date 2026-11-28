
import { Link } from 'react-router-dom';
import { getAlbumRating } from '../utils/ratings.js';
import './AlbumCard.css';

export default function AlbumCard({ album }) {
  const rating = getAlbumRating(album);

  return (
    <article className="album-card">
      <Link
        className="album-visual sound-nav"
        to={`/listening-room/${encodeURIComponent(album.id)}`}
        aria-label={`View ${album.title} by ${album.artist}`}
      >
        <img
          className="album-cover"
          src={album.cover}
          loading="lazy"
          alt=""
        />

        <div className="album-overlay" aria-hidden="true">
          <h3>{album.title}</h3>
          <p>
            {rating === null
              ? 'Not rated'
              : `★ ${rating.toFixed(2)}/10`}
          </p>
        </div>
      </Link>
    </article>
  );
}
