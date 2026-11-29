import {
  collection, doc, documentId, getCountFromServer, getDocs,
  limit, onSnapshot, orderBy, query, startAfter, where
} from 'firebase/firestore';
import { db } from './firebase.js';
import { listeningFilterKey } from '../utils/albumQueryIndex.js';

const albums = () => collection(db, 'albums');
const projects = () => collection(db, 'projects');
const toItem = (snapshot) => ({ ...snapshot.data(), id: snapshot.id });

export function subscribeToTopAlbums(onData, onError) {
  return onSnapshot(query(albums(),
    orderBy('ratingSortHigh'), orderBy('titleSort'),
    orderBy(documentId()), limit(6)),
  (snapshot) => onData(snapshot.docs.map(toItem).filter((album) => album.ratingScore >= 0)), onError);
}

// Exactly two featured projects, in project-number order (lowest is on the left).
export function subscribeToFeaturedProjects(onData, onError) {
  return onSnapshot(query(projects(),
    where('featured', '==', true), orderBy('number'),
    orderBy(documentId()), limit(2)),
  (snapshot) => onData(snapshot.docs.map(toItem)), onError);
}

export function subscribeToAlbum(id, onData, onError) {
  return onSnapshot(doc(db, 'albums', id),
    (snapshot) => onData(snapshot.exists() ? toItem(snapshot) : null), onError);
}

export function subscribeToGenreCatalog(onData, onError) {
  return onSnapshot(doc(db, 'siteMetadata', 'listening-room'),
    (snapshot) => onData(snapshot.exists() ? snapshot.data().genres ?? [] : []), onError);
}

export function buildListeningQuery({ sortBy = 'highest', genre = 'all', minimumRating = 0 } = {}) {
  const sortFields = {
    highest: 'ratingSortHigh', lowest: 'ratingSortLow',
    artist: 'artistSort', title: 'titleSort'
  };
  const sortField = sortFields[sortBy] ?? 'ratingSortHigh';
  const fields = [where('browseKeys', 'array-contains', listeningFilterKey({ genre, minimumRating })),
    orderBy(sortField), ...(sortField === 'titleSort' ? [] : [orderBy('titleSort')]), orderBy(documentId())];
  return query(albums(), ...fields);
}

export async function getListeningPage({ pageSize, cursor = null, ...filters }) {
  const safeSize = Math.max(1, Math.min(64, Math.floor(pageSize)));
  const constraints = cursor ? [startAfter(cursor)] : [];
  const snapshot = await getDocs(query(buildListeningQuery(filters), ...constraints, limit(safeSize + 1)));
  const visible = snapshot.docs.slice(0, safeSize);
  return {
    items: visible.map(toItem),
    nextCursor: visible.at(-1) ?? null,
    hasNextPage: snapshot.docs.length > safeSize
  };
}

export async function getListeningCount(filters) {
  // Aggregation scans index entries; no full album documents are downloaded.
  const snapshot = await getCountFromServer(query(albums(),
    where('browseKeys', 'array-contains', listeningFilterKey(filters))));
  return snapshot.data().count;
}

export function subscribeToProjectDirectory(onData, onError) {
  // Only active on /projects. 45 expected projects are inexpensive to filter locally.
  // No arbitrary cap that could silently omit projects.
  return onSnapshot(query(projects(), orderBy('number'), orderBy(documentId())),
    (snapshot) => onData(snapshot.docs.map(toItem)), onError);
}
