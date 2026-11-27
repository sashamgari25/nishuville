
import { Routes, Route } from 'react-router-dom';

import SiteLayout from './layouts/SiteLayout.jsx';

import HomePage from './pages/HomePage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import ListeningRoomPage from './pages/ListeningRoomPage.jsx';
import AlbumDetailPage from './pages/AlbumDetailPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />

        <Route
          path="projects"
          element={<ProjectsPage />}
        />

        <Route
          path="listening-room"
          element={<ListeningRoomPage />}
        />

        <Route
          path="listening-room/:albumId"
          element={<AlbumDetailPage />}
        />

        <Route
          path="about"
          element={<AboutPage />}
        />

        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Route>
    </Routes>
  );
}
