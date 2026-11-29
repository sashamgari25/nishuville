
import './ProjectCard.css';
import ExternalLinkIcon from './ExternalLinkIcon.jsx';

export default function ProjectCard({ project, priority = false }) {
  const technologies = project.technologies ?? [];
  const liveUrl = project.links?.live || project.links?.github;

  return (
    <article className="project-card">
      <p className="project-number">
        Project / {Number.isInteger(project.number)
          ? String(project.number ?? 0).padStart(3, '0')
          : '—'}
      </p>

      <div className="project-preview">
        {project.image && (
          <img
            src={project.image}
            alt={`Screenshot of ${project.title}`}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
          />
        )}
      </div>

      <div className="project-info">
        <h3>{project.title}</h3>
        <p>{project.description}</p>

        <div className="project-bottom">
          <ul className="tech-stack">
            {technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>

          {liveUrl && (
            <a
              className="project-link sound-nav"
              href={liveUrl}
              aria-label={`Open ${project.title} website`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLinkIcon />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
