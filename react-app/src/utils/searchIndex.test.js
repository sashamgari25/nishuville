
import { describe, expect, it } from 'vitest';

import {
  normalizeSearchText,
  buildAlbumSearchIndex,
  buildProjectSearchIndex
} from './searchIndex.js';

describe('Nishuville search indexing', () => {
  it('normalizes casing, spacing and punctuation', () => {
    expect(
      normalizeSearchText('  Frank  Ocean! ')
    ).toBe('frank ocean');
  });

  it('supports album title prefixes', () => {
    const index = buildAlbumSearchIndex({
      title: 'Blonde',
      artist: 'Frank Ocean'
    });

    expect(index.searchPrefixes).toContain('blon');
    expect(index.searchPrefixes).toContain('blonde');
  });

  it('supports artist name prefixes', () => {
    const index = buildAlbumSearchIndex({
      title: 'Blonde',
      artist: 'Frank Ocean'
    });

    expect(index.searchPrefixes).toContain('frank');
    expect(index.searchPrefixes).toContain('oce');
    expect(index.searchPrefixes).toContain('frank oc');
  });

  it('supports project technologies', () => {
    const index = buildProjectSearchIndex({
      title: 'Quality Solar Sydney',
      technologies: ['Next.js', 'React'],
      tags: ['Full Stack']
    });

    expect(index.searchPrefixes).toContain('solar');
    expect(index.searchPrefixes).toContain('react');
    expect(index.searchPrefixes).toContain('next');
  });
});
