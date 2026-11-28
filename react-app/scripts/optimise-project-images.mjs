
import sharp from 'sharp';
import {
  mkdir,
  readFile,
  readdir,
  writeFile
} from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

const assetsDir = path.join(root, 'public/assets');
const projectsDir = path.join(root, 'src/content/projects');

const screenshots = [
  'iplfantasyfaceoff.png',
  'qualitysolarsydney.png'
];

async function main() {
  await mkdir(assetsDir, { recursive: true });

  const replacements = new Map();

  for (const filename of screenshots) {
    const input = path.join(assetsDir, filename);
    const outputName = filename.replace(/\.png$/i, '.webp');
    const output = path.join(assetsDir, outputName);

    const metadata = await sharp(input).metadata();

    await sharp(input)
      .resize({
        width: 900,
        withoutEnlargement: true
      })
      .webp({
        quality: 85,
        effort: 6
      })
      .toFile(output);

    const originalBytes = metadata.size;
    const optimisedBytes = (await sharp(output).metadata()).size;

    replacements.set(filename, outputName);

    console.log(`Optimised ${filename}`);
    console.log(
      `  ${(originalBytes / 1024).toFixed(1)} KB → ` +
      `${(optimisedBytes / 1024).toFixed(1)} KB`
    );
  }

  const projectFiles = (await readdir(projectsDir))
    .filter((name) => name.endsWith('.json'));

  for (const filename of projectFiles) {
    const fullPath = path.join(projectsDir, filename);

    const project = JSON.parse(
      await readFile(fullPath, 'utf8')
    );

    if (typeof project.image !== 'string') {
      continue;
    }

    const originalName = path.posix.basename(project.image);
    const replacement = replacements.get(originalName);

    if (!replacement) {
      continue;
    }

    // Preserve the existing path prefix.
    project.image = project.image.replace(
      originalName,
      replacement
    );

    await writeFile(
      fullPath,
      JSON.stringify(project, null, 2) + '\n'
    );

    console.log(
      `Updated ${project.id}: ${project.image}`
    );
  }

  console.log('\nProject image optimisation complete.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
