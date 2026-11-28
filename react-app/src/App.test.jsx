
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import App from './App.jsx';

// Avoid external network, audio and live-data dependencies
// while testing the real application routes.
vi.mock('./components/Header.jsx', () => ({
  default: () => null
}));

vi.mock('./components/Footer.jsx', () => ({
  default: () => null
}));

vi.mock('./components/SoundToggle.jsx', () => ({
  default: () => null
}));

vi.mock('./hooks/useInterfaceSounds.js', () => ({
  useInterfaceSounds: () => ({
    soundEnabled: false,
    toggleSound: vi.fn()
  })
}));

vi.mock('./pages/HomePage.jsx', () => ({
  default: () => <h1>Test homepage</h1>
}));

vi.mock('./pages/ProjectsPage.jsx', () => ({
  default: () => <h1>Test projects page</h1>
}));

vi.mock('./pages/AboutPage.jsx', () => ({
  default: () => <h1>Test about page</h1>
}));

vi.mock('./pages/ListeningRoomPage.jsx', () => ({
  default: () => <h1>Test Listening Room</h1>
}));

vi.mock('./data/albums.js', () => ({
  albums: [
    {
      id: 'test-album',
      title: 'Test Album',
      artist: 'Test Artist',
      cover: '/assets/test-album.jpg',
      genres: ['Soul'],
      tracks: [
        { title: 'First Track', rating: 8 },
        { title: 'Second Track', rating: 10 }
      ],
      holisticRating: 9,
      review: 'An excellent album.'
    }
  ]
}));

vi.mock('./context/ContentContext.js', async () => {
  const { albums } = await import('./data/albums.js');
  const { projects } = await import('./data/projects.js');

  return {
    useContent: () => ({
      albums,
      projects,
      loading: false,
      error: null
    })
  };
});

function renderRoute(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe('Application routing', () => {
  it('renders a valid album detail page', () => {
    renderRoute('/listening-room/test-album');

    expect(
      screen.getByRole('heading', {
        name: 'Test Album',
        level: 1
      })
    ).toBeInTheDocument();

    expect(screen.getByText('Test Artist'))
      .toBeInTheDocument();

    expect(screen.getByText('First Track'))
      .toBeInTheDocument();

    expect(screen.getByText('Second Track'))
      .toBeInTheDocument();

    expect(screen.getByText('An excellent album.'))
      .toBeInTheDocument();

    expect(screen.getByText('★ 9.00/10'))
      .toBeInTheDocument();
  });

  it('handles an album that does not exist', async () => {
    const user = userEvent.setup();

    renderRoute('/listening-room/missing-album');

    expect(
      screen.getByRole('heading', {
        name: 'Album not found.'
      })
    ).toBeInTheDocument();

    const backLink = screen.getByRole('link', {
      name: /Back to Listening Room/i
    });

    expect(backLink).toHaveAttribute(
      'href',
      '/listening-room'
    );

    await user.click(backLink);

    expect(
      screen.getByRole('heading', {
        name: 'Test Listening Room'
      })
    ).toBeInTheDocument();
  });

  it('renders the real 404 page for unknown URLs', () => {
    renderRoute('/this-page-does-not-exist');

    expect(
      screen.getByRole('heading', {
        name: /Page not found/i
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "This part of Nishuville doesn't exist yet."
      )
    ).toBeInTheDocument();

    expect(
      screen.getByRole('link', {
        name: /Back to the homepage/i
      })
    ).toHaveAttribute('href', '/');
  });

  it('returns to the homepage from a 404', async () => {
    const user = userEvent.setup();

    renderRoute('/invalid-route');

    await user.click(
      screen.getByRole('link', {
        name: /Back to the homepage/i
      })
    );

    expect(
      screen.getByRole('heading', {
        name: 'Test homepage'
      })
    ).toBeInTheDocument();
  });

  it('returns from a valid album to the collection', async () => {
    const user = userEvent.setup();

    renderRoute('/listening-room/test-album');

    await user.click(
      screen.getByRole('link', {
        name: /Back to Listening Room/i
      })
    );

    expect(
      screen.getByRole('heading', {
        name: 'Test Listening Room'
      })
    ).toBeInTheDocument();
  });
});
