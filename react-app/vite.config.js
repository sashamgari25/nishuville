import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'admin-route',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/admin') {
            res.writeHead(302, {
              Location: '/admin/index.html'
            });
            res.end();
            return;
          }

          next();
        });
      }
    }
  ]
});