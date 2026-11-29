
import { useEffect, useRef, useState } from 'react';

import CompactProjectCard from '../components/CompactProjectCard.jsx';
import { subscribeToProjectDirectory } from '../services/publicContentQueries.js';

import './ProjectsPage.css';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loadingProjects, setLoadingProjects] = useState(true);
  useEffect(() => subscribeToProjectDirectory(
    (items) => { setProjects(items); setLoadError(''); setLoadingProjects(false); },
    (err) => { setLoadError(err.message); setLoadingProjects(false); }
  ), []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);

  const tagPanelRef = useRef(null);

  useEffect(() => {
    function handlePointerDown(event) {
      const panel = tagPanelRef.current;

      if (panel && !panel.contains(event.target)) {
        panel.open = false;
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        const panel = tagPanelRef.current;

        if (panel?.open) {
          panel.open = false;
          panel.querySelector('summary')?.focus();
        }
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Collect unique project tags and sort them alphabetically.
  const allTags = [
    ...new Set(
      projects.flatMap((project) => project.tags ?? [])
    )
  ].sort((a, b) => a.localeCompare(b));

  // Select or deselect an individual tag.
  function toggleTag(tag) {
    setSelectedTags((previous) =>
      previous.includes(tag)
        ? previous.filter((item) => item !== tag)
        : [...previous, tag]
    );
  }

  // Search by project title and filter by selected tags.
  const filteredProjects = projects.filter((project) => {
    const matchesSearch = project.title
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());

    // AND filtering: the project must contain every selected tag.
    const matchesTags =
      selectedTags.length === 0 ||
      selectedTags.every((tag) =>
        (project.tags ?? []).includes(tag)
      );

    return matchesSearch && matchesTags;
  });

  function clearFilters() {
    setSearchQuery('');
    setSelectedTags([]);
  }

  return (
    <main className="page-container interior-page">
      <div className="interior-heading">
        <p className="sub-eyebrow">01 / THE ARCHIVE</p>

        <h1>
          Projects<span className="heading-dot" aria-hidden="true" />
        </h1>

        <p>A collection of things I've built.</p>
      </div>

      <section
        className="projects-directory"
        aria-label="Project archive"
      >
        <div className="project-filters">
          <label htmlFor="project-search">
            Find a project
          </label>

          <input
            id="project-search"
            type="search"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
          />

          {/* Expandable tag filter panel */}
          <details className="project-tag-panel" ref={tagPanelRef}>
            <summary>
              <span>Filter by tags</span>

              {selectedTags.length > 0 && (
                <span className="selected-tag-count">
                  ({selectedTags.length} selected)
                </span>
              )}
            </summary>

            <fieldset className="project-tag-filter">
              <legend className="sr-only">
                Project tags
              </legend>

              <div className="project-tag-options">
                {allTags.map((tag) => (
                  <label
                    key={tag}
                    className="project-tag-option"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTags.includes(tag)}
                      onChange={() => toggleTag(tag)}
                    />

                    <span>{tag}</span>
                  </label>
                ))}
              </div>

              {selectedTags.length > 0 && (
                <button
                  type="button"
                  className="clear-tag-filter"
                  onClick={() => setSelectedTags([])}
                >
                  Clear selected tags
                </button>
              )}
            </fieldset>
          </details>
        </div>

        {loadingProjects && <p role="status">Loading projects…</p>}
        {loadError && <p role="alert">Projects unavailable: {loadError}</p>}

        {/* Number of matching projects */}
        <p className="project-count" role="status">
          {filteredProjects.length}{' '}
          {filteredProjects.length === 1
            ? 'project'
            : 'projects'}{' '}
          found
        </p>

        {/* Project grid */}
        {!loadingProjects && !loadError && filteredProjects.length > 0 ? (
          <div className="compact-project-grid">
            {filteredProjects.map((project) => (
              <CompactProjectCard
                key={project.id}
                project={project}
              />
            ))}
          </div>
        ) : !loadingProjects && !loadError ? (
          <div className="project-empty">
            <p>No matching projects found.</p>

            <button
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
