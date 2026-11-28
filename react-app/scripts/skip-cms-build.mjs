
import { spawnSync } from 'node:child_process';

const previous = process.env.CACHED_COMMIT_REF;
const current = process.env.COMMIT_REF;

function build(reason) {
  console.log(`[Netlify] Build required: ${reason}`);
  process.exit(1);
}

function skip(reason) {
  console.log(`[Netlify] Skipping build: ${reason}`);
  process.exit(0);
}

function git(args, cwd) {
  return spawnSync('git', args, {
    cwd,
    encoding: 'utf8'
  });
}

// Only skip production builds.
// Other deployment contexts retain their normal behaviour.
if (process.env.CONTEXT !== 'production') {
  build('Not a production deployment');
}

if (!previous || !current || previous === current) {
  build('No usable previous/current commit comparison');
}

// Always compare paths from the repository root.
const rootResult = git(['rev-parse', '--show-toplevel']);

if (rootResult.status !== 0) {
  build('Unable to locate repository');
}

const root = rootResult.stdout.trim();

const diff = git([
  'diff',
  '--name-only',
  '-z',
  previous,
  current
], root);

// If Git cannot compare the commits, build rather than skip.
if (diff.status !== 0) {
  build('Unable to compare commits');
}

const changedFiles = diff.stdout
  .split('\0')
  .filter(Boolean);

if (changedFiles.length === 0) {
  build('No changed files found');
}

function isCmsOnlyFile(path) {
  const contentFile =
    /^react-app\/src\/content\/(albums|projects)\/[^/]+\.json$/
      .test(path);

  const cmsImage =
    /^react-app\/public\/assets\/.+\.(png|jpe?g|webp|gif|avif)$/i
      .test(path);

  return contentFile || cmsImage;
}

const cmsOnly = changedFiles.every(isCmsOnlyFile);

if (cmsOnly) {
  skip('Only CMS content or images changed');
}

build('Application or configuration files changed');
