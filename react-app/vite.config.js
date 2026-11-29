import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local dev proxy identifies Nishuville to MusicBrainz, just like our
// deployed Netlify function. The browser cannot set User-Agent itself.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/musicbrainz': {
        target: 'https://musicbrainz.org',
        changeOrigin: true,
        headers: { 'User-Agent': 'Nishuville/1.0 (https://nishuville.netlify.app)' },
        rewrite(path) {
          const apiPath = new URL(path, 'http://localhost').searchParams.get('path') ?? '';
          return `/ws/2${apiPath}`;
        }
      }
    }
  }
});
