
const albumFiles = import.meta.glob(
  '../content/albums/*.json',
  {
    eager: true,
    import: 'default'
  }
);

export const albums = Object.values(albumFiles);
