
import {
  mkdir,
  readdir,
  readFile,
  writeFile
} from 'node:fs/promises';

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

const albumsDir = path.join(
  root,
  'src/content/albums'
);

const artworkDir = path.join(
  root,
  'public/assets/albums'
);

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const extensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

async function downloadArtwork(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'image/jpeg, image/png, image/webp'
    },
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    .toLowerCase();

  const extension = extensions[contentType];

  if (!extension) {
    throw new Error(
      `Unsupported image type: ${contentType}`
    );
  }

  const contentLength = Number(
    response.headers.get('content-length')
  );

  if (contentLength > MAX_IMAGE_BYTES) {
    throw new Error('Image is too large');
  }

  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of response.body) {
    totalBytes += chunk.length;

    if (totalBytes > MAX_IMAGE_BYTES) {
      throw new Error('Image exceeds 8 MB limit');
    }

    chunks.push(chunk);
  }

  return {
    buffer: Buffer.concat(chunks),
    extension
  };
}

async function main() {
  await mkdir(artworkDir, { recursive: true });

  const files = (await readdir(albumsDir))
    .filter((name) => name.endsWith('.json'));

  let cached = 0;
  let skipped = 0;
  let failed = 0;

  for (const filename of files) {
    const jsonPath = path.join(albumsDir, filename);

    const album = JSON.parse(
      await readFile(jsonPath, 'utf8')
    );

    // Already local or no artwork.
    if (
      typeof album.cover !== 'string' ||
      !/^https:\/\//i.test(album.cover)
    ) {
      skipped++;
      continue;
    }

    // Avoid using unsafe filenames.
    if (
      typeof album.id !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(album.id)
    ) {
      console.warn(`Skipping invalid album ID: ${filename}`);
      failed++;
      continue;
    }

    try {
      console.log(
        `Downloading cover: ${album.title}`
      );

      const { buffer, extension } =
        await downloadArtwork(album.cover);

      const imageName = `${album.id}.${extension}`;

      const imagePath = path.join(
        artworkDir,
        imageName
      );

      const publicPath =
        `/assets/albums/${imageName}`;

      // Prevent accidental overwriting.
      await writeFile(imagePath, buffer, {
        flag: 'wx'
      });

      album.cover = publicPath;

      await writeFile(
        jsonPath,
        JSON.stringify(album, null, 2) + '\n'
      );

      console.log(`Saved: ${publicPath}`);
      cached++;
    } catch (error) {
      console.error(
        `Failed: ${album.title}: ${error.message}`
      );

      failed++;
    }
  }

  console.log('\nArtwork caching complete.');
  console.log(`Cached: ${cached}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
