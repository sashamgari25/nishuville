import test from 'node:test';
import assert from 'node:assert/strict';
import { selectFeaturedProjects } from '../src/utils/projects.js';
import { buildAlbumQueryIndex, listeningFilterKey } from '../src/utils/albumQueryIndex.js';

// These run in Node without a browser or a real Firebase project.
test('homepage renders at most two featured projects, lowest number first', () => {
  const projects = [
    { id:'p4',number:4,featured:true },
    { id:'p3',number:3,featured:true },
    { id:'p1',number:1,featured:true },
    { id:'p2',number:2,featured:false }
  ];
  assert.deepEqual(selectFeaturedProjects(projects).map((p) => p.id), ['p1','p3']);
});

test('unrated albums are present at minimum 0, absent above minimum 0', () => {
  const fields = buildAlbumQueryIndex({ tracks:[{title:'a',rating:null}],holisticRating:null,genres:['Soul'] });
  assert.equal(fields.ratingScore,-1);
  assert.ok(fields.browseKeys.includes('all|0'));
  assert.ok(fields.browseKeys.includes('genre:soul|0'));
  assert.ok(!fields.browseKeys.includes('all|1'));
});

test('genre, minimum rating, and descending rating index are consistent', () => {
  const fields = buildAlbumQueryIndex({tracks:[{title:'a',rating:9.5}], holisticRating:9.5,genres:['Alt R&B']});
  assert.equal(fields.ratingSortHigh,-9.5);
  assert.ok(fields.browseKeys.includes(listeningFilterKey({genre:'Alt R&B',minimumRating:9.4})));
  assert.ok(!fields.browseKeys.includes(listeningFilterKey({genre:'Alt R&B',minimumRating:9.6})));
});
