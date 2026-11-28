
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import ListeningRoomPage from './ListeningRoomPage.jsx';

vi.mock('../hooks/useAlbumGridColumns.js', () => ({
  default: () => 2
}));

vi.mock('../components/NowPlayingVinyl.jsx', () => ({
  default: () => null
}));

vi.mock('../data/albums.js', () => ({
  albums: Array.from({ length: 18 }, (_, index) => {
    const number = index + 1;
    const rating = (number % 10) + 1;

    return {
      id: `album-${number}`,
      title: `Album ${String(number).padStart(2, '0')}`,
      artist: `Artist ${String(19 - number).padStart(2, '0')}`,
      cover: `/assets/album-${number}.jpg`,
      genres: [number % 2 === 0 ? 'Jazz' : 'Rock'],
      tracks: [{ title: 'Track 1', rating }],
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
    name: /^View Album/
  });
}

describe('Listening Room', () => {
  beforeEach(() => {
    window.scrollTo(0, 0);
  });

  it('renders the collection heading and album count', () => {
    renderPage();

    expect(
      screen.getByRole('heading', { name: /Listening Room/i })
    ).toBeInTheDocument();

    expect(screen.getByText(/^\d+ albums?$/)).toHaveTextContent(
      '18 albums'
    );
  });

  it('displays only 8 rows per page', () => {
    renderPage();

    expect(getAlbumCards()).toHaveLength(16);
    expect(
      screen.getByRole('navigation', { name: 'Album pages' })
    ).toBeInTheDocument();
  });

  it('filters albums by genre', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(
      screen.getByLabelText('Genre'),
      'Jazz'
    );

    expect(screen.getByText(/^\d+ albums?$/)).toHaveTextContent(
      '9 albums'
    );

    expect(getAlbumCards()).toHaveLength(9);
  });

  
    
    it('filters albums by minimum rating', () => {
    renderPage();

    const slider = screen.getByLabelText('Minimum rating');

    fireEvent.change(slider, {
        target: { value: '10' }
    });

    expect(slider).toHaveValue('10');

    expect(
        screen.getByText(/^\d+ albums?$/)
    ).toHaveTextContent('1 album');

    expect(getAlbumCards()).toHaveLength(1);

    expect(
        screen.queryByText('No albums match your filters.')
    ).not.toBeInTheDocument();
    });


  it('sorts albums alphabetically by title', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(
      screen.getByLabelText('Sort'),
      'title'
    );

    const cards = getAlbumCards();

    expect(cards[0]).toHaveAccessibleName(
      'View Album 01 by Artist 18'
    );

    expect(cards[1]).toHaveAccessibleName(
      'View Album 02 by Artist 17'
    );
  });

  it('moves between pagination pages', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(
      screen.getByRole('button', { name: 'Next page' })
    );

    expect(getAlbumCards()).toHaveLength(2);

    const pagination = screen.getByRole('navigation', {
      name: 'Album pages'
    });

    expect(
      within(pagination).getByRole('button', { name: '2' })
    ).toHaveAttribute('aria-current', 'page');
  });

  
    it('prioritises the first visible album image', () => {
    renderPage();

    const cards = getAlbumCards();

    const firstImage = cards[0].querySelector('img');
    const secondImage = cards[1].querySelector('img');

    expect(firstImage).not.toBeNull();
    expect(secondImage).not.toBeNull();

    expect(firstImage).toHaveAttribute('loading', 'eager');
    expect(firstImage).toHaveAttribute('fetchpriority', 'high');

    expect(secondImage).toHaveAttribute('loading', 'lazy');
    expect(secondImage).toHaveAttribute('fetchpriority', 'auto');
    });

  it('clears active genre filters', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(
      screen.getByLabelText('Genre'),
      'Rock'
    );

    expect(screen.getByText(/^\d+ albums?$/)).toHaveTextContent(
      '9 albums'
    );

    await user.click(
      screen.getByRole('button', { name: 'Clear filters' })
    );

    expect(screen.getByText(/^\d+ albums?$/)).toHaveTextContent(
      '18 albums'
    );
  });


    it('resets pagination when filtering from page two', async () => {
    const user = userEvent.setup();
    renderPage();

    // Move to page two.
    await user.click(
        screen.getByRole('button', { name: 'Next page' })
    );

    expect(getAlbumCards()).toHaveLength(2);

    // Apply a filter while on page two.
    await user.selectOptions(
        screen.getByLabelText('Genre'),
        'Jazz'
    );

    // Nine albums match, so all should fit on page one.
    expect(
        screen.getByText(/^\d+ albums?$/)
    ).toHaveTextContent('9 albums');

    expect(getAlbumCards()).toHaveLength(9);

    // Pagination should disappear because only one page remains.
    expect(
        screen.queryByRole('navigation', {
        name: 'Album pages'
        })
    ).not.toBeInTheDocument();
    });

    it('displays an empty state for conflicting filters', async () => {
    const user = userEvent.setup();
    renderPage();

    // Album 09 is the only album rated 10,
    // and it belongs to Rock, not Jazz.
    await user.selectOptions(
        screen.getByLabelText('Genre'),
        'Jazz'
    );

    fireEvent.change(
        screen.getByLabelText('Minimum rating'),
        { target: { value: '10' } }
    );

    expect(
        screen.getByText(/^\d+ albums?$/)
    ).toHaveTextContent('0 albums');

    expect(
        screen.getByText('No albums match your filters.')
    ).toBeInTheDocument();

    expect(
        screen.queryAllByRole('link', { name: /^View Album/ })
    ).toHaveLength(0);
    });

    it('navigates to the correct album detail route', async () => {
    const user = userEvent.setup();

    render(
        <MemoryRouter initialEntries={['/listening-room']}>
        <Routes>
            <Route
            path="/listening-room"
            element={<ListeningRoomPage />}
            />
            <Route
            path="/listening-room/:albumId"
            element={<p>Album detail route reached</p>}
            />
        </Routes>
        </MemoryRouter>
    );

    // Album 09 has the highest rating in our test dataset.
    const firstCard = getAlbumCards()[0];

    expect(firstCard).toHaveAttribute(
        'href',
        '/listening-room/album-9'
    );

    await user.click(firstCard);

    expect(
        screen.getByText('Album detail route reached')
    ).toBeInTheDocument();
    });

});
