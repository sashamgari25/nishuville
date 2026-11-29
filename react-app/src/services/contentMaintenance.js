import {
  arrayUnion, collection, doc, getDocs, setDoc, writeBatch
} from 'firebase/firestore';
import { db } from './firebase.js';
import { buildAlbumSearchIndex, buildProjectSearchIndex } from '../utils/searchIndex.js';
import { buildAlbumQueryIndex } from '../utils/albumQueryIndex.js';

export function updateGenreCatalog(genres) {
  const values = [...new Set((genres ?? []).map((g) => g.trim()).filter(Boolean))];
  if (!values.length) return Promise.resolve();
  return setDoc(doc(db, 'siteMetadata', 'listening-room'),
    { genres: arrayUnion(...values) }, { merge: true });
}

// One-time admin migration. The initial Firestore database is small; deliberately
// rejects large collections instead of issuing unbounded batch writes.
export async function backfillPublicIndexes() {
  const [albumDocs, projectDocs] = await Promise.all([
    getDocs(collection(db, 'albums')), getDocs(collection(db, 'projects'))
  ]);
  if (albumDocs.size + projectDocs.size > 400) {
    throw new Error('More than 400 documents: use a paginated migration instead.');
  }
  const batch = writeBatch(db);
  const genres = new Set();
  albumDocs.forEach((snapshot) => {
    const item = snapshot.data();
    (item.genres ?? []).forEach((g) => genres.add(g));
    batch.update(snapshot.ref, {
      ...buildAlbumSearchIndex(item), ...buildAlbumQueryIndex(item)
    });
  });
  projectDocs.forEach((snapshot) => {
    batch.update(snapshot.ref, buildProjectSearchIndex(snapshot.data()));
  });
  await batch.commit();
  // Unlike the normal append-only sync, a full maintenance rebuild removes
  // obsolete genres from the directory after albums have been retagged.
  await setDoc(doc(db, 'siteMetadata', 'listening-room'),
    { genres: [...genres].sort((a, b) => a.localeCompare(b)) }, { merge: true });
  return { albums: albumDocs.size, projects: projectDocs.size, genres: genres.size };
}
