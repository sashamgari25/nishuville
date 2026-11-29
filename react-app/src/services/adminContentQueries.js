
import {
  collection,
  documentId,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where
} from 'firebase/firestore';

import { db } from './firebase.js';
import { normalizeSearchText } from '../utils/searchIndex.js';

export const ADMIN_PAGE_SIZE = 12;

const ALLOWED_COLLECTIONS = ['albums', 'projects'];

export async function getAdminContentPage({
  collectionName,
  search = '',
  cursor = null
}) {
  if (!ALLOWED_COLLECTIONS.includes(collectionName)) {
    throw new Error('Invalid content collection.');
  }

  const normalizedSearch = normalizeSearchText(search);

  const constraints = [];

  if (normalizedSearch) {
    constraints.push(
      where('searchPrefixes', 'array-contains', normalizedSearch)
    );
  }

  constraints.push(
    orderBy('titleSort', 'asc'),
    orderBy(documentId(), 'asc')
  );

  if (cursor) {
    constraints.push(startAfter(cursor));
  }

  // Fetch one extra document to detect another page.
  constraints.push(limit(ADMIN_PAGE_SIZE + 1));

  const snapshot = await getDocs(
    query(collection(db, collectionName), ...constraints)
  );

  const visibleDocs = snapshot.docs.slice(
    0,
    ADMIN_PAGE_SIZE
  );

  return {
    items: visibleDocs.map((document) => ({
      ...document.data(),
      id: document.id
    })),
    nextCursor: visibleDocs.at(-1) ?? null,
    hasNextPage: snapshot.docs.length > ADMIN_PAGE_SIZE
  };
}
