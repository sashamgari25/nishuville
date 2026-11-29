import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';

vi.mock('./components/Header.jsx', () => ({ default: () => null }));
vi.mock('./components/Footer.jsx', () => ({ default: () => null }));
vi.mock('./components/SoundToggle.jsx', () => ({ default: () => null }));
vi.mock('./hooks/useInterfaceSounds.js', () => ({
  useInterfaceSounds: () => ({ soundEnabled:false, toggleSound:vi.fn() })
}));
vi.mock('./pages/HomePage.jsx', () => ({ default: () => <h1>Test homepage</h1> }));
vi.mock('./pages/ProjectsPage.jsx', () => ({ default: () => <h1>Test projects page</h1> }));
vi.mock('./pages/AboutPage.jsx', () => ({ default: () => <h1>Test about page</h1> }));
vi.mock('./pages/ListeningRoomPage.jsx', () => ({ default: () => <h1>Test Listening Room</h1> }));
vi.mock('./pages/ManagePage.jsx', () => ({ default: () => <h1>Test Content Studio</h1> }));

vi.mock('./services/publicContentQueries.js', () => ({
  subscribeToAlbum: (id, onData) => {
    queueMicrotask(() => onData(id === 'test-album' ? {
      id:'test-album', title:'Test Album', artist:'Test Artist',
      cover:'/assets/test.jpg', review:'An excellent album.',
      holisticRating:9,
      tracks:[{title:'First Track',rating:8},{title:'Second Track',rating:10}]
    } : null));
    return () => {};
  }
}));

function renderRoute(path) {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

describe('Nishuville routes', () => {
  it('shows a real album detail document, ratings and review', async () => {
    renderRoute('/listening-room/test-album');
    expect(await screen.findByRole('heading', { name:'Test Album',level:1 })).toBeInTheDocument();
    expect(screen.getByText('Test Artist')).toBeInTheDocument();
    expect(screen.getByText('First Track')).toBeInTheDocument();
    expect(screen.getByText('Second Track')).toBeInTheDocument();
    expect(screen.getByText('An excellent album.')).toBeInTheDocument();
    expect(screen.getByText('★ 9.00/10')).toBeInTheDocument();
  });
  it('handles non-existent albums without crashing', async () => {
    renderRoute('/listening-room/missing-album');
    expect(await screen.findByRole('heading', { name:'Album not found.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name:/Back to Listening Room/i })).toHaveAttribute('href','/listening-room');
  });
  it('preserves the public 404 route', () => {
    renderRoute('/something-that-does-not-exist');
    expect(screen.getByText(/page not found/i)).toBeInTheDocument();
  });
  it('allows returning home from a missing route', async () => {
    const user=userEvent.setup(); renderRoute('/unknown-page');
    await user.click(screen.getByRole('link', { name:/Back to the homepage/i }));
    expect(await screen.findByRole('heading', { name:'Test homepage' })).toBeInTheDocument();
  });
  it('returns from an album to the Listening Room', async () => {
    const user=userEvent.setup(); renderRoute('/listening-room/test-album');
    await screen.findByText('First Track');
    await user.click(screen.getByRole('link', { name:/Back to Listening Room/i }));
    expect(await screen.findByRole('heading', { name:'Test Listening Room' })).toBeInTheDocument();
  });
  it('keeps /manage as an isolated route', async () => {
    renderRoute('/manage');
    expect(await screen.findByRole('heading', { name:'Test Content Studio' })).toBeInTheDocument();
  });
});
