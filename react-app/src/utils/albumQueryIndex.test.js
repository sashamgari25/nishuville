import { describe, expect, it } from 'vitest';
import { buildAlbumQueryIndex, listeningFilterKey } from './albumQueryIndex.js';

describe('Listening index generation', () => {
  it('keeps unrated albums available only at minimum 0', () => {
    const index=buildAlbumQueryIndex({ tracks:[{rating:null}],holisticRating:null,genres:['Soul'] });
    expect(index.ratingScore).toBe(-1);
    expect(index.browseKeys).toContain('genre:soul|0');
    expect(index.browseKeys).not.toContain('genre:soul|1');
  });
  it('indexes rating thresholds and every genre for combined filtering', () => {
    const index=buildAlbumQueryIndex({ tracks:[{rating:9}],holisticRating:9,genres:['Alt R&B','Soul'] });
    expect(index.ratingSortHigh).toBe(-9);
    expect(index.browseKeys).toContain('all|90');
    expect(index.browseKeys).toContain('genre:alt r b|87');
    expect(index.browseKeys).toContain('genre:soul|90');
    expect(index.browseKeys).not.toContain('all|91');
  });
  it('normalizes slider values without floating point drift', () => {
    expect(listeningFilterKey({genre:'Soul',minimumRating:9.1})).toBe('genre:soul|91');
  });
});
