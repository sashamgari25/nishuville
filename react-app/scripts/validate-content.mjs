
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

const CONTENT_DIR = path.join(root, 'src', 'content');

const errors = [];
const warnings = [];

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function error(location, message) {
  errors.push(`${location}: ${message}`);
}

function warn(location, message) {
  warnings.push(`${location}: ${message}`);
}

function isObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function checkText(value, location) {
  if (!isNonEmptyString(value)) {
    error(location, 'Must be a non-empty string.');
  }
}

function checkRating(value, location, required = false) {
  if (value === null || value === undefined) {
    if (required) {
      error(location, 'A rating is required.');
    }
    return;
  }

  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 10
  ) {
    error(location, 'Rating must be a number between 0 and 10.');
  }
}

function checkStringList(value, location) {
  if (value === undefined || value === null) {
    return;
  }

  if (!Array.isArray(value)) {
    error(location, 'Must be an array.');
    return;
  }

  const seen = new Set();

  value.forEach((item, index) => {
    const itemLocation = `${location}[${index}]`;

    if (!isNonEmptyString(item)) {
      error(itemLocation, 'Must be a non-empty string.');
      return;
    }

    const normalized = item.trim().toLowerCase();

    if (seen.has(normalized)) {
      warn(itemLocation, `Duplicate value: ${item}`);
    }

    seen.add(normalized);
  });
}

function checkResource(value, location) {
  if (value === undefined || value === null || value === '') {
    return;
  }

  if (typeof value !== 'string') {
    error(location, 'Must be a URL or asset path.');
    return;
  }

  const trimmed = value.trim();

  if (
    !trimmed ||
    /[\r\n]/.test(trimmed) ||
    trimmed.startsWith('//')
  ) {
    error(location, 'Invalid image path.');
    return;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);

      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Unsupported protocol');
      }
    } catch {
      error(location, 'Invalid HTTP(S) image URL.');
    }

    return;
  }

  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('assets/')
  ) {
    if (trimmed.includes('..')) {
      error(location, 'Image path must not contain "..".');
    }
    return;
  }

  error(
    location,
    'Use an HTTP(S) URL, /assets/... or assets/...'
  );
}

function checkLink(value, location) {
  if (value === undefined || value === null || value === '') {
    return;
  }

  if (typeof value !== 'string') {
    error(location, 'Must be a URL string.');
    return;
  }

  try {
    const parsed = new URL(value.trim());

    if (!['https:', 'http:'].includes(parsed.protocol)) {
      throw new Error('Unsupported protocol');
    }

    if (!parsed.hostname) {
      throw new Error('Missing hostname');
    }
  } catch {
    error(location, 'Must be a valid HTTP(S) URL.');
  }
}

function validateAlbum(album, filename) {
  const base = `albums/${filename}`;

  checkText(album.title, `${base}.title`);
  checkText(album.artist, `${base}.artist`);
  checkResource(album.cover, `${base}.cover`);

  checkRating(
    album.holisticRating,
    `${base}.holisticRating`
  );

  checkStringList(album.genres, `${base}.genres`);

  if (
    album.review !== undefined &&
    album.review !== null &&
    typeof album.review !== 'string'
  ) {
    error(`${base}.review`, 'Must be a string.');
  }

  if (!Array.isArray(album.tracks)) {
    error(`${base}.tracks`, 'Must be an array.');
    return;
  }

  if (!album.tracks.length) {
    error(`${base}.tracks`, 'Album must have at least one track.');
  }

  album.tracks.forEach((track, index) => {
    const location = `${base}.tracks[${index}]`;

    if (!isObject(track)) {
      error(location, 'Must be an object.');
      return;
    }

    checkText(track.title, `${location}.title`);

    checkRating(track.rating, `${location}.rating`);

    checkStringList(
      track.featuredArtists,
      `${location}.featuredArtists`
    );
  });
}

function validateProject(project, filename) {
  const base = `projects/${filename}`;

  checkText(project.title, `${base}.title`);
  checkText(project.description, `${base}.description`);
  checkResource(project.image, `${base}.image`);

  if (
    project.number !== undefined &&
    (
      !Number.isInteger(project.number) ||
      project.number < 1
    )
  ) {
    error(`${base}.number`, 'Must be a positive integer.');
  }

  if (
    project.featured !== undefined &&
    typeof project.featured !== 'boolean'
  ) {
    error(`${base}.featured`, 'Must be true or false.');
  }

  checkStringList(
    project.technologies,
    `${base}.technologies`
  );

  checkStringList(project.tags, `${base}.tags`);

  if (project.links !== undefined && project.links !== null) {
    if (!isObject(project.links)) {
      error(`${base}.links`, 'Must be an object.');
    } else {
      checkLink(project.links.github, `${base}.links.github`);
      checkLink(project.links.live, `${base}.links.live`);

      if (
        !project.links.github &&
        !project.links.live
      ) {
        warn(
          `${base}.links`,
          'Project has no GitHub or live website link.'
        );
      }
    }
  }
}

async function validateCollection(name, validator) {
  const directory = path.join(CONTENT_DIR, name);

  const filenames = (await readdir(directory))
    .filter((file) => file.endsWith('.json'))
    .sort();

  if (!filenames.length) {
    error(name, 'Collection contains no JSON files.');
  }

  const seenIds = new Set();

  for (const filename of filenames) {
    const fullPath = path.join(directory, filename);
    const label = `${name}/${filename}`;

    let item;

    try {
      const contents = await readFile(fullPath, 'utf8');
      item = JSON.parse(contents);
    } catch (err) {
      error(label, `Invalid JSON: ${err.message}`);
      continue;
    }

    if (!isObject(item)) {
      error(label, 'Root value must be an object.');
      continue;
    }

    if (
      typeof item.id !== 'string' ||
      !ID_PATTERN.test(item.id)
    ) {
      error(
        `${label}.id`,
        'Use lowercase letters, numbers and hyphens.'
      );
    } else {
      if (seenIds.has(item.id)) {
        error(`${label}.id`, `Duplicate ID: ${item.id}`);
      }

      seenIds.add(item.id);

      if (filename !== `${item.id}.json`) {
        error(
          `${label}.id`,
          `Filename must be ${item.id}.json`
        );
      }
    }

    validator(item, filename);
  }

  return filenames.length;
}

async function main() {
  console.log('\nNISHUVILLE / CONTENT VALIDATION\n');

  const albumCount = await validateCollection(
    'albums',
    validateAlbum
  );

  const projectCount = await validateCollection(
    'projects',
    validateProject
  );

  for (const warning of warnings) {
    console.warn(`WARNING: ${warning}`);
  }

  for (const issue of errors) {
    console.error(`ERROR: ${issue}`);
  }

  console.log('\nValidation summary:');
  console.log(`Albums checked: ${albumCount}`);
  console.log(`Projects checked: ${projectCount}`);
  console.log(`Warnings: ${warnings.length}`);
  console.log(`Errors: ${errors.length}`);

  if (errors.length > 0) {
    console.error('\nContent validation FAILED.\n');
    process.exitCode = 1;
  } else {
    console.log('\nContent validation PASSED.\n');
  }
}

main().catch((err) => {
  console.error('Validation could not complete:', err);
  process.exitCode = 1;
});
