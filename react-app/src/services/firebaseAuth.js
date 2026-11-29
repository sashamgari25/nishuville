import { getAuth } from 'firebase/auth';
import { app } from './firebase.js';

// Imported only by the lazy-loaded Content Studio. The public homepage does
// not need to download the Firebase Authentication SDK.
export const auth = getAuth(app);
