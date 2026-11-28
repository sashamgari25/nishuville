
const REPO = 'sashamgari25/nishuville';
const BRANCH = 'milestone-07-react';

const CONTENT_ROOT = 'react-app/src/content';
const MEDIA_ROOT = 'react-app/public';

const API_BASE = `https://api.github.com/repos/${REPO}`;
const RAW_BASE =
  `https://raw.githubusercontent.com/${REPO}/${BRANCH}`;

const COLLECTIONS = new Set(['albums', 'projects']);

// Convert CMS-managed local image paths into URLs that work
// even when a new image hasn't been included in a Netlify build.
export function resolveMediaUrl(url) {
  if (typeof url !== 'string' || !url.trim()) {
    return '';
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  if (url.startsWith('/assets/')) {
    return `${RAW_BASE}/${MEDIA_ROOT}${url}`;
  }

  if (url.startsWith('assets/')) {
    return `${RAW_BASE}/${MEDIA_ROOT}/${url}`;
  }

  return url;
}

function normalizeContent(item) {
  return {
    ...item,
    ...(item.cover
      ? { cover: resolveMediaUrl(item.cover) }
      : {}),
    ...(item.image
      ? { image: resolveMediaUrl(item.image) }
      : {})
  };
}

// Fetch every JSON file currently in a CMS collection.
// This also discovers newly added albums and projects.
export async function fetchCollection(collection) {
  if (!COLLECTIONS.has(collection)) {
    throw new Error(`Unknown collection: ${collection}`);
  }

  const directory =
    `${CONTENT_ROOT}/${collection}`;

  const directoryUrl =
    `${API_BASE}/contents/${directory}` +
    `?ref=${encodeURIComponent(BRANCH)}`;

  const directoryResponse = await fetch(directoryUrl, {
    headers: {
      Accept: 'application/vnd.github+json'
    }
  });

  if (!directoryResponse.ok) {
    throw new Error(
      `Failed to load ${collection} directory: ` +
      `${directoryResponse.status}`
    );
  }

  const files = await directoryResponse.json();

  if (!Array.isArray(files)) {
    throw new Error(
      `Unexpected ${collection} directory response`
    );
  }

  const jsonFiles = files.filter(
    (file) =>
      file.type === 'file' &&
      file.name.endsWith('.json') &&
      file.download_url
  );

  const items = await Promise.all(
    jsonFiles.map(async (file) => {
      const response = await fetch(file.download_url);

      if (!response.ok) {
        throw new Error(
          `Failed to load ${file.name}: ${response.status}`
        );
      }

      const data = await response.json();

      if (
        !data ||
        typeof data !== 'object' ||
        Array.isArray(data) ||
        typeof data.id !== 'string'
      ) {
        throw new Error(
          `Invalid content in ${file.name}`
        );
      }

      return normalizeContent(data);
    })
  );

  return items;
}


export async function fetchPublishedContent() {
  const treeUrl =
    `${API_BASE}/git/trees/${encodeURIComponent(BRANCH)}?recursive=1`;

  const response = await fetch(treeUrl, {
    headers: {
      Accept: 'application/vnd.github+json'
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(
      `Failed to load GitHub content tree: ${response.status}`
    );
  }

  const result = await response.json();

  if (
    !Array.isArray(result.tree) ||
    result.truncated
  ) {
    throw new Error('Incomplete GitHub content tree');
  }

  async function loadCollection(collection) {
    const prefix = `${CONTENT_ROOT}/${collection}/`;

    const files = result.tree.filter(
      (entry) =>
        entry.type === 'blob' &&
        entry.path.startsWith(prefix) &&
        entry.path.endsWith('.json') &&
        !entry.path.slice(prefix.length).includes('/')
    );

    return Promise.all(
      files.map(async (file) => {
        const fileUrl = `${RAW_BASE}/${file.path}?v=${encodeURIComponent(file.sha)}`;

        const fileResponse = await fetch(fileUrl, {
          signal: AbortSignal.timeout(15000)
        });

        if (!fileResponse.ok) {
          throw new Error(
            `Failed to fetch ${file.path}: ${fileResponse.status}`
          );
        }

        const data = await fileResponse.json();

        if (
          !data ||
          typeof data !== 'object' ||
          Array.isArray(data) ||
          typeof data.id !== 'string'
        ) {
          throw new Error(`Invalid content: ${file.path}`);
        }

        return normalizeContent(data);
      })
    );
  }

  const [albums, projects] = await Promise.all([
    loadCollection('albums'),
    loadCollection('projects')
  ]);

  return { albums, projects };
}
