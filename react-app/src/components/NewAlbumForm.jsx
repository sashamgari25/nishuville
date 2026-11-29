
import { useState } from 'react';
import { doc, runTransaction } from 'firebase/firestore';
import { db } from '../services/firebase.js';
import MusicBrainzLookup from './MusicBrainzLookup.jsx';
import { updateGenreCatalog } from '../services/contentMaintenance.js';
import { buildAlbumSearchIndex } from '../utils/searchIndex.js';
import {
  buildAlbumQueryIndex
} from '../utils/albumQueryIndex.js';

const inputStyle = {
  width: '100%',
  padding: '0.75rem',
  background: '#10141c',
  color: '#eef4f1',
  border: '1px solid #42554e',
  borderRadius: 8,
  boxSizing: 'border-box'
};

const buttonStyle = {
  padding: '0.75rem 1rem',
  border: 0,
  borderRadius: 8,
  background: '#82b5a4',
  color: '#10141c',
  cursor: 'pointer'
};

function makeId(title, artist) {
  return `${artist}-${title}`
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function NewAlbumForm({ onClose }) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [cover, setCover] = useState('');
  const [genres, setGenres] = useState('');
  const [review, setReview] = useState('');
  const [holisticRating, setHolisticRating] = useState('');
  const [tracks, setTracks] = useState([
    { title: '', rating: '' }
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [musicbrainzMetadata, setMusicbrainzMetadata] = useState({});

  function updateTrack(index, field, value) {
    setTracks((current) => current.map((track, i) =>
      i === index ? { ...track, [field]: value } : track
    ));
  }

  function parseRating(value, label) {
    if (value.trim() === '') return null;

    const result = Number(value);

    if (!Number.isFinite(result) || result < 0 || result > 10) {
      throw new Error(`${label} must be between 0 and 10.`);
    }

    return result;
  }

  function handleMusicBrainzImport(draft) {
    setTitle(draft.title ?? '');
    setArtist(draft.artist ?? '');
    setCover(draft.cover ?? '');

    setHolisticRating(
        draft.holisticRating == null
        ? ''
        : String(draft.holisticRating)
    );

    setTracks(
        (draft.tracks ?? []).map((track) => ({
        ...track,
        rating: track.rating == null
            ? ''
            : String(track.rating)
        }))
    );

    setMusicbrainzMetadata({
        musicbrainzReleaseId: draft.musicbrainzReleaseId,
        musicbrainzReleaseGroupId: draft.musicbrainzReleaseGroupId,
        coverArtReleaseId: draft.coverArtReleaseId
    });

    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const cleanTitle = title.trim();
      const cleanArtist = artist.trim();
      const cleanCover = cover.trim();

      if (!cleanTitle || !cleanArtist) {
        throw new Error('Album title and artist are required.');
      }

      if (
        cleanCover &&
        !/^https?:\/\//i.test(cleanCover)
      ) {
        throw new Error(
          'For now, use a full HTTPS artwork URL.'
        );
      }

      const id = makeId(cleanTitle, cleanArtist);
      if (!id) throw new Error('Invalid album ID.');

      const parsedTracks = tracks.map((track, index) => {
        const trackTitle = track.title.trim();

        if (!trackTitle) {
          throw new Error(`Track ${index + 1} needs a title.`);
        }

        return {
          ...track,
          title: trackTitle,
          rating: parseRating(
            track.rating,
            `Track ${index + 1} rating`
          ),
          featuredArtists: track.featuredArtists ?? []
        };
      });

      const album = {
        id,
        title: cleanTitle,
        artist: cleanArtist,
        cover: cleanCover,
        genres: [...new Set(genres.split(',').map((g) => g.trim()).filter(Boolean))],
        review: review.trim(),
        holisticRating: parseRating(
            holisticRating,
            'Holistic rating'
        ),
        tracks: parsedTracks,
        ...musicbrainzMetadata
      };

      Object.assign(
        album,
        buildAlbumSearchIndex(album),
        buildAlbumQueryIndex(album)
      );

      const reference = doc(db, 'albums', id);

      await runTransaction(db, async (transaction) => {
        const existing = await transaction.get(reference);

        if (existing.exists()) {
          throw new Error(
            'An album with this ID already exists.'
          );
        }

        transaction.set(reference, album);
      });

      try {
        await updateGenreCatalog(album.genres);
      } catch (metadataError) {
        console.warn('Genre catalog sync failed:', metadataError);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={{
      background: '#1c2630',
      borderRadius: 12,
      padding: '1.5rem',
      display: 'grid',
      gap: '1.5rem'
    }}>
      <header className="studio-form-header">
        <div><p className="studio-eyebrow">MUSIC LIBRARY</p><h2>Add album</h2>
          <p>Import from MusicBrainz or build the tracklist yourself.</p></div>
        <button type="button" className="studio-button studio-button-ghost" onClick={onClose}>← Back</button>
      </header>

      <MusicBrainzLookup onImport={handleMusicBrainzImport} />

      <form onSubmit={handleSubmit} style={{
        display: 'grid',
        gap: '1rem'
      }}>
        <label>
          Album title
          <input
            style={inputStyle}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </label>

        <label>
          Artist
          <input
            style={inputStyle}
            value={artist}
            onChange={(event) => setArtist(event.target.value)}
            required
          />
        </label>

        <div style={{ display: 'grid', gap: '0.75rem' }}>
        <label style={{ display: 'grid', gap: '0.5rem' }}>
            Artwork URL (HTTPS)
            <input
            style={inputStyle}
            type="url"
            value={cover}
            onChange={(event) => setCover(event.target.value)}
            placeholder="https://..."
            />
        </label>

        {cover.trim() && (
            <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem',
            flexWrap: 'wrap',
            padding: '1rem',
            background: '#141d25',
            border: '1px solid #35433f',
            borderRadius: 10
            }}>
            <img
                key={cover}
                src={cover}
                alt={`Artwork preview for ${title || 'new album'}`}
                style={{
                width: 160,
                height: 160,
                objectFit: 'cover',
                borderRadius: 8,
                background: '#26332f'
                }}
            />

            <div>
                <strong>Artwork preview</strong>
                <p style={{
                color: '#a8b9b3',
                fontSize: '0.9rem',
                marginTop: '0.5rem'
                }}>
                This is the cover that will appear on
                Nishuville when you publish.
                </p>
            </div>
            </div>
        )}
        </div>


        <label>
          Holistic rating
          <input
            style={inputStyle}
            type="number"
            min="0"
            max="10"
            step="any"
            placeholder="Unrated"
            value={holisticRating}
            onChange={(event) =>
              setHolisticRating(event.target.value)
            }
          />
        </label>

        <label className="studio-field">
          Genres (comma-separated)
          <input style={inputStyle} value={genres} onChange={(event) => setGenres(event.target.value)} placeholder="Soul, R&B, Indie" />
        </label>
        <label className="studio-field">
          Album review (optional)
          <textarea style={{ ...inputStyle, minHeight: 110, resize: 'vertical' }} value={review} onChange={(event) => setReview(event.target.value)} placeholder="What makes this album special?" />
        </label>

        <h3>Tracklist</h3>

        {tracks.map((track, index) => (
          <div key={index} style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 110px auto',
            gap: '0.5rem',
            alignItems: 'end'
          }}>
            <label style={{ minWidth: 0 }}>
              Track {index + 1}
              <input
                style={inputStyle}
                value={track.title}
                onChange={(event) =>
                  updateTrack(index, 'title', event.target.value)
                }
                required
              />
            </label>

            <label style={{ minWidth: 0 }}>
              Rating
              <input
                style={inputStyle}
                type="number"
                min="0"
                max="10"
                step="any"
                value={track.rating}
                placeholder="Unrated"
                onChange={(event) =>
                  updateTrack(index, 'rating', event.target.value)
                }
              />
            </label>

            <button
              type="button"
              className="studio-button studio-button-ghost"
              disabled={tracks.length === 1}
              onClick={() =>
                setTracks((current) =>
                  current.filter((_, i) => i !== index)
                )
              }
            >
              Remove
            </button>
          </div>
        ))}

        <button
          type="button"
          className="studio-button studio-button-secondary"
          onClick={() =>
            setTracks((current) => [
              ...current,
              { title: '', rating: '' }
            ])
          }
        >
          + Add track
        </button>

        {error && (
          <p role="alert" style={{ color: '#ff9e9e' }}>
            {error}
          </p>
        )}

        <div style={{
          display: 'flex',
          gap: '0.75rem',
          flexWrap: 'wrap'
        }}>
          <button
            type="submit"
            disabled={saving}
            style={buttonStyle}
          >
            {saving ? 'Publishing...' : 'Publish album'}
          </button>

          <button
            type="button"
            className="studio-button studio-button-ghost"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
