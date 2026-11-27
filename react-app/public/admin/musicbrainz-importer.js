
/* global CMS */

(() => {
  const React = CMS.React;
  const h = React.createElement;
  const { useState, useEffect, useRef } = React;

  const MB_API = 'https://musicbrainz.org/ws/2';
  const CAA_API = 'https://coverartarchive.org';
  const IMPORT_EVENT = 'nishuville:album-imported';

  let requestQueue = Promise.resolve();
  let lastRequestAt = 0;

  // -----------------------------------------
  // MUSICBRAINZ REQUESTS
  // -----------------------------------------

  function musicBrainzRequest(url) {
    const request = requestQueue.then(async () => {
      const delay = Math.max(
        0,
        1100 - (Date.now() - lastRequestAt)
      );

      if (delay > 0) {
        await new Promise((resolve) => {
          setTimeout(resolve, delay);
        });
      }

      lastRequestAt = Date.now();

      const response = await fetch(url, {
        headers: {
          Accept: 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(
          `MusicBrainz returned ${response.status}`
        );
      }

      return response.json();
    });

    requestQueue = request.catch(() => {});
    return request;
  }

  function slugify(text) {
    return text
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'untitled-album';
  }

  function readEntryField(entry, key) {
    return entry?.getIn?.(['data', key]) ?? '';
  }

  function getArtistCredit(credits) {
    if (!Array.isArray(credits)) return '';

    return credits.map((credit) => {
      if (typeof credit === 'string') return credit;

      return (
        (credit.name || credit.artist?.name || '') +
        (credit.joinphrase || '')
      );
    }).join('').trim();
  }

  function makeSearchQuery(album, artist) {
    const clean = (value) =>
      value.replace(/["\\]/g, ' ').trim();

    const parts = [
      `release:"${clean(album)}"`
    ];

    if (artist.trim()) {
      parts.push(`artist:"${clean(artist)}"`);
    }

    return parts.join(' AND ');
  }

  // -----------------------------------------
  // ARTWORK
  // -----------------------------------------

  function imageExists(url) {
    return new Promise((resolve) => {
      const image = new Image();

      const timeout = window.setTimeout(() => {
        image.onload = null;
        image.onerror = null;
        resolve(false);
      }, 6000);

      image.onload = () => {
        window.clearTimeout(timeout);
        resolve(true);
      };

      image.onerror = () => {
        window.clearTimeout(timeout);
        resolve(false);
      };

      image.src = url;
    });
  }

  async function getCoverUrl(release) {
    const candidates = [];

    if (release.id) {
      candidates.push(
        `${CAA_API}/release/${release.id}/front-500`
      );
    }

    const groupId =
      release['release-group']?.id;

    if (groupId) {
      candidates.push(
        `${CAA_API}/release-group/${groupId}/front-500`
      );
    }

    for (const url of candidates) {
      if (await imageExists(url)) {
        return url;
      }
    }

    return '';
  }

  
  // -----------------------------------------
  // MUSICBRAINZ GENRE LOOKUP
  // -----------------------------------------

  function extractGenres(data) {
    const genres = Array.isArray(data?.genres)
      ? data.genres
      : [];

    const seen = new Set();

    return genres
      .filter(
        (genre) =>
          typeof genre.name === 'string' &&
          genre.name.trim() &&
          (genre.count ?? 0) >= 0
      )
      .sort(
        (a, b) =>
          (b.count ?? 0) - (a.count ?? 0)
      )
      .map((genre) => genre.name.trim())
      .filter((name) => {
        const key = name.toLowerCase();

        if (seen.has(key)) return false;

        seen.add(key);
        return true;
      })
      .slice(0, 6);
  }

  async function getAlbumGenres(release) {
    const groupId = release['release-group']?.id;

    // First: album-level release group.
    if (groupId) {
      const groupData = await musicBrainzRequest(
        `${MB_API}/release-group/${encodeURIComponent(groupId)}` +
        '?inc=genres&fmt=json'
      );

      const groupGenres = extractGenres(groupData);

      console.log(
        'MusicBrainz release-group genres:',
        groupGenres
      );

      if (groupGenres.length) {
        return groupGenres;
      }
    }

    // Second: the selected release itself.
    if (release.id) {
      const releaseData = await musicBrainzRequest(
        `${MB_API}/release/${encodeURIComponent(release.id)}` +
        '?inc=genres&fmt=json'
      );

      const releaseGenres = extractGenres(releaseData);

      console.log(
        'MusicBrainz release genres:',
        releaseGenres
      );

      if (releaseGenres.length) {
        return releaseGenres;
      }
    }

    return [];
  }


  // -----------------------------------------
  // FEATURED ARTISTS
  // -----------------------------------------

  function getFeaturedArtists(track) {
    const credits =
      track.recording?.['artist-credit'] ??
      track['artist-credit'] ??
      [];

    if (!Array.isArray(credits)) return [];

    const artists = [];
    let readingFeatures = false;

    for (const credit of credits) {
      if (typeof credit !== 'object' || !credit) {
        continue;
      }

      if (readingFeatures && credit.name) {
        artists.push(credit.name);
      }

      const join = credit.joinphrase ?? '';

      if (/\b(?:feat|ft|featuring)\.?\s*$/i.test(join)) {
        readingFeatures = true;
      } else if (
        readingFeatures &&
        !/^\s*(?:,|&|and)\s*$/i.test(join)
      ) {
        readingFeatures = false;
      }
    }

    return [...new Set(artists)];
  }

  function normalizeTrack(track) {
    return {
      ...track,
      title: track.title ?? '',
      rating: track.rating ?? null,
      featuredArtists:
        Array.isArray(track.featuredArtists)
          ? track.featuredArtists
          : []
    };
  }

  // -----------------------------------------
  // SYNCHRONISED ALBUM FIELDS
  // -----------------------------------------

  function createAlbumField(fieldName) {
    return function AlbumField({
      value,
      onChange,
      forID
    }) {
      const latestOnChange = useRef(onChange);

      useEffect(() => {
        latestOnChange.current = onChange;
      }, [onChange]);

      useEffect(() => {
        function handleImport(event) {
          const nextValue = event.detail?.[fieldName];

          if (typeof nextValue === 'string') {
            latestOnChange.current(nextValue);
          }
        }

        window.addEventListener(
          IMPORT_EVENT,
          handleImport
        );

        return () => {
          window.removeEventListener(
            IMPORT_EVENT,
            handleImport
          );
        };
      }, []);

      return h('input', {
        id: forID,
        className: 'mb-album-field',
        type: 'text',
        value: value ?? '',
        onChange: (event) =>
          onChange(event.target.value)
      });
    };
  }

  CMS.registerFieldType(
    'mb-id',
    createAlbumField('id')
  );

  CMS.registerFieldType(
    'mb-title',
    createAlbumField('title')
  );

  CMS.registerFieldType(
    'mb-artist',
    createAlbumField('artist')
  );

  CMS.registerFieldType(
    'mb-cover',
    createAlbumField('cover')
  );


  // -----------------------------------------
  // EDITABLE GENRE SUGGESTIONS
  // -----------------------------------------

  function MusicBrainzGenresControl({
    value,
    onChange,
    forID
  }) {
    const genres = Array.isArray(value)
      ? value.filter((genre) => typeof genre === 'string')
      : [];

    const [draft, setDraft] = useState('');
    const latestOnChange = useRef(onChange);

    useEffect(() => {
      latestOnChange.current = onChange;
    }, [onChange]);

    useEffect(() => {
      function handleImport(event) {
        const imported = event.detail?.genres;

        if (Array.isArray(imported) && imported.length > 0) {
          latestOnChange.current(imported);
        }
      }

      window.addEventListener(IMPORT_EVENT, handleImport);

      return () => {
        window.removeEventListener(IMPORT_EVENT, handleImport);
      };
    }, []);

    function addGenre(event) {
      event.preventDefault();

      const additions = draft
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean);

      if (!additions.length) return;

      const updated = [...genres];

      for (const genre of additions) {
        const exists = updated.some(
          (existing) =>
            existing.toLowerCase() === genre.toLowerCase()
        );

        if (!exists) {
          updated.push(genre);
        }
      }

      onChange(updated);
      setDraft('');
    }

    function removeGenre(index) {
      onChange(
        genres.filter((_, i) => i !== index)
      );
    }

    return h(
      'div',
      { className: 'mb-genres-editor' },

      h(
        'div',
        { className: 'mb-genre-list' },

        ...genres.map((genre, index) =>
          h(
            'span',
            {
              className: 'mb-genre-chip',
              key: `${genre}-${index}`
            },

            h('span', null, genre),

            h(
              'button',
              {
                type: 'button',
                'aria-label': `Remove ${genre}`,
                onClick: () => removeGenre(index)
              },
              '×'
            )
          )
        )
      ),

      h(
        'form',
        {
          className: 'mb-genre-add',
          onSubmit: addGenre
        },

        h('input', {
          id: forID,
          type: 'text',
          value: draft,
          placeholder: 'Add a genre...',
          onChange: (event) =>
            setDraft(event.target.value)
        }),

        h(
          'button',
          {
            type: 'submit',
            disabled: !draft.trim()
          },
          '+ Add'
        )
      ),

      h(
        'p',
        { className: 'mb-genre-hint' },
        'MusicBrainz suggestions are editable. ' +
        'You can add multiple genres separated by commas.'
      )
    );
  }

  CMS.registerFieldType(
    'mb-genres',
    MusicBrainzGenresControl
  );

  // -----------------------------------------
  // TRACKLIST EDITOR
  // -----------------------------------------

  function MusicBrainzTracksControl({
    value,
    onChange,
    entry
  }) {
    const currentTracks = Array.isArray(value)
      ? value.map(normalizeTrack)
      : [];

    const [albumQuery, setAlbumQuery] = useState(
      () => readEntryField(entry, 'title')
    );

    const [artistQuery, setArtistQuery] = useState(
      () => readEntryField(entry, 'artist')
    );

    const [results, setResults] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    async function search(event) {
      event.preventDefault();

      if (!albumQuery.trim()) {
        setError('Enter an album title.');
        return;
      }

      setBusy(true);
      setError('');
      setMessage('');
      setResults([]);

      try {
        const query = encodeURIComponent(
          makeSearchQuery(albumQuery, artistQuery)
        );

        const data = await musicBrainzRequest(
          `${MB_API}/release/?query=${query}` +
          '&fmt=json&limit=10'
        );

        const releases = data.releases ?? [];
        setResults(releases);

        if (!releases.length) {
          setMessage('No matching releases found.');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    }

    async function importRelease(release) {
      const existingTitle = readEntryField(entry, 'title');
      const existingCover = readEntryField(entry, 'cover');
      const existingId = readEntryField(entry, 'id');

      const hasExistingContent =
        currentTracks.length > 0 ||
        Boolean(existingTitle) ||
        Boolean(existingCover) ||
        Boolean(existingId);
  
      if (
        hasExistingContent &&
        !window.confirm(
          'Replace the current album metadata and tracklist? ' +
          'Ratings on tracks with matching titles will be preserved. ' +
          'Unmatched tracks will become unrated. ' +
          'Your review and holistic rating will be kept.'
        )
      ) {
        return;
      }

      setBusy(true);
      setError('');
      setMessage('');

      try {
        const url =
          `${MB_API}/release/${encodeURIComponent(release.id)}` +
          '?inc=recordings+artist-credits+release-groups' +
          '&fmt=json';

        const data = await musicBrainzRequest(url);

        
        // Match tracks using their titles and occurrence order.
        // Avoid transferring one rating to multiple duplicate titles.
        const previousTracks = new Map();

        function trackKey(title) {
          return String(title ?? '')
            .trim()
            .toLocaleLowerCase()
            .replace(/\s+/g, ' ');
        }

        for (const previous of currentTracks) {
          const key = trackKey(previous.title);

          if (!key) continue;

          if (!previousTracks.has(key)) {
            previousTracks.set(key, []);
          }

          previousTracks.get(key).push(previous);
        }

        const tracks = (data.media ?? []).flatMap(
          (medium) =>
            (medium.tracks ?? []).map((track) => {
              const title =
                track.title ||
                track.recording?.title ||
                '';

              const key = trackKey(title);

              const previous =
                previousTracks.get(key)?.shift();

              const importedFeatures =
                getFeaturedArtists(track);

              return {
                title,
                featuredArtists:
                  importedFeatures.length > 0
                    ? importedFeatures
                    : previous?.featuredArtists ?? [],
                rating: previous?.rating ?? null
              };
            })
        );

        if (!tracks.length) {
          throw new Error(
            'This release has no available tracklist.'
          );
        }

        const title = data.title || release.title;

        const artist =
          getArtistCredit(data['artist-credit']) ||
          getArtistCredit(release['artist-credit']) ||
          artistQuery;

        const cover = await getCoverUrl(data);


        let genres = [];
        let genreLookupFailed = false;

        try {
          genres = await getAlbumGenres(data);
        } catch (error) {
          console.warn(
            'MusicBrainz genre lookup failed:',
            error
          );

          genreLookupFailed = true;
        }

        
        const metadata = {
          id: slugify(title),
          title,
          artist,
          cover,
          genres
        };


        // Update individual Sveltia fields.
        window.dispatchEvent(
          new CustomEvent(IMPORT_EVENT, {
            detail: metadata
          })
        );

        // Update the tracklist field itself.
        onChange(tracks);

        setAlbumQuery(title);
        setArtistQuery(artist);

        
        setMessage(
          `Imported "${title}" with ${tracks.length} tracks.` +
          (cover ? ' Cover artwork found.' : ' No cover found.') +
          (genres.length
            ? ` Suggested ${genres.length} genres.`
            : genreLookupFailed
              ? ' Genre lookup unavailable; check genres manually.'
              : ' No genre suggestions available.')
        );

        setResults([]);
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    }

    function updateTrack(index, key, nextValue) {
      onChange(
        currentTracks.map((track, i) =>
          i === index
            ? { ...track, [key]: nextValue }
            : track
        )
      );
    }

    function updateFeaturedArtists(index, text) {
      updateTrack(
        index,
        'featuredArtists',
        text
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean)
      );
    }

    function field(label, value, setter, placeholder) {
      return h(
        'label',
        { className: 'mb-field' },
        h('span', null, label),
        h('input', {
          type: 'text',
          value,
          placeholder,
          onChange: (event) =>
            setter(event.target.value)
        })
      );
    }

    return h(
      'div',
      { className: 'mb-importer' },

      h(
        'div',
        { className: 'mb-importer-heading' },
        h('strong', null, 'MUSICBRAINZ IMPORTER'),
        h('span', null, 'Search → Select → Import album')
      ),

      h(
        'form',
        {
          className: 'mb-search',
          onSubmit: search
        },

        field(
          'Album title',
          albumQuery,
          setAlbumQuery,
          'e.g. Blonde'
        ),

        field(
          'Artist',
          artistQuery,
          setArtistQuery,
          'e.g. Frank Ocean'
        ),

        h(
          'button',
          {
            type: 'submit',
            disabled: busy
          },
          busy ? 'Loading...' : 'Search MusicBrainz'
        )
      ),

      error &&
        h(
          'p',
          {
            className: 'mb-feedback mb-error',
            role: 'alert'
          },
          error
        ),

      message &&
        h(
          'p',
          {
            className: 'mb-feedback',
            role: 'status'
          },
          message
        ),

      results.length > 0 &&
        h(
          'div',
          { className: 'mb-results' },

          h('h4', null, 'Choose a release'),

          ...results.map((release) =>
            h(
              'div',
              {
                className: 'mb-result',
                key: release.id
              },

              h(
                'div',
                null,

                h('strong', null, release.title),

                h(
                  'small',
                  null,
                  [
                    getArtistCredit(release['artist-credit']) ||
                      'Unknown artist',
                    release.date || 'Unknown year',
                    release.country || 'Unknown country',
                    release.status || 'Unknown status'
                  ].join(' · ')
                )
              ),

              h(
                'button',
                {
                  type: 'button',
                  disabled: busy,
                  onClick: () => importRelease(release)
                },
                'Import album'
              )
            )
          )
        ),

      h(
        'div',
        { className: 'mb-track-heading' },

        h(
          'h4',
          null,
          `Tracklist (${currentTracks.length})`
        ),

        h(
          'button',
          {
            type: 'button',
            onClick: () =>
              onChange([
                ...currentTracks,
                {
                  title: '',
                  featuredArtists: [],
                  rating: null
                }
              ])
          },
          '+ Add track'
        )
      ),

      ...currentTracks.map((track, index) =>
        h(
          'div',
          {
            className: 'mb-track-entry',
            key: index
          },

          h(
            'div',
            { className: 'mb-track' },

            h(
              'span',
              { className: 'mb-track-number' },
              String(index + 1).padStart(2, '0')
            ),

            h('input', {
              type: 'text',
              'aria-label': `Track ${index + 1} title`,
              value: track.title,
              onChange: (event) =>
                updateTrack(
                  index,
                  'title',
                  event.target.value
                )
            }),

            h('input', {
              type: 'number',
              'aria-label': `Track ${index + 1} rating`,
              min: 0,
              max: 10,
              step: 0.1,
              placeholder: '—',
              value: track.rating ?? '',
              onChange: (event) => {
                const raw = event.target.value;

                updateTrack(
                  index,
                  'rating',
                  raw === '' ? null : Number(raw)
                );
              }
            }),

            h(
              'button',
              {
                type: 'button',
                className: 'mb-remove',
                'aria-label':
                  `Remove track ${index + 1}`,
                onClick: () =>
                  onChange(
                    currentTracks.filter(
                      (_, i) => i !== index
                    )
                  )
              },
              '×'
            )
          ),

          h(
            'label',
            { className: 'mb-featured-field' },

            h('span', null, 'Featured artists'),

            h('input', {
              type: 'text',
              placeholder: 'Optional, comma-separated',
              defaultValue:
                track.featuredArtists.join(', '),
              key: `featured-${index}-${track.title}`,
              onBlur: (event) =>
                updateFeaturedArtists(
                  index,
                  event.target.value
                )
            })
          )
        )
      )
    );
  }

  
  function resolveArtworkUrl(value) {
    if (!value || typeof value !== 'string') {
      return '';
    }

    const trimmed = value.trim();

    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    if (
      trimmed.startsWith('data:') ||
      trimmed.startsWith('blob:')
    ) {
      return trimmed;
    }

    return new URL(
      trimmed.startsWith('/') ? trimmed : `/${trimmed}`,
      window.location.origin
    ).href;
  }

  function createArtworkField(importKey = null) {
    return function ArtworkField({
      value,
      onChange,
      forID
    }) {
      const [hasError, setHasError] = useState(false);
      const latestOnChange = useRef(onChange);

      useEffect(() => {
        latestOnChange.current = onChange;
      }, [onChange]);

      useEffect(() => {
        if (!importKey) return;

        function handleImport(event) {
          const nextValue = event.detail?.[importKey];

          if (typeof nextValue === 'string') {
            latestOnChange.current(nextValue);
          }
        }

        window.addEventListener(IMPORT_EVENT, handleImport);

        return () => {
          window.removeEventListener(IMPORT_EVENT, handleImport);
        };
      }, []);

      const imageUrl = resolveArtworkUrl(value);

      return h(
        'div',
        { className: 'nv-artwork-editor' },

        h('input', {
          id: forID,
          className: 'mb-album-field',
          type: 'text',
          value: value ?? '',
          placeholder: 'Image URL or /assets/filename.jpg',
          onChange: (event) => {
            setHasError(false);
            onChange(event.target.value);
          }
        }),

        imageUrl && !hasError
          ? h('div', {
              className: 'nv-artwork-preview'
            },
              h('img', {
                src: imageUrl,
                alt: 'Artwork preview',
                loading: 'lazy',
                onError: () => setHasError(true),
                onLoad: () => setHasError(false)
              })
            )
          : h('p', {
              className: 'nv-artwork-placeholder'
            },
              imageUrl
                ? 'Artwork could not be loaded.'
                : 'No artwork selected.'
            )
      );
    };
  }

  CMS.registerFieldType(
    'mb-cover',
    createArtworkField('cover')
  );

  CMS.registerFieldType(
    'nv-project-image',
    createArtworkField()
  );
  
  CMS.registerFieldType(
    'musicbrainz-tracks',
    MusicBrainzTracksControl
  );

})();
