
import AlbumCard from '../components/AlbumCard.jsx';
import { albums } from '../data/albums.js';

export default function ListeningRoomPage() {
  return (
    <main className="page-container interior-page">
      <div className="interior-heading">
        <p className="sub-eyebrow">02 / THE COLLECTION</p>
        <h1>Listening Room<span className="heading-dot">.</span></h1>
        <p>A growing record of the music I keep coming back to.</p>
      </div>

      <section aria-label="Album collection">
        <div className="album-grid">
          {albums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </div>
      </section>

      <p className="page-next-note">
        Search, sorting and album detail pages are coming in 08C–08D.
      </p>
    </main>
  );
}
