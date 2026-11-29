// Keeps homepage ordering deterministic even if the backend or a test returns
// projects in a different order. The Firestore query independently limits to 2.
export function selectFeaturedProjects(projects, maximum = 2) {
  return [...projects]
    .filter((project) => project.featured === true)
    .sort((a, b) => (a.number ?? Number.MAX_SAFE_INTEGER) - (b.number ?? Number.MAX_SAFE_INTEGER)
      || String(a.id).localeCompare(String(b.id)))
    .slice(0, maximum);
}
