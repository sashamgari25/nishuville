
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ListeningRoomPage from './ListeningRoomPage.jsx';

// Simulate a 2-column grid with 8 rows per page.
vi.mock('../hooks/useAlbumGridColumns.js', () => ({
  default: () => 2
}));

// Avoid connecting to live Spotify.
vi.mock('../components/NowPlayingVinyl.jsx', () => ({
  default: () => null
}));

// Generate 1,000 fake albums without touching the CMS.
vi.mock('../data/albums.js', () => ({
  albums: Array.from({ length: 1000 }, (_, index) => {
    const number = index + 1;
    const rating = (number % 10) + 1;

    return {
      id: `scale-album-${number}`,
      title: `Scale Album ${String(number).padStart(4, '0')}`,
      artist: `Test Artist ${String(number % 25).padStart(2, '0')}`,
      cover: `/test-cover-${number}.jpg`,
      genres: [number % 5 === 0 ? 'Jazz' : 'Rock'],
      tracks: [{ title: 'Test Track', rating }],
      holisticRating: rating
    };
  })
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
  return render(
    <MemoryRouter>
      <ListeningRoomPage />
    </MemoryRouter>
  );
}

function getAlbumCards() {
  return screen.getAllByRole('link', {
    name: /^View Scale Album/
  });
}

describe('Listening Room scalability: 1000 albums', () => {

  it('renders only one page and measures rendering time', () => {
    const start = performance.now();

    renderPage();

    const elapsed = performance.now() - start;

    expect(
      screen.getByText('1000 albums')
    ).toBeInTheDocument();

    // 2 columns × 8 rows
    expect(getAlbumCards()).toHaveLength(16);

    const pagination = screen.getByRole('navigation', {
      name: 'Album pages'
    });

    // 1000 / 16 = 62.5, rounded up to 63
    expect(
      within(pagination).getByRole('button', {
        name: '63'
      })
    ).toBeInTheDocument();

    console.info(
      `[09E] Initial render: ${elapsed.toFixed(2)} ms`
    );
  });

  it('filters across all 1000 albums', async () => {
    const user = userEvent.setup();

    renderPage();

    const start = performance.now();

    await user.selectOptions(
      screen.getByLabelText('Genre'),
      'Jazz'
    );

    const elapsed = performance.now() - start;

    // Every fifth album is Jazz.
    expect(
      screen.getByText('200 albums')
    ).toBeInTheDocument();

    expect(getAlbumCards()).toHaveLength(16);

    const pagination = screen.getByRole('navigation', {
      name: 'Album pages'
    });

    // 200 / 16 = 12.5, rounded up to 13
    expect(
      within(pagination).getByRole('button', {
        name: '13'
      })
    ).toBeInTheDocument();

    console.info(
      `[09E] Filter interaction: ${elapsed.toFixed(2)} ms`
    );
  });

  it('correctly renders the final page', async () => {
    const user = userEvent.setup();

    renderPage();

    const pagination = screen.getByRole('navigation', {
      name: 'Album pages'
    });

    await user.click(
      within(pagination).getByRole('button', {
        name: '63'
      })
    );

    // 62 complete pages = 992 albums.
    // Final page contains 8.
    expect(getAlbumCards()).toHaveLength(8);

    expect(
      within(pagination).getByRole('button', {
        name: '63'
      })
    ).toHaveAttribute('aria-current', 'page');

    expect(
      screen.getByRole('button', {
        name: 'Next page'
      })
    ).toBeDisabled();
  });

});
