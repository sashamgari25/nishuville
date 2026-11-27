
import ProjectCard from '../components/ProjectCard.jsx';
import { projects } from '../data/projects.js';

export default function ProjectsPage() {
  return (
    <main className="page-container interior-page">
      <div className="interior-heading">
        <p className="sub-eyebrow">01 / THE ARCHIVE</p>
        <h1>Projects<span className="heading-dot">.</span></h1>
        <p>Things I've built, experimented with and learned from.</p>
      </div>

      <section aria-label="All projects">
        <div className="project-grid">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </main>
  );
}
