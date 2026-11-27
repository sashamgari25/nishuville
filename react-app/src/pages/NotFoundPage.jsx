
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="page-container interior-page">
      <div className="interior-heading">
        <p className="sub-eyebrow">404 / LOST SIGNAL</p>
        <h1>Page not found<span className="heading-dot">.</span></h1>
        <p>This part of Nishuville doesn't exist yet.</p>

        <Link className="back-home-link sound-nav" to="/">
          Back to the homepage ↗
        </Link>
      </div>
    </main>
  );
}
