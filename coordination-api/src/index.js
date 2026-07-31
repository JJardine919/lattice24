import express from 'express';
import cors from 'cors';
import { pathToFileURL } from 'url';
import { logger } from './logger.js';
import routes from './routes/index.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api', routes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Root
app.get('/', (req, res) => {
  res.json({
    name: 'Lattice24 Coordination API',
    version: '0.1.0',
    agents: ['showcase', 'sales', 'deployment', 'carbon', 'support', 'analytics']
  });
});

// Export app for testing
export default app;

// Start server only if run directly (not imported)
// When run with "node src/index.js", the PORT server starts
// When imported in tests, the app is just exported without listening
if (!process.env.NODE_ENV?.includes('test')) {
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    app.listen(PORT, () => {
      logger.info(`Coordination API listening on port ${PORT}`);
    });
  }
}
