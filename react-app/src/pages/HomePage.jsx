
import Hero from '../components/Hero.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import AlbumCard from '../components/AlbumCard.jsx';

import { useContent } from '../context/ContentContext.js';
import { getAlbumRating } from '../utils/ratings.js';

export default function HomePage() {

  const { albums, projects } = useContent();

  const featuredProjects = projects.filter(
    (project) => project.featured
  );

  const topAlbums = [...albums]
    .filter((album) => getAlbumRating(album) !== null)
    .sort((a, b) => getAlbumRating(b) - getAlbumRating(a))
    .slice(0, 6);

  return (
    <main className="page-container">
      <Hero />

      <section id="featured-projects">
        <div className="section-heading">
          <p className="sub-eyebrow">01 / THE ARCHIVE</p>
          <h2>Selected Work</h2>
        </div>

        <div className="project-grid">
          {featuredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      <section id="top-albums">
        <div className="section-heading">
          <p className="sub-eyebrow">02 / THE COLLECTION</p>

          <div className="top-albums-hero">
            <h2>On Rotation</h2>
          </div>
        </div>

        <div className="album-grid">
          {topAlbums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </div>
      </section>
    </main>
  );
}
