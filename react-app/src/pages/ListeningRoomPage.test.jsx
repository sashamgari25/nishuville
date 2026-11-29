import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ListeningRoomPage from './ListeningRoomPage.jsx';

vi.mock('../hooks/useAlbumGridColumns.js', () => ({ default: () => 2 }));
vi.mock('../components/NowPlayingVinyl.jsx', () => ({ default: () => null }));
vi.mock('../services/publicContentQueries.js', async () => {
  const { fakeListeningService, makeAlbums } = await import('../test/listeningTestHelpers.js');
  return fakeListeningService(makeAlbums(18));
});

const renderPage = () => render(<MemoryRouter><ListeningRoomPage /></MemoryRouter>);
const cards = () => screen.getAllByRole('link', { name: /^View Album/ });

beforeEach(() => { window.scrollTo = vi.fn(); });

describe('Listening Room with server-side pagination', () => {
  it('renders heading, count and one responsive page', async () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /Listening Room/i })).toBeInTheDocument();
    expect(await screen.findByText('18 albums')).toBeInTheDocument();
    await waitFor(() => expect(cards()).toHaveLength(16));
    expect(screen.getByRole('navigation', { name: 'Album pages' })).toBeInTheDocument();
  });

  it('filters by genre without showing unrelated albums', async () => {
    const user = userEvent.setup(); renderPage();
    await screen.findByText('18 albums');
    await user.selectOptions(screen.getByLabelText('Genre'), 'Jazz');
    await waitFor(() => expect(screen.getByText('9 albums')).toBeInTheDocument());
    await waitFor(() => expect(cards()).toHaveLength(9));
    expect(cards().every((link) => Number(link.getAttribute('href')?.split('-').at(-1)) % 2 === 0)).toBe(true);
  });

  it('applies minimum rating (debounced) and sorts correctly', async () => {
    renderPage();
    await screen.findByText('18 albums');
    fireEvent.change(screen.getByLabelText('Minimum rating'), { target: { value: '10' } });
    await waitFor(() => expect(screen.getByText('1 album')).toBeInTheDocument());
    await waitFor(() => expect(cards()).toHaveLength(1));
    expect(cards()[0]).toHaveAttribute('href', '/listening-room/album-9');
  });

  it('supports alphabetical title and artist sort modes', async () => {
    const user = userEvent.setup(); renderPage(); await screen.findByText('18 albums');
    await user.selectOptions(screen.getByLabelText('Sort'), 'title');
    await waitFor(() => expect(cards()[0]).toHaveAccessibleName('View Album 0001 by Artist 0018'));
    await user.selectOptions(screen.getByLabelText('Sort'), 'artist');
    await waitFor(() => expect(cards()[0]).toHaveAccessibleName('View Album 0018 by Artist 0001'));
  });

  it('moves backward and forward through Firestore cursors', async () => {
    const user = userEvent.setup(); renderPage(); await screen.findByText('18 albums');
    await waitFor(() => expect(cards()).toHaveLength(16));
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(cards()).toHaveLength(2));
    expect(within(screen.getByRole('navigation', { name: 'Album pages' })).getByText('Page 2 of 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    await waitFor(() => expect(cards()).toHaveLength(16));
  });

  it('prioritises only the first card artwork', async () => {
    renderPage(); await waitFor(() => expect(cards()).toHaveLength(16));
    expect(cards()[0].querySelector('img')).toHaveAttribute('loading', 'eager');
    expect(cards()[1].querySelector('img')).toHaveAttribute('loading', 'lazy');
  });

  it('clears filters and resets pagination when the query changes', async () => {
    const user = userEvent.setup(); renderPage(); await screen.findByText('18 albums');
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(cards()).toHaveLength(2));
    await user.selectOptions(screen.getByLabelText('Genre'), 'Jazz');
    await waitFor(() => expect(cards()).toHaveLength(9));
    expect(screen.queryByRole('navigation', { name: 'Album pages' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(screen.getByText('18 albums')).toBeInTheDocument());
    await waitFor(() => expect(cards()).toHaveLength(16));
  });

  it('shows an honest empty result for conflicting filters', async () => {
    const user = userEvent.setup(); renderPage(); await screen.findByText('18 albums');
    await user.selectOptions(screen.getByLabelText('Genre'), 'Jazz');
    fireEvent.change(screen.getByLabelText('Minimum rating'), { target: { value: '10' } });
    await waitFor(() => expect(screen.getByText('0 albums')).toBeInTheDocument());
    expect(await screen.findByText('No albums match your filters.')).toBeInTheDocument();
  });

  it('keeps album detail URLs intact', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/listening-room']}><Routes>
      <Route path="/listening-room" element={<ListeningRoomPage />} />
      <Route path="/listening-room/:albumId" element={<p>Album detail route reached</p>} />
    </Routes></MemoryRouter>);
    await waitFor(() => expect(cards()).toHaveLength(16));
    expect(cards()[0]).toHaveAttribute('href', '/listening-room/album-9');
    await user.click(cards()[0]);
    expect(await screen.findByText('Album detail route reached')).toBeInTheDocument();
  });
});
