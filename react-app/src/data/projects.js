
const projectFiles = import.meta.glob(
  '../content/projects/*.json',
  {
    eager: true,
    import: 'default'
  }
);

export const projects = Object.values(projectFiles);
