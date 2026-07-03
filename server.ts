import express from 'express';
import path from 'path';
import app from './server/app.js';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;

async function startServer() {
  // If in development, run Vite as middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Server] Vite middleware mounted for development.');
  } else {
    // Serve static assets in production
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    
    // SPA fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('[Server] Production static files serving enabled.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Production/Fullstack server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Failed to start server:', err);
});
