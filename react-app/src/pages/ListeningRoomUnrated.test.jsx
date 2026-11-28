
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ListeningRoomPage from './ListeningRoomPage.jsx';

vi.mock('../hooks/useAlbumGridColumns.js', () => ({
  default: () => 2
}));

vi.mock('../components/NowPlayingVinyl.jsx', () => ({
  default: () => null
}));

vi.mock('../data/albums.js', () => ({
  albums: [
    {
      id: 'unrated',
      title: 'Unrated Album',
      artist: 'Artist C',
      cover: '/unrated.jpg',
      genres: ['Soul'],
      tracks: [{ title: 'Track', rating: null }],
      holisticRating: null
    },
    {
      id: 'high',
      title: 'High Album',
      artist: 'Artist A',
      cover: '/high.jpg',
      genres: ['Soul'],
      tracks: [{ title: 'Track', rating: 9 }],
      holisticRating: 9
    },
    {
      id: 'low',
      title: 'Low Album',
      artist: 'Artist B',
      cover: '/low.jpg',
      genres: ['Soul'],
      tracks: [{ title: 'Track', rating: 4 }],
      holisticRating: 4
    }
  ]
}));


vi.mock('../context/ContentContext.js', async () => {
  const { albums } = await import('../data/albums.js');
  const { projects } = await import('../data/projects.js');

  return {
    useContent: () => ({
      albums,
      projects,
      loading: false,
      error: null
    })
  };
});

function renderPage() {
  render(
    <MemoryRouter>
      <ListeningRoomPage />
    </MemoryRouter>
  );
}

function getAlbumNames() {
  return screen
    .getAllByRole('link', { name: /^View/ })
    .map((link) => link.getAttribute('aria-label'));
}

describe('Unrated album sorting', () => {
  it('places unrated albums last when sorting highest first', () => {
    renderPage();

    expect(getAlbumNames()).toEqual([
      'View High Album by Artist A',
      'View Low Album by Artist B',
      'View Unrated Album by Artist C'
    ]);
  });

  it('places unrated albums last when sorting lowest first', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(
      screen.getByLabelText('Sort'),
      'lowest'
    );

    expect(getAlbumNames()).toEqual([
      'View Low Album by Artist B',
      'View High Album by Artist A',
      'View Unrated Album by Artist C'
    ]);
  });

  it('shows an unrated album without inventing a rating', () => {
    renderPage();

    expect(
      screen.getByText('Not rated')
    ).toBeInTheDocument();
  });
});
