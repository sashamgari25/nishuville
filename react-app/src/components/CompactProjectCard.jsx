
import './CompactProjectCard.css';

export default function CompactProjectCard({ project }) {
  const destination = project.links?.live || project.links?.github;

  const content = (
    <>
      <div className="compact-project-image">
        <img
          src={project.image}
          alt=""
          loading="lazy"
        />
      </div>

      <div className="compact-project-info">
        <h2>{project.title}</h2>
        <span aria-hidden="true">↗</span>
      </div>
    </>
  );

  if (!destination) {
    return (
      <div className="compact-project-card">
        {content}
      </div>
    );
  }

  return (
    <a
      className="compact-project-card sound-nav"
      href={destination}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${project.title} (new tab)`}
    >
      {content}
    </a>
  );
}
