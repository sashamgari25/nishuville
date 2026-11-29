
import Hero from '../components/Hero.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import AlbumCard from '../components/AlbumCard.jsx';

import { useHomeContent } from '../hooks/useHomeContent.js';
import { selectFeaturedProjects } from '../utils/projects.js';

export default function HomePage() {
  const {
    albums,
    projects,
    loading,
    error
  } = useHomeContent();

  const featuredProjects = selectFeaturedProjects(projects);

  return (
    <main className="page-container">
      <Hero />

      {error && (
        <p role="alert">
          Live content is temporarily unavailable.
          Please try again later.
        </p>
      )}

      <section id="featured-projects">
        <div className="section-heading">
          <p className="sub-eyebrow">01 / THE ARCHIVE</p>
          <h2>Selected Work</h2>
        </div>

        <div className="project-grid">
          {featuredProjects.map((project, index) => (
            <ProjectCard priority={index === 0}
              key={project.id}
              project={project}
            />
          ))}
        </div>
      </section>

      <section id="top-albums">
        <div className="section-heading">
          <p className="sub-eyebrow">
            02 / THE COLLECTION
          </p>

          <div className="top-albums-hero">
            <h2>On Rotation</h2>
          </div>
        </div>

        <div className="album-grid">
          {albums.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
            />
          ))}
        </div>
      </section>

      {loading && (
        <p role="status">Loading collection...</p>
      )}
    </main>
  );
}
