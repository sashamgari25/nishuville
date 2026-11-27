
import { mkdir, writeFile, access } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = process.cwd();

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function loadCollection(filename, exportName) {
  const filePath = path.join(root, 'src', 'data', filename);

  if (!(await fileExists(filePath))) {
    throw new Error(`Cannot find ${filePath}`);
  }

  const module = await import(pathToFileURL(filePath).href);

  const data = module[exportName] ?? module.default;

  if (!Array.isArray(data)) {
    throw new Error(
      `${filename} must export an array named ${exportName}`
    );
  }

  return data;
}

async function exportCollection(collectionName, items) {
  const directory = path.join(
    root,
    'src',
    'content',
    collectionName
  );

  await mkdir(directory, { recursive: true });

  const seenIds = new Set();

  for (const item of items) {
    if (
      typeof item.id !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)
    ) {
      throw new Error(
        `Invalid ID in ${collectionName}: ${item.id}`
      );
    }

    if (seenIds.has(item.id)) {
      throw new Error(`Duplicate ID: ${item.id}`);
    }

    seenIds.add(item.id);

    const filePath = path.join(
      directory,
      `${item.id}.json`
    );

    // Don't accidentally overwrite anything already migrated.
    if (await fileExists(filePath)) {
      throw new Error(
        `File already exists: ${filePath}`
      );
    }

    await writeFile(
      filePath,
      JSON.stringify(item, null, 2) + '\n',
      { encoding: 'utf8', flag: 'wx' }
    );

    console.log(`Created ${collectionName}/${item.id}.json`);
  }
}

async function main() {
  const albums = await loadCollection(
    'albums.js',
    'albums'
  );

  const projects = await loadCollection(
    'projects.js',
    'projects'
  );

  // Load both collections before writing anything.
  await exportCollection('albums', albums);
  await exportCollection('projects', projects);

  console.log('\nContent export complete!');
  console.log(`Albums: ${albums.length}`);
  console.log(`Projects: ${projects.length}`);
}

main().catch((error) => {
  console.error('\nMigration failed:', error.message);
  process.exitCode = 1;
});
