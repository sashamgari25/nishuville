import { Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';

import SiteLayout from './layouts/SiteLayout.jsx';

import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.jsx'));
const ListeningRoomPage = lazy(() => import('./pages/ListeningRoomPage.jsx'));
const AlbumDetailPage = lazy(() => import('./pages/AlbumDetailPage.jsx'));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const ManagePage = lazy(() =>
  import('./pages/ManagePage.jsx')
);

export default function App() {
  return (
    <Routes>
      <Route
        path="/manage"
        element={
          <Suspense fallback={<p>Loading Content Studio...</p>}>
            <ManagePage />
          </Suspense>
        }
      />

      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />

        <Route
          path="projects"
          element={<Suspense fallback={<p role="status">Loading projects...</p>}><ProjectsPage /></Suspense>}
        />

        <Route
          path="listening-room"
          element={<Suspense fallback={<p role="status">Loading collection...</p>}><ListeningRoomPage /></Suspense>}
        />

        <Route
          path="listening-room/:albumId"
          element={<Suspense fallback={<p role="status">Loading album...</p>}><AlbumDetailPage /></Suspense>}
        />

        <Route
          path="about"
          element={<Suspense fallback={<p role="status">Loading about...</p>}><AboutPage /></Suspense>}
        />

        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Route>
    </Routes>
  );
}
