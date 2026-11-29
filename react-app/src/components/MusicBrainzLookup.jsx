
import { useState } from 'react';

import {
  searchAlbums,
  getReleases,
  importAlbum
} from '../services/musicbrainz.js';

const inputStyle = {
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  padding: '0.75rem',
  background: '#10141c',
  color: '#eef4f1',
  border: '1px solid #42554e',
  borderRadius: 8
};

const buttonStyle = {
  padding: '0.75rem 1rem',
  background: '#82b5a4',
  color: '#10141c',
  border: 0,
  borderRadius: 8,
  fontWeight: 600,
  cursor: 'pointer'
};

export default function MusicBrainzLookup({ onImport }) {
  const [albumName, setAlbumName] = useState('');
  const [artistName, setArtistName] = useState('');
  const [results, setResults] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [releases, setReleases] = useState([]);
  const [releaseId, setReleaseId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSearch(event) {
    event.preventDefault();

    setBusy(true);
    setError('');
    setMessage('');
    setResults([]);
    setSelectedGroup(null);
    setReleases([]);
    setReleaseId('');

    try {
      const albums = await searchAlbums(albumName, artistName);

      setResults(albums);

      if (albums.length === 0) {
        setMessage('No matches found. Try another search.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectGroup(group) {
    setBusy(true);
    setError('');
    setMessage('');
    setSelectedGroup(group);
    setReleases([]);
    setReleaseId('');

    try {
      const editions = await getReleases(group.id);

      const sorted = [...editions].sort((a, b) => {
        if (a.status === 'Official' && b.status !== 'Official') {
          return -1;
        }

        if (b.status === 'Official' && a.status !== 'Official') {
          return 1;
        }

        return (a.date ?? '').localeCompare(b.date ?? '');
      });

      setReleases(sorted);
      setReleaseId(sorted[0]?.id ?? '');

      if (!sorted.length) {
        setMessage('No editions found for this album.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleImport() {
    const selected = releases.find(
      (release) => release.id === releaseId
    );

    if (!selected) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const draft = await importAlbum(selected, releases);

      // Some release listings omit artist credit.
      const groupArtist = (selectedGroup?.['artist-credit'] ?? [])
        .map((credit) =>
          typeof credit === 'string'
            ? credit
            : `${credit.name ?? ''}${credit.joinphrase ?? ''}`
        )
        .join('')
        .trim();

      onImport({
        ...draft,
        artist: draft.artist || groupArtist || artistName.trim(),
        musicbrainzReleaseGroupId: selectedGroup?.id ?? null
      });

      setMessage('Imported! Review the form below before publishing.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{
      padding: '1.25rem',
      background: '#22312e',
      border: '1px solid #42554e',
      borderRadius: 12,
      display: 'grid',
      gap: '1rem'
    }}>
      <div>
        <h3>Find album on MusicBrainz</h3>
        <p style={{ color: '#b2c8be' }}>
          Import album details and tracks, or enter everything
          manually below.
        </p>
      </div>

      <form onSubmit={handleSearch} style={{
        display: 'grid',
        gap: '0.75rem'
      }}>
        <label style={{ display: 'grid', gap: 6 }}>
          Album name
          <input
            value={albumName}
            onChange={(e) => setAlbumName(e.target.value)}
            style={inputStyle}
            placeholder="e.g. Blonde"
            required
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          Artist
          <input
            value={artistName}
            onChange={(e) => setArtistName(e.target.value)}
            style={inputStyle}
            placeholder="e.g. Frank Ocean"
            required
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          style={buttonStyle}
        >
          {busy ? 'Working...' : 'Search MusicBrainz'}
        </button>
      </form>

      {results.length > 0 && (
        <section style={{ display: 'grid', gap: 8 }}>
          <h4>Matching albums</h4>

          {results.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => handleSelectGroup(group)}
              disabled={busy}
              style={{
                ...inputStyle,
                textAlign: 'left',
                cursor: 'pointer',
                borderColor:
                  selectedGroup?.id === group.id
                    ? '#82b5a4'
                    : '#42554e'
              }}
            >
              <strong>{group.title}</strong>
              <div style={{ color: '#b2c8be' }}>
                {group['first-release-date'] || 'Unknown year'}
                {' · '}
                {group['primary-type'] || 'Release'}
                {group.disambiguation
                  ? ` · ${group.disambiguation}`
                  : ''}
              </div>
            </button>
          ))}
        </section>
      )}

      {releases.length > 0 && (
        <section style={{ display: 'grid', gap: 8 }}>
          <h4>Choose an edition</h4>

          <select
            value={releaseId}
            disabled={busy}
            onChange={(e) => setReleaseId(e.target.value)}
            style={inputStyle}
          >
            {releases.map((release) => (
              <option key={release.id} value={release.id}>
                {release.title}
                {' · '}
                {release.date || 'Unknown date'}
                {' · '}
                {release.country || 'Unknown region'}
                {' · '}
                {release.status || 'Unknown status'}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={busy || !releaseId}
            onClick={handleImport}
            style={buttonStyle}
          >
            {busy ? 'Importing...' : 'Import selected edition'}
          </button>
        </section>
      )}

      {message && (
        <p role="status" style={{ color: '#c6f4de' }}>
          {message}
        </p>
      )}

      {error && (
        <p role="alert" style={{ color: '#ffb2b2' }}>
          {error}
        </p>
      )}
    </section>
  );
}
