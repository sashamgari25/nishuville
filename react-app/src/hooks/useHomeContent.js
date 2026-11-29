
import { useEffect, useState } from 'react';

import {
  subscribeToTopAlbums,
  subscribeToFeaturedProjects
} from '../services/publicContentQueries.js';

export function useHomeContent() {
  const [albums, setAlbums] = useState([]);
  const [projects, setProjects] = useState([]);
  const [albumsLoading, setAlbumsLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [albumError, setAlbumError] = useState('');
  const [projectError, setProjectError] = useState('');

  useEffect(() => {
    const unsubscribeAlbums = subscribeToTopAlbums(
      (items) => {
        setAlbums(items);
        setAlbumError('');
        setAlbumsLoading(false);
      },
      (err) => {
        setAlbumError(err.message);
        setAlbumsLoading(false);
      }
    );

    const unsubscribeProjects = subscribeToFeaturedProjects(
      (items) => {
        setProjects(items);
        setProjectError('');
        setProjectsLoading(false);
      },
      (err) => {
        setProjectError(err.message);
        setProjectsLoading(false);
      }
    );

    return () => {
      unsubscribeAlbums();
      unsubscribeProjects();
    };
  }, []);

  return {
    albums,
    projects,
    loading: albumsLoading || projectsLoading,
    error: albumError || projectError
  };
}
