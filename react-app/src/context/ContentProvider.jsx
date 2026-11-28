
import {
  useEffect,
  useMemo,
  useState
} from 'react';

import { ContentContext } from './ContentContext.js';

import { albums as fallbackAlbums } from '../data/albums.js';
import { projects as fallbackProjects } from '../data/projects.js';

import { fetchPublishedContent } from '../services/contentApi.js';

const CACHE_DURATION = 5 * 60 * 1000;

let cachedContent = null;
let lastFetched = 0;
let pendingRequest = null;

async function loadContent() {
  const now = Date.now();

  if (
    cachedContent &&
    now - lastFetched < CACHE_DURATION
  ) {
    return cachedContent;
  }

  if (pendingRequest) {
    return pendingRequest;
  }

  pendingRequest = fetchPublishedContent()
    .then((content) => {
      cachedContent = content;
      lastFetched = Date.now();
      return content;
    })
    .finally(() => {
      pendingRequest = null;
    });

  return pendingRequest;
}

export function ContentProvider({ children }) {
  const [content, setContent] = useState(
    () => cachedContent ?? {
      albums: fallbackAlbums,
      projects: fallbackProjects
    }
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    loadContent()
      .then((publishedContent) => {
        if (!active) return;

        setContent(publishedContent);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;

        console.error(
          'Unable to load published content:',
          err
        );

        setError(err);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      albums: content.albums,
      projects: content.projects,
      loading,
      error
    }),
    [content, loading, error]
  );

  return (
    <ContentContext.Provider value={value}>
      {children}
    </ContentContext.Provider>
  );
}
