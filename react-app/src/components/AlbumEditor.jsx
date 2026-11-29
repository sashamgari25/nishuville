
import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';

import { db } from '../services/firebase.js';
import { buildAlbumSearchIndex } from '../utils/searchIndex.js';
import { updateGenreCatalog } from '../services/contentMaintenance.js';

import {
  buildAlbumQueryIndex
} from '../utils/albumQueryIndex.js';

function ratingToInput(value) {
  return value === null || value === undefined
    ? ''
    : String(value);
}

function parseRating(value, label) {
  if (value.trim() === '') return null;

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < 0 ||
    number > 10
  ) {
    throw new Error(`${label} must be between 0 and 10.`);
  }

  return number;
}

const fieldStyle = {
  width: '100%',
  minWidth: 0,
  padding: '0.75rem',
  color: '#eef4f1',
  background: '#10141c',
  border: '1px solid #42554e',
  borderRadius: 8,
  boxSizing: 'border-box'
};

const buttonStyle = {
  padding: '0.75rem 1rem',
  background: '#82b5a4',
  color: '#10141c',
  border: 0,
  borderRadius: 8,
  cursor: 'pointer',
  fontWeight: 600
};

export default function AlbumEditor({ album, onClose }) {
  const [title, setTitle] = useState(album.title ?? '');
  const [artist, setArtist] = useState(album.artist ?? '');
  const [cover, setCover] = useState(album.cover ?? '');
  const [genres, setGenres] = useState((album.genres ?? []).join(', '));
  const [review, setReview] = useState(album.review ?? '');

  const [holisticRating, setHolisticRating] = useState(
    ratingToInput(album.holisticRating)
  );

  const [tracks, setTracks] = useState(
    () => (album.tracks ?? []).map((track) => ({
      ...track,
      rating: ratingToInput(track.rating)
    }))
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function updateTrack(index, field, value) {
    setTracks((current) =>
      current.map((track, i) =>
        i === index
          ? { ...track, [field]: value }
          : track
      )
    );

    setSuccess('');
  }

  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      if (!title.trim() || !artist.trim()) {
        throw new Error('Album title and artist are required.');
      }

      const parsedHolisticRating = parseRating(
        holisticRating,
        'Holistic rating'
      );

      const parsedTracks = tracks.map((track, index) => {
        if (!track.title?.trim()) {
          throw new Error(
            `Track ${index + 1} needs a title.`
          );
        }

        return {
          ...track,
          title: track.title.trim(),
          rating: parseRating(
            track.rating,
            `Track ${index + 1} rating`
          )
        };
      });

    const updates = {
    title: title.trim(),
    artist: artist.trim(),
    cover: cover.trim(),
    genres: [...new Set(genres.split(',').map((g) => g.trim()).filter(Boolean))],
    review: review.trim(),
    holisticRating: parsedHolisticRating,
    tracks: parsedTracks
    };

    await updateDoc(doc(db, 'albums', album.id), {
    ...updates,
    ...buildAlbumSearchIndex(updates),
    ...buildAlbumQueryIndex(updates)
    });

      try { await updateGenreCatalog(updates.genres); }
      catch (catalogError) { console.warn('Genre catalog sync failed:', catalogError); }
      setSuccess('Album saved successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      style={{
        background: '#1c2630',
        border: '1px solid #35433f',
        borderRadius: 12,
        padding: 'clamp(1rem, 3vw, 2rem)',
        display: 'grid',
        gap: '1.5rem'
      }}
    >
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        flexWrap: 'wrap'
      }}>
        <div>
          <p style={{ color: '#82b5a4' }}>
            EDIT ALBUM
          </p>
          <h2>{album.title}</h2>
          <p style={{ color: '#a8b9b3' }}>
            {album.artist}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          style={{
            ...buttonStyle,
            background: '#35433f',
            color: '#eef4f1'
          }}
        >
          Back to albums
        </button>
      </header>

      <form onSubmit={handleSave} style={{
        display: 'grid',
        gap: '1.5rem'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem'
        }}>
          <label style={{ display: 'grid', gap: 8 }}>
            Album title
            <input
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setSuccess('');
              }}
              style={fieldStyle}
              required
            />
          </label>

          <label style={{ display: 'grid', gap: 8 }}>
            Artist
            <input
              type="text"
              value={artist}
              onChange={(event) => {
                setArtist(event.target.value);
                setSuccess('');
              }}
              style={fieldStyle}
              required
            />
          </label>
        </div>

        <label className="studio-field">
          Cover artwork URL or /assets/ path
          <input style={fieldStyle} value={cover} onChange={(event) => setCover(event.target.value)} placeholder="https://..." />
        </label>
        {cover && <img src={cover} alt="Album artwork preview" className="studio-cover-preview" />}
        <label className="studio-field">
          Genres (comma-separated)
          <input style={fieldStyle} value={genres} onChange={(event) => setGenres(event.target.value)} placeholder="Soul, Indie" />
        </label>
        <label className="studio-field">
          Review
          <textarea style={{ ...fieldStyle, minHeight: 110, resize: 'vertical' }} value={review} onChange={(event) => setReview(event.target.value)} />
        </label>
        <label style={{
          display: 'grid',
          gap: 8,
          maxWidth: 240
        }}>
          Holistic rating (0–10)
          <input
            type="number"
            min="0"
            max="10"
            step="any"
            value={holisticRating}
            onChange={(event) => {
              setHolisticRating(event.target.value);
              setSuccess('');
            }}
            placeholder="Unrated"
            style={fieldStyle}
          />
        </label>

        <section style={{ display: 'grid', gap: '1rem' }}>
          <h3>Track ratings</h3>

          {tracks.map((track, index) => (
            <div
              key={index}
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'minmax(0, 1fr) minmax(100px, 135px)',
                alignItems: 'end',
                gap: '0.75rem',
                padding: '0.75rem',
                background: '#141d25',
                borderRadius: 8
              }}
            >
              <label style={{
                display: 'grid',
                gap: 8,
                minWidth: 0
              }}>
                Track {index + 1}
                <input
                  type="text"
                  value={track.title ?? ''}
                  onChange={(event) =>
                    updateTrack(
                      index,
                      'title',
                      event.target.value
                    )
                  }
                  style={fieldStyle}
                  required
                />
              </label>

              <label style={{
                display: 'grid',
                gap: 8,
                minWidth: 0
              }}>
                Rating
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="any"
                  value={track.rating}
                  placeholder="Unrated"
                  onChange={(event) =>
                    updateTrack(
                      index,
                      'rating',
                      event.target.value
                    )
                  }
                  style={fieldStyle}
                />
              </label>
            </div>
          ))}
        </section>

        {error && (
          <p role="alert" style={{ color: '#ff9e9e' }}>
            {error}
          </p>
        )}

        {success && (
          <p role="status" style={{ color: '#82b5a4' }}>
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          style={{
            ...buttonStyle,
            opacity: saving ? 0.6 : 1
          }}
        >
          {saving ? 'Saving...' : 'Save album changes'}
        </button>
      </form>
    </section>
  );
}
