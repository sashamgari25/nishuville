import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ListeningRoomPage from './ListeningRoomPage.jsx';
import { getListeningPage } from '../services/publicContentQueries.js';

vi.mock('../hooks/useAlbumGridColumns.js', () => ({ default: () => 2 }));
vi.mock('../components/NowPlayingVinyl.jsx', () => ({ default: () => null }));
vi.mock('../services/publicContentQueries.js', async () => {
  const { fakeListeningService, makeAlbums } = await import('../test/listeningTestHelpers.js');
  return fakeListeningService(makeAlbums(1000));
});

const cards = () => screen.getAllByRole('link', { name:/^View Album/ });

// The source contains 1000 albums, but the mocked Firestore boundary only
// returns one 16-item page plus its cursor, matching the production API.
describe('1000 album scalability', () => {
  it('fetches only the first responsive page', async () => {
    render(<MemoryRouter><ListeningRoomPage /></MemoryRouter>);
    await screen.findByText('1000 albums');
    await waitFor(() => expect(cards()).toHaveLength(16));
    expect(getListeningPage).toHaveBeenCalledWith(expect.objectContaining({ pageSize:16, cursor:null }));
    expect(screen.getByText('Page 1 of 63')).toBeInTheDocument();
  });
  it('supports indexed genre filtering at scale', async () => {
    const user=userEvent.setup(); render(<MemoryRouter><ListeningRoomPage /></MemoryRouter>);
    await screen.findByText('1000 albums');
    await user.selectOptions(await screen.findByLabelText('Genre'), 'Jazz');
    await waitFor(() => expect(screen.getByText('500 albums')).toBeInTheDocument());
    await waitFor(() => expect(cards()).toHaveLength(16));
    expect(screen.getByText('Page 1 of 32')).toBeInTheDocument();
  });
  it('uses the saved document cursor to move forward, not client slicing', async () => {
    const user=userEvent.setup(); render(<MemoryRouter><ListeningRoomPage /></MemoryRouter>);
    await waitFor(() => expect(cards()).toHaveLength(16));
    await user.click(screen.getByRole('button', { name:'Next page' }));
    await waitFor(() => expect(screen.getByText('Page 2 of 63')).toBeInTheDocument());
    expect(getListeningPage).toHaveBeenCalledWith(expect.objectContaining({ cursor:expect.objectContaining({ offset:16 }) }));
    expect(cards()).toHaveLength(16);
  });
});
