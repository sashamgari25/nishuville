
export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function createSearchPrefixes(values) {
  const prefixes = new Set();

  for (const value of values) {
    const normalized = normalizeSearchText(value);
    if (!normalized) continue;

    // Support searching from the beginning of a phrase
    // or from the beginning of any individual word.
    const searchable = [
      normalized,
      ...normalized.split(' ')
    ];

    for (const text of searchable) {
      const maxLength = Math.min(text.length, 60);

      for (let length = 1; length <= maxLength; length++) {
        prefixes.add(text.slice(0, length));
      }
    }
  }

  return [...prefixes].sort();
}

export function buildAlbumSearchIndex(album) {
  return {
    titleSort: normalizeSearchText(album.title),
    artistSort: normalizeSearchText(album.artist),
    searchPrefixes: createSearchPrefixes([
      album.title,
      album.artist
    ])
  };
}

export function buildProjectSearchIndex(project) {
  return {
    titleSort: normalizeSearchText(project.title),
    searchPrefixes: createSearchPrefixes([
      project.title,
      ...(project.technologies ?? []),
      ...(project.tags ?? [])
    ])
  };
}
