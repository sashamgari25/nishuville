import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ListeningRoomPage from './ListeningRoomPage.jsx';

vi.mock('../hooks/useAlbumGridColumns.js', () => ({ default: () => 2 }));
vi.mock('../components/NowPlayingVinyl.jsx', () => ({ default: () => null }));
vi.mock('../services/publicContentQueries.js', async () => {
  const { fakeListeningService } = await import('../test/listeningTestHelpers.js');
  return fakeListeningService([
    { id:'unrated', title:'Unrated Album', artist:'Artist C', genres:['Soul'], tracks:[{title:'Track',rating:null}], holisticRating:null },
    { id:'high', title:'High Album', artist:'Artist A', genres:['Soul'], tracks:[{title:'Track',rating:9}], holisticRating:9 },
    { id:'low', title:'Low Album', artist:'Artist B', genres:['Soul'], tracks:[{title:'Track',rating:4}], holisticRating:4 }
  ]);
});

const renderPage = () => render(<MemoryRouter><ListeningRoomPage /></MemoryRouter>);
const names = () => screen.getAllByRole('link', { name:/^View/ }).map((link) => link.getAttribute('aria-label'));

describe('Unrated album handling', () => {
  it('puts unrated entries last by default', async () => {
    renderPage();
    await waitFor(() => expect(names()).toEqual([
      'View High Album by Artist A','View Low Album by Artist B','View Unrated Album by Artist C'
    ]));
  });
  it('also puts unrated entries last on lowest-first sorting', async () => {
    const user=userEvent.setup(); renderPage();
    await screen.findByText('3 albums');
    await user.selectOptions(screen.getByLabelText('Sort'), 'lowest');
    await waitFor(() => expect(names()).toEqual([
      'View Low Album by Artist B','View High Album by Artist A','View Unrated Album by Artist C'
    ]));
  });
  it('does not manufacture a rating for unrated albums', async () => {
    renderPage();
    expect(await screen.findByText('Not rated')).toBeInTheDocument();
  });
});
